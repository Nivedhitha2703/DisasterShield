import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { ArrowLeft, CheckCircle2, ClipboardList, Clock, Flag, MapPin, MessageSquare, Radio, Search, ShieldCheck, Siren, Users, XCircle } from "lucide-react";
import { db } from "@/db";
import { incidentUpdates, incidents, resourceRequests, tasks, teams, users } from "@/db/schema";
import { assignTeam, rejectIncident, reviewDuplicate, setIncidentPriority, verifyIncident } from "@/app/actions/incidents";
import { Badge, Card, CardHeader, EmptyState, Flash, PageHeader, PriorityBadge, SimulatedTag, StatusBadge } from "@/components/ui";
import { IncidentTimeline } from "@/components/incident-timeline";
import { SubmitButton } from "@/components/form";
import { requireUser } from "@/lib/auth";
import { STATUS_LABEL, formatDate, timeAgo } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AuthorityIncidentsPage({
  searchParams,
}: {
  searchParams: Promise<{ incident?: string; status?: string; priority?: string; q?: string; msg?: string; error?: string }>;
}) {
  await requireUser(["authority"]);
  const params = await searchParams;
  const [all, teamRows, staff] = await Promise.all([
    db.select().from(incidents).orderBy(desc(incidents.createdAt)),
    db.select().from(teams),
    db.select({ id: users.id, fullName: users.fullName, designation: users.designation, teamId: users.teamId }).from(users).where(eq(users.role, "official")),
  ]);

  const term = (params.q ?? "").toLowerCase();
  const rows = all.filter((incident) => {
    const matchesTerm = !term || `${incident.incidentId} ${incident.category} ${incident.locationName} ${incident.reporterName} ${incident.district}`.toLowerCase().includes(term);
    const matchesStatus = !params.status || incident.status === params.status;
    const matchesPriority = !params.priority || incident.suggestedPriority === params.priority || incident.severity === params.priority;
    return matchesTerm && matchesStatus && matchesPriority;
  });
  const selected = params.incident ? all.find((row) => row.incidentId === params.incident) : undefined;
  const [updates, teamTasks, requests] = selected
    ? await Promise.all([
        db.select().from(incidentUpdates).where(eq(incidentUpdates.incidentId, selected.id)).orderBy(incidentUpdates.createdAt),
        db.select().from(tasks).where(eq(tasks.incidentId, selected.id)),
        db.select().from(resourceRequests).where(eq(resourceRequests.incidentId, selected.id)),
      ])
    : [[], [], []];
  const assignedTeam = teamRows.find((team) => team.id === selected?.assignedTeamId);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Incident management"
        title={selected ? selected.incidentId : "Incident register"}
        description={
          selected
            ? "Verify, assign and review the shared incident record. Decisions are written to the citizen timeline and the audit trail."
            : "Every report in the district with verification, triage, duplicate and assignment controls."
        }
        actions={
          selected ? (
            <Link href="/authority/incidents" className="btn btn-ghost">
              <ArrowLeft className="h-3.5 w-3.5" /> Back to register
            </Link>
          ) : (
            <Badge tone="navy">{rows.length} incidents</Badge>
          )
        }
      />
      <Flash message={params.msg} error={params.error} />

      {!selected ? (
        <Card>
          <div className="flex flex-wrap items-end gap-2 border-b border-line px-4 py-3">
            <form action="/authority/incidents" className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slateblue/40" />
                <input name="q" defaultValue={params.q} placeholder="Search incident ID, location, reporter" className="field !w-72 !py-1.5 !pl-8 !text-xs" aria-label="Search incidents" />
              </div>
              <select name="status" defaultValue={params.status ?? ""} className="field !w-44 !py-1.5 !text-xs" aria-label="Filter status">
                <option value="">All statuses</option>
                {Object.entries(STATUS_LABEL).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
              <select name="priority" defaultValue={params.priority ?? ""} className="field !w-36 !py-1.5 !text-xs" aria-label="Filter priority">
                <option value="">All priorities</option>
                {["CRITICAL", "HIGH", "MEDIUM", "LOW"].map((priority) => (
                  <option key={priority} value={priority}>
                    {priority}
                  </option>
                ))}
              </select>
              <button type="submit" className="btn btn-primary !py-1.5 !text-xs">
                Apply filters
              </button>
            </form>
          </div>
          {rows.length === 0 ? (
            <EmptyState title="No incidents match" description="Adjust the search or filters to see more records." icon={<Siren className="h-5 w-5" />} />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] border-collapse text-left text-sm">
                <thead>
                  <tr>
                    {["Incident", "Category", "Reporter", "Status", "Priority", "Team", "Location", "Reported", ""].map((heading) => (
                      <th key={heading} className="whitespace-nowrap border-b border-line bg-canvas/70 px-3 py-2 text-[0.62rem] font-semibold uppercase tracking-wider text-slateblue/70">
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((incident) => (
                    <tr key={incident.id} className="hover:bg-canvas/60">
                      <td className="border-b border-line/70 px-3 py-2 font-mono text-[0.72rem] font-semibold text-navy">{incident.incidentId}</td>
                      <td className="border-b border-line/70 px-3 py-2 text-[0.76rem]">{incident.category}</td>
                      <td className="border-b border-line/70 px-3 py-2 text-[0.72rem]">{incident.reporterName}</td>
                      <td className="border-b border-line/70 px-3 py-2"><StatusBadge status={incident.status} /></td>
                      <td className="border-b border-line/70 px-3 py-2"><PriorityBadge priority={(incident.suggestedPriority ?? incident.severity) as "LOW" | "MEDIUM" | "HIGH" | "CRITICAL"} /></td>
                      <td className="border-b border-line/70 px-3 py-2 text-[0.7rem]">{teamRows.find((team) => team.id === incident.assignedTeamId)?.code ?? "—"}</td>
                      <td className="max-w-[220px] truncate border-b border-line/70 px-3 py-2 text-[0.72rem]">{incident.locationName}</td>
                      <td className="whitespace-nowrap border-b border-line/70 px-3 py-2 text-[0.66rem]">{formatDate(incident.createdAt)}</td>
                      <td className="border-b border-line/70 px-3 py-2">
                        <Link href={`/authority/incidents?incident=${incident.incidentId}`} className="text-[0.68rem] font-semibold text-teal hover:underline">
                          Open →
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      ) : (
        <div className="grid gap-4 xl:grid-cols-[1.5fr_1fr]">
          <div className="space-y-4">
            <Card>
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line p-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={selected.status} />
                    <PriorityBadge priority={(selected.suggestedPriority ?? selected.severity) as "LOW" | "MEDIUM" | "HIGH" | "CRITICAL"} label={`Suggested ${(selected.suggestedPriority ?? selected.severity).toLowerCase()}`} />
                    <Badge tone="navy">{selected.category}</Badge>
                    <Badge tone={selected.priorityApproved ? "teal" : "amber"}>{selected.priorityApproved ? "Priority approved" : "Priority pending approval"}</Badge>
                  </div>
                  <h2 className="mt-2 text-lg font-semibold text-navy">{selected.locationName}</h2>
                  <p className="mt-0.5 flex items-center gap-1 text-[0.7rem] text-slateblue/55">
                    <MapPin className="h-3 w-3" /> {selected.latitude.toFixed(5)}, {selected.longitude.toFixed(5)} · {selected.district}
                  </p>
                </div>
                <div className="text-right text-[0.68rem] text-slateblue/55">
                  <p>Reported {formatDate(selected.createdAt)}</p>
                  <p>{selected.reporterName} · {selected.reporterContact}</p>
                  <p>Updated {timeAgo(selected.updatedAt)}</p>
                </div>
              </div>
              <div className="space-y-3 p-4">
                <p className="text-[0.82rem] leading-relaxed text-slateblue/80">{selected.description}</p>
                <div className="grid gap-2 sm:grid-cols-4">
                  {[
                    ["Affected", String(selected.affectedPeople)],
                    ["Assistance", selected.assistance],
                    ["Reporter severity", selected.severity],
                    ["Team", assignedTeam?.name ?? "Unassigned"],
                  ].map(([label, value]) => (
                    <div key={label} className="rounded-lg border border-line bg-canvas/50 px-2.5 py-2">
                      <p className="label-xs">{label}</p>
                      <p className="mt-0.5 text-[0.72rem] font-medium text-navy">{value}</p>
                    </div>
                  ))}
                </div>
                <div className="rounded-lg border border-line bg-white p-3">
                  <p className="flex items-center gap-1.5 text-[0.72rem] font-semibold text-navy">
                    <Flag className="h-3.5 w-3.5 text-emergency" /> Intelligent prioritisation — suggested score {selected.priorityScore ?? "—"}/100
                  </p>
                  <p className="mt-1 text-[0.72rem] leading-relaxed text-slateblue/70">{selected.priorityReason ?? "No scoring record available."}</p>
                  <p className="mt-1 text-[0.64rem] text-slateblue/45">Advisory only — a human decision is required before this priority is used for dispatch.</p>
                </div>
                {selected.duplicateOf ? (
                  <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-3">
                    <p className="text-[0.72rem] font-semibold text-amber-800">Possible duplicate — matched {selected.duplicateOf} (score {selected.duplicateScore})</p>
                    <p className="mt-0.5 text-[0.7rem] text-amber-800/80">Flagged by the duplicate screening model using location proximity, category, time gap and description similarity. Human review required.</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <form action={reviewDuplicate}>
                        <input type="hidden" name="incidentId" value={selected.id} />
                        <input type="hidden" name="decision" value="merge" />
                        <SubmitButton pendingLabel="Merging…" className="btn btn-emergency !py-1 !text-[0.68rem]">
                          Merge into {selected.duplicateOf}
                        </SubmitButton>
                      </form>
                      <form action={reviewDuplicate}>
                        <input type="hidden" name="incidentId" value={selected.id} />
                        <input type="hidden" name="decision" value="dismiss" />
                        <SubmitButton pendingLabel="Dismissing…" className="btn btn-ghost !py-1 !text-[0.68rem]">
                          Treat as separate incident
                        </SubmitButton>
                      </form>
                    </div>
                  </div>
                ) : null}
                {selected.photoUrl ? (
                  <div>
                    <p className="label-xs">Citizen evidence</p>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={selected.photoUrl} alt="Incident evidence" className="mt-1 max-h-48 rounded-lg border border-line object-cover" />
                  </div>
                ) : null}
              </div>
            </Card>

            <Card>
              <CardHeader title="Decision controls" subtitle="Authority-only operations recorded in the audit log" icon={<Radio className="h-4 w-4" />} />
              <div className="grid gap-3 p-4 md:grid-cols-2">
                <form action={verifyIncident} className="rounded-xl border border-teal/25 bg-teal/[0.04] p-3">
                  <input type="hidden" name="incidentId" value={selected.id} />
                  <p className="flex items-center gap-1.5 text-[0.78rem] font-semibold text-navy">
                    <ShieldCheck className="h-3.5 w-3.5 text-teal" /> Verify & approve priority
                  </p>
                  <select name="priority" defaultValue={selected.suggestedPriority ?? selected.severity} className="field mt-2 !py-1.5 !text-xs">
                    {["CRITICAL", "HIGH", "MEDIUM", "LOW"].map((priority) => (
                      <option key={priority} value={priority}>
                        Approve as {priority}
                      </option>
                    ))}
                  </select>
                  <SubmitButton pendingLabel="Verifying…" className="btn btn-teal mt-2 w-full !py-1.5 !text-[0.72rem]" confirm="Verify this incident and approve the priority?">
                    Verify incident
                  </SubmitButton>
                </form>

                <form action={assignTeam} className="rounded-xl border border-line bg-canvas/40 p-3">
                  <input type="hidden" name="incidentId" value={selected.id} />
                  <p className="flex items-center gap-1.5 text-[0.78rem] font-semibold text-navy">
                    <Users className="h-3.5 w-3.5 text-navy" /> Assign rescue team
                  </p>
                  <select name="teamId" defaultValue={selected.assignedTeamId ?? teamRows[0]?.id} className="field mt-2 !py-1.5 !text-xs">
                    {teamRows.map((team) => (
                      <option key={team.id} value={team.id}>
                        {team.name} — {team.status.toLowerCase()} ({team.memberCount} members)
                      </option>
                    ))}
                  </select>
                  <p className="mt-1 text-[0.64rem] text-slateblue/55">Verify the incident first. Assignment notifies the team and the citizen.</p>
                  <SubmitButton pendingLabel="Assigning…" className="btn btn-primary mt-2 w-full !py-1.5 !text-[0.72rem]">
                    Assign team
                  </SubmitButton>
                </form>

                <form action={rejectIncident} className="rounded-xl border border-critical/25 bg-critical/[0.04] p-3">
                  <input type="hidden" name="incidentId" value={selected.id} />
                  <p className="flex items-center gap-1.5 text-[0.78rem] font-semibold text-critical">
                    <XCircle className="h-3.5 w-3.5" /> Reject with reason
                  </p>
                  <textarea name="reason" required rows={2} placeholder="Explain why this report is not actionable. The citizen sees this reason." className="field mt-2 !py-1.5 !text-xs" />
                  <SubmitButton pendingLabel="Rejecting…" className="btn btn-danger mt-2 w-full !py-1.5 !text-[0.72rem]" confirm="Reject this incident? The citizen will be notified with your reason.">
                    Reject incident
                  </SubmitButton>
                </form>

                <form action={setIncidentPriority} className="rounded-xl border border-line bg-canvas/40 p-3">
                  <input type="hidden" name="incidentId" value={selected.id} />
                  <p className="flex items-center gap-1.5 text-[0.78rem] font-semibold text-navy">
                    <Flag className="h-3.5 w-3.5 text-emergency" /> Override priority
                  </p>
                  <select name="priority" defaultValue={selected.suggestedPriority ?? "HIGH"} className="field mt-2 !py-1.5 !text-xs">
                    {["CRITICAL", "HIGH", "MEDIUM", "LOW"].map((priority) => (
                      <option key={priority} value={priority}>
                        Set {priority}
                      </option>
                    ))}
                  </select>
                  <p className="mt-1 text-[0.64rem] text-slateblue/55">The original score and reasoning stay attached to the record.</p>
                  <SubmitButton pendingLabel="Saving…" className="btn btn-ghost mt-2 w-full !py-1.5 !text-[0.72rem]">
                    Save priority
                  </SubmitButton>
                </form>
              </div>
            </Card>

            <Card>
              <CardHeader title="Incident timeline" subtitle="Shared with the citizen and official portals" />
              <div className="p-4">
                <IncidentTimeline updates={updates} status={selected.status} />
              </div>
            </Card>
          </div>

          <div className="space-y-4">
            <Card>
              <CardHeader title="Response status" icon={<Clock className="h-4 w-4" />} />
              <div className="space-y-2 p-4 text-[0.74rem]">
                {[
                  ["Assigned team", assignedTeam ? `${assignedTeam.name} (${assignedTeam.status})` : "Not assigned"],
                  ["Team base", assignedTeam?.baseLocation ?? "—"],
                  ["Acknowledged", selected.acknowledgedAt ? formatDate(selected.acknowledgedAt) : "Pending"],
                  ["Verified", selected.verifiedAt ? formatDate(selected.verifiedAt) : "Not verified"],
                  ["Resolved", selected.resolvedAt ? formatDate(selected.resolvedAt) : "Open"],
                  ["Duplicate flag", selected.duplicateOf ? `${selected.duplicateOf} (${selected.duplicateScore})` : "None"],
                ].map(([label, value]) => (
                  <div key={label} className="flex items-start justify-between gap-2 border-b border-line/60 pb-1.5 last:border-0">
                    <span className="text-slateblue/55">{label}</span>
                    <span className="text-right font-medium text-navy">{value}</span>
                  </div>
                ))}
                {selected.resolutionNotes ? (
                  <div className="rounded-lg bg-teal/[0.05] p-2.5">
                    <p className="label-xs !text-teal">Resolution</p>
                    <p className="mt-0.5 text-[0.72rem] text-slateblue/75">{selected.resolutionNotes}</p>
                  </div>
                ) : null}
              </div>
            </Card>

            <Card>
              <CardHeader title="Tasks" icon={<ClipboardList className="h-4 w-4" />} />
              <div className="divide-y divide-line">
                {teamTasks.length === 0 ? <p className="px-4 py-4 text-[0.74rem] text-slateblue/60">No tasks created.</p> : teamTasks.map((task) => (
                  <div key={task.id} className="flex items-start justify-between gap-2 px-4 py-2">
                    <div>
                      <p className="text-[0.74rem] font-medium text-navy">{task.title}</p>
                      <p className="text-[0.64rem] text-slateblue/55">{task.assigneeName ?? "Unassigned"}</p>
                    </div>
                    <Badge tone={task.status === "DONE" ? "teal" : task.status === "IN_PROGRESS" ? "orange" : "slate"}>{task.status.replace("_", " ")}</Badge>
                  </div>
                ))}
              </div>
            </Card>

            <Card>
              <CardHeader title="Resource requests" icon={<MessageSquare className="h-4 w-4" />} action={<Link href="/authority/resources" className="text-[0.7rem] font-semibold text-teal hover:underline">Approve →</Link>} />
              <div className="divide-y divide-line">
                {requests.length === 0 ? <p className="px-4 py-4 text-[0.74rem] text-slateblue/60">No requests raised.</p> : requests.map((request) => (
                  <div key={request.id} className="px-4 py-2">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[0.7rem] font-medium text-navy">{request.items.map((item) => `${item.quantity} ${item.unit} ${item.name}`).join(" · ")}</p>
                      <Badge tone={request.status === "APPROVED" ? "teal" : request.status === "REJECTED" ? "red" : request.status === "PARTIALLY_APPROVED" ? "orange" : "amber"}>{request.status.replace("_", " ")}</Badge>
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            <Card className="p-4">
              <p className="flex items-center gap-1.5 text-[0.74rem] font-semibold text-navy">
                <CheckCircle2 className="h-3.5 w-3.5 text-teal" /> Team leads
              </p>
              <ul className="mt-2 space-y-1.5 text-[0.7rem] text-slateblue/70">
                {staff.filter((member) => member.teamId === selected.assignedTeamId).map((member) => (
                  <li key={member.id}>• {member.fullName} — {member.designation ?? "Field official"}</li>
                ))}
                {staff.filter((member) => member.teamId === selected.assignedTeamId).length === 0 ? <li>No team assigned yet.</li> : null}
              </ul>
              <div className="mt-2">
                <SimulatedTag>Advisory intelligence · human decision required</SimulatedTag>
              </div>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
