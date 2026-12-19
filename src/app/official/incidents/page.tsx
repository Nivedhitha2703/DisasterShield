import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { ArrowLeft, CheckCircle2, ClipboardList, Clock, MapPin, MessageSquare, Radio, Siren, Users } from "lucide-react";
import { db } from "@/db";
import { incidentUpdates, incidents, resourceRequests, tasks, teams } from "@/db/schema";
import { acknowledgeAssignment, createFollowUpTask, resolveIncident, updateIncidentProgress } from "@/app/actions/incidents";
import { Badge, Card, CardHeader, EmptyState, Flash, PageHeader, PriorityBadge, SimulatedTag, StatusBadge } from "@/components/ui";
import { IncidentTimeline } from "@/components/incident-timeline";
import { SubmitButton } from "@/components/form";
import { requireUser } from "@/lib/auth";
import { formatDate, timeAgo } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function OfficialIncidentsPage({ searchParams }: { searchParams: Promise<{ incident?: string; msg?: string; error?: string }> }) {
  const user = await requireUser(["official"]);
  const params = await searchParams;
  const teamRows = await db.select().from(teams);
  const assigned = user.teamId
    ? await db.select().from(incidents).where(eq(incidents.assignedTeamId, user.teamId)).orderBy(desc(incidents.updatedAt))
    : [];
  const selected = params.incident ? assigned.find((row) => row.incidentId === params.incident) : undefined;
  const [updates, teamTasks, requests] = selected
    ? await Promise.all([
        db.select().from(incidentUpdates).where(eq(incidentUpdates.incidentId, selected.id)).orderBy(incidentUpdates.createdAt),
        db.select().from(tasks).where(eq(tasks.incidentId, selected.id)),
        db.select().from(resourceRequests).where(eq(resourceRequests.incidentId, selected.id)),
      ])
    : [[], [], []];
  const team = teamRows.find((row) => row.id === user.teamId);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Assigned incidents"
        title={selected ? selected.incidentId : "Team assignments"}
        description={
          selected
            ? "Acknowledge the assignment, publish field progress and file the completion report. Every note is visible to the citizen and the district authority."
            : `Incidents assigned to ${team?.name ?? "your team"}. You cannot access incidents assigned to other teams.`
        }
        actions={
          selected ? (
            <Link href="/official/incidents" className="btn btn-ghost">
              <ArrowLeft className="h-3.5 w-3.5" /> All assignments
            </Link>
          ) : (
            <Link href="/official/map" className="btn btn-ghost">
              <MapPin className="h-3.5 w-3.5" /> Operations map
            </Link>
          )
        }
      />
      <Flash message={params.msg} error={params.error} />

      {selected ? (
        <div className="grid gap-4 xl:grid-cols-[1.45fr_1fr]">
          <div className="space-y-4">
            <Card>
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line p-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={selected.status} />
                    <PriorityBadge priority={(selected.suggestedPriority ?? selected.severity) as "LOW" | "MEDIUM" | "HIGH" | "CRITICAL"} label={`Priority ${(selected.suggestedPriority ?? selected.severity).toLowerCase()}`} />
                    <Badge tone="navy">{selected.category}</Badge>
                  </div>
                  <h2 className="mt-2 text-lg font-semibold text-navy">{selected.locationName}</h2>
                  <p className="mt-0.5 flex items-center gap-1 text-[0.7rem] text-slateblue/55">
                    <MapPin className="h-3 w-3" /> {selected.latitude.toFixed(5)}, {selected.longitude.toFixed(5)} · {selected.district}
                  </p>
                </div>
                <div className="text-right text-[0.68rem] text-slateblue/55">
                  <p>Assigned {selected.assignedAt ? formatDate(selected.assignedAt) : "—"}</p>
                  <p>Updated {timeAgo(selected.updatedAt)}</p>
                  {selected.acknowledgedAt ? <p className="text-teal">Acknowledged {formatDate(selected.acknowledgedAt)}</p> : <p className="font-semibold text-emergency">Acknowledgement pending</p>}
                </div>
              </div>
              <div className="space-y-3 p-4">
                <div>
                  <p className="label-xs">Situation reported by citizen</p>
                  <p className="mt-1 text-[0.8rem] leading-relaxed text-slateblue/80">{selected.description}</p>
                </div>
                <div className="grid gap-2 sm:grid-cols-3">
                  {[
                    ["Affected people", String(selected.affectedPeople)],
                    ["Assistance", selected.assistance],
                    ["Contact", selected.reporterContact],
                  ].map(([label, value]) => (
                    <div key={label} className="rounded-lg border border-line bg-canvas/50 px-2.5 py-2">
                      <p className="label-xs">{label}</p>
                      <p className="mt-0.5 text-[0.72rem] font-medium text-navy">{value}</p>
                    </div>
                  ))}
                </div>
                {selected.priorityReason ? (
                  <div className="rounded-lg border border-line bg-canvas/50 p-2.5">
                    <p className="label-xs">Why the district approved this priority</p>
                    <p className="mt-0.5 text-[0.72rem] leading-relaxed text-slateblue/70">{selected.priorityReason}</p>
                  </div>
                ) : null}
              </div>
            </Card>

            <Card>
              <CardHeader title="Field actions" subtitle="Notes are published to the citizen timeline and the audit log" icon={<Radio className="h-4 w-4" />} />
              <div className="grid gap-3 p-4 sm:grid-cols-2">
                <form action={acknowledgeAssignment} className="rounded-xl border border-line bg-canvas/40 p-3">
                  <input type="hidden" name="incidentId" value={selected.id} />
                  <p className="flex items-center gap-1.5 text-[0.78rem] font-semibold text-navy">
                    <CheckCircle2 className="h-3.5 w-3.5 text-teal" /> Acknowledge assignment
                  </p>
                  <p className="mt-1 text-[0.68rem] leading-relaxed text-slateblue/65">
                    Confirms your team has received the task. The citizen and control room are notified.
                  </p>
                  <SubmitButton pendingLabel="Acknowledging…" className="btn btn-teal mt-2 w-full !py-1.5 !text-[0.72rem]">
                    Acknowledge now
                  </SubmitButton>
                </form>
                <form action={updateIncidentProgress} className="rounded-xl border border-line bg-canvas/40 p-3">
                  <input type="hidden" name="incidentId" value={selected.id} />
                  <p className="flex items-center gap-1.5 text-[0.78rem] font-semibold text-navy">
                    <MessageSquare className="h-3.5 w-3.5 text-emergency" /> Publish progress update
                  </p>
                  <textarea
                    name="note"
                    required
                    rows={2}
                    placeholder="e.g. 8 families evacuated, medical triage complete, boat returning for remaining residents"
                    className="field mt-1.5 !py-1.5 !text-xs"
                  />
                  <SubmitButton pendingLabel="Publishing…" className="btn btn-primary mt-2 w-full !py-1.5 !text-[0.72rem]">
                    Publish to citizen timeline
                  </SubmitButton>
                </form>
              </div>
              <div className="border-t border-line p-4">
                <form action={resolveIncident} className="rounded-xl border border-teal/25 bg-teal/[0.04] p-3">
                  <input type="hidden" name="incidentId" value={selected.id} />
                  <p className="flex items-center gap-1.5 text-[0.78rem] font-semibold text-navy">
                    <Siren className="h-3.5 w-3.5 text-teal" /> Submit completion report & resolve
                  </p>
                  <p className="mt-1 text-[0.68rem] leading-relaxed text-slateblue/65">
                    Resolving releases your team back to available and closes the incident for the citizen. The district authority sees the same record.
                  </p>
                  <textarea
                    name="resolutionNotes"
                    required
                    rows={2}
                    placeholder="Completion summary: people rescued, property secured, follow-up required…"
                    className="field mt-1.5 !py-1.5 !text-xs"
                  />
                  <SubmitButton pendingLabel="Resolving…" className="btn btn-emergency mt-2 w-full !py-1.5 !text-[0.72rem]" confirm="Resolve this incident and release the team?">
                    Resolve incident
                  </SubmitButton>
                </form>
              </div>
            </Card>

            <Card>
              <CardHeader title="Timeline" subtitle="Shared with the citizen and authority portals" />
              <div className="p-4">
                <IncidentTimeline updates={updates} status={selected.status} />
              </div>
            </Card>
          </div>

          <div className="space-y-4">
            <Card>
              <CardHeader title="Tasks for this incident" icon={<ClipboardList className="h-4 w-4" />} action={<Link href="/official/tasks" className="text-[0.7rem] font-semibold text-teal hover:underline">Manage →</Link>} />
              <div className="divide-y divide-line">
                {teamTasks.length === 0 ? (
                  <p className="px-4 py-4 text-[0.74rem] text-slateblue/60">No tasks created for this incident.</p>
                ) : (
                  teamTasks.map((task) => (
                    <div key={task.id} className="px-4 py-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-[0.76rem] font-semibold text-navy">{task.title}</p>
                        <Badge tone={task.status === "DONE" ? "teal" : task.status === "IN_PROGRESS" ? "orange" : "slate"}>{task.status.replace("_", " ")}</Badge>
                      </div>
                      <p className="mt-0.5 text-[0.66rem] text-slateblue/55">{task.assigneeName ?? "Unassigned"} · {task.notes}</p>
                    </div>
                  ))
                )}
              </div>
              <form action={createFollowUpTask} className="space-y-2 border-t border-line p-3">
                <input type="hidden" name="incidentId" value={selected.id} />
                <p className="text-[0.72rem] font-semibold text-navy">Add a follow-up task</p>
                <input name="title" required placeholder="Task title (assigned to you)" className="field !py-1.5 !text-xs" />
                <SubmitButton pendingLabel="Adding…" className="btn btn-ghost w-full !py-1.5 !text-[0.72rem]">
                  Add task
                </SubmitButton>
              </form>
            </Card>

            <Card>
              <CardHeader title="Resource requests" icon={<Users className="h-4 w-4" />} action={<Link href="/official/resources" className="text-[0.7rem] font-semibold text-teal hover:underline">New →</Link>} />
              <div className="divide-y divide-line">
                {requests.length === 0 ? (
                  <p className="px-4 py-4 text-[0.74rem] text-slateblue/60">No requests raised for this incident.</p>
                ) : (
                  requests.map((request) => (
                    <div key={request.id} className="px-4 py-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[0.72rem] font-semibold text-navy">{request.items.map((item) => `${item.quantity} ${item.unit} ${item.name}`).join(" · ")}</p>
                        <Badge tone={request.status === "APPROVED" ? "teal" : request.status === "REJECTED" ? "red" : request.status === "PARTIALLY_APPROVED" ? "orange" : "slate"}>
                          {request.status.replace("_", " ")}
                        </Badge>
                      </div>
                      <p className="mt-0.5 text-[0.66rem] text-slateblue/55">{request.decisionNote ?? request.note}</p>
                    </div>
                  ))
                )}
              </div>
            </Card>

            <Card className="p-4">
              <p className="flex items-center gap-1.5 text-[0.74rem] font-semibold text-navy">
                <Clock className="h-3.5 w-3.5 text-teal" /> Field reminders
              </p>
              <ul className="mt-1.5 space-y-1 text-[0.7rem] leading-relaxed text-slateblue/65">
                <li>• Do not share citizen contact details outside the response team.</li>
                <li>• Log progress notes before leaving the operation area.</li>
                <li>• Volunteers may only update tasks assigned to them.</li>
              </ul>
              <div className="mt-2">
                <SimulatedTag>Assignment scoped to your team</SimulatedTag>
              </div>
            </Card>
          </div>
        </div>
      ) : (
        <Card>
          <CardHeader title="Team assignments" subtitle="Sorted by most recent update" />
          {assigned.length === 0 ? (
            <EmptyState title="No assignments" description="Your team has no incidents assigned right now." icon={<Siren className="h-5 w-5" />} />
          ) : (
            <div className="grid gap-3 p-4 md:grid-cols-2">
              {assigned.map((incident) => (
                <Link key={incident.id} href={`/official/incidents?incident=${incident.incidentId}`} className="rounded-xl border border-line bg-white p-3 transition hover:-translate-y-0.5 hover:border-teal/40 hover:shadow-md">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[0.74rem] font-semibold text-navy">{incident.incidentId}</span>
                    <StatusBadge status={incident.status} />
                    <PriorityBadge priority={(incident.suggestedPriority ?? incident.severity) as "LOW" | "MEDIUM" | "HIGH" | "CRITICAL"} />
                  </div>
                  <p className="mt-1.5 text-[0.8rem] font-semibold text-navy">{incident.category} · {incident.locationName}</p>
                  <p className="mt-0.5 line-clamp-2 text-[0.72rem] leading-relaxed text-slateblue/70">{incident.description}</p>
                  <div className="mt-2 flex items-center justify-between text-[0.64rem] text-slateblue/50">
                    <span>{incident.affectedPeople} affected · {incident.assistance}</span>
                    <span>{timeAgo(incident.updatedAt)}</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
