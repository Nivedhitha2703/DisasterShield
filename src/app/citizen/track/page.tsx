import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { AlertTriangle, CheckCircle2, Clock, MapPin, Siren } from "lucide-react";
import { db } from "@/db";
import { incidentUpdates, incidents } from "@/db/schema";
import { Badge, Card, CardHeader, EmptyState, Flash, PageHeader, PriorityBadge, SimulatedTag, StatusBadge } from "@/components/ui";
import { IncidentTimeline } from "@/components/incident-timeline";
import { requireUser } from "@/lib/auth";
import { formatDate, timeAgo } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function CitizenTrackPage({ searchParams }: { searchParams: Promise<{ incident?: string; msg?: string; error?: string }> }) {
  const user = await requireUser(["citizen"]);
  const params = await searchParams;
  const rows = await db.select().from(incidents).where(eq(incidents.reporterId, user.id)).orderBy(desc(incidents.createdAt));
  const selected = params.incident ? rows.find((row) => row.incidentId === params.incident) : undefined;
  const updates = selected
    ? await db.select().from(incidentUpdates).where(eq(incidentUpdates.incidentId, selected.id)).orderBy(incidentUpdates.createdAt)
    : [];

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Incident tracking"
        title={selected ? `Tracking ${selected.incidentId}` : "Track your incidents"}
        description="Follow the full lifecycle of your report — from submission to resolution, with every actor and timestamp recorded."
        actions={
          <Link href="/citizen/report" className="btn btn-emergency">
            <Siren className="h-3.5 w-3.5" /> Report new emergency
          </Link>
        }
      />
      <Flash message={params.msg} error={params.error} />

      {selected ? (
        <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
          <div className="space-y-4">
            <Card className="border-teal/30 bg-teal/[0.04] p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="flex items-center gap-1.5 text-[0.62rem] font-semibold uppercase tracking-[0.14em] text-teal">
                    <CheckCircle2 className="h-3 w-3" /> Report received — tracking instructions
                  </p>
                  <p className="mt-1 font-mono text-lg font-semibold text-navy">{selected.incidentId}</p>
                  <p className="mt-1 text-[0.72rem] text-slateblue/70">
                    Submitted {formatDate(selected.createdAt)} · {timeAgo(selected.createdAt)}
                  </p>
                </div>
                <StatusBadge status={selected.status} />
              </div>
              <ol className="mt-3 grid gap-1.5 text-[0.72rem] text-slateblue/75 sm:grid-cols-2">
                <li>• Keep this incident ID for any follow-up call to 1078.</li>
                <li>• You will be notified on every status change.</li>
                <li>• Stay reachable on {selected.reporterContact.split("·").pop()?.trim() ?? "your registered number"}.</li>
                <li>• Move to safety while the response is dispatched.</li>
              </ol>
            </Card>

            <Card>
              <CardHeader title="Status timeline" subtitle="Every transition is recorded by the acting portal" action={<Badge tone="navy">{updates.length} events</Badge>} />
              <div className="p-4">
                <IncidentTimeline updates={updates} status={selected.status} />
              </div>
            </Card>

            {selected.status === "REJECTED" ? (
              <Card className="border-critical/25 p-4">
                <p className="flex items-center gap-1.5 text-sm font-semibold text-critical">
                  <AlertTriangle className="h-4 w-4" /> Report not taken forward
                </p>
                <p className="mt-1.5 text-[0.78rem] leading-relaxed text-slateblue/80">{selected.rejectionReason}</p>
                <p className="mt-2 text-[0.7rem] text-slateblue/60">If you believe this is incorrect, call 1078 and quote {selected.incidentId}.</p>
              </Card>
            ) : null}
          </div>

          <div className="space-y-4">
            <Card>
              <CardHeader title="Incident record" subtitle="Stored in the shared district database" />
              <dl className="grid gap-3 p-4 sm:grid-cols-2">
                {[
                  ["Category", selected.category],
                  ["Location", selected.locationName],
                  ["District", selected.district],
                  ["Affected people", String(selected.affectedPeople)],
                  ["Assistance required", selected.assistance],
                  ["Reporter severity", selected.severity],
                  ["Suggested priority", selected.suggestedPriority ?? selected.severity],
                  ["Priority approved", selected.priorityApproved ? "Yes — by district authority" : "Pending approval"],
                  ["Coordinates", `${selected.latitude.toFixed(5)}, ${selected.longitude.toFixed(5)}`],
                  ["Assigned team", selected.assignedTeamId ? `Team #${selected.assignedTeamId}` : "Not yet assigned"],
                ].map(([label, value]) => (
                  <div key={label}>
                    <dt className="label-xs">{label}</dt>
                    <dd className="mt-0.5 text-[0.78rem] font-medium text-navy">{value}</dd>
                  </div>
                ))}
              </dl>
              {selected.priorityReason ? (
                <div className="border-t border-line px-4 py-3">
                  <p className="label-xs">Why this priority was suggested</p>
                  <p className="mt-1 text-[0.72rem] leading-relaxed text-slateblue/70">{selected.priorityReason}</p>
                </div>
              ) : null}
              {selected.duplicateOf ? (
                <div className="border-t border-line bg-amber-50/60 px-4 py-3">
                  <p className="text-[0.72rem] font-semibold text-amber-700">Possible duplicate flagged</p>
                  <p className="mt-0.5 text-[0.7rem] text-slateblue/70">
                    Screening matched this report to {selected.duplicateOf} (score {selected.duplicateScore}). A verifier will decide whether to merge them.
                  </p>
                </div>
              ) : null}
              {selected.resolutionNotes ? (
                <div className="border-t border-line bg-teal/[0.05] px-4 py-3">
                  <p className="label-xs !text-teal">Resolution report</p>
                  <p className="mt-1 text-[0.76rem] leading-relaxed text-slateblue/80">{selected.resolutionNotes}</p>
                </div>
              ) : null}
              {selected.photoUrl ? (
                <div className="border-t border-line p-4">
                  <p className="label-xs">Attached photograph</p>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={selected.photoUrl} alt="Incident evidence" className="mt-2 max-h-56 rounded-lg border border-line object-cover" />
                </div>
              ) : null}
            </Card>

            <Card className="p-4">
              <p className="flex items-center gap-1.5 text-sm font-semibold text-navy">
                <Clock className="h-4 w-4 text-teal" /> Need to add information?
              </p>
              <p className="mt-1.5 text-[0.74rem] leading-relaxed text-slateblue/70">
                Call the district control room on <strong>1078</strong> and quote {selected.incidentId}. Updates to the record are made by the responding team and published to this timeline.
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <Badge tone="teal">Last updated {timeAgo(selected.updatedAt)}</Badge>
                <SimulatedTag>Demonstration incident</SimulatedTag>
              </div>
            </Card>
          </div>
        </div>
      ) : (
        <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
          <Card>
            <CardHeader title="Your incidents" subtitle="Select an incident to open its full timeline" />
            {rows.length === 0 ? (
              <EmptyState
                title="No incidents to track"
                description="Submit an emergency report and it will appear here with a generated incident ID."
                icon={<Siren className="h-5 w-5" />}
                action={{ href: "/citizen/report", label: "Report an emergency" }}
              />
            ) : (
              <div className="divide-y divide-line">
                {rows.map((incident) => (
                  <div key={incident.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[0.8rem] font-semibold text-navy">{incident.incidentId}</span>
                        <StatusBadge status={incident.status} />
                        <PriorityBadge priority={(incident.suggestedPriority ?? incident.severity) as "LOW" | "MEDIUM" | "HIGH" | "CRITICAL"} />
                      </div>
                      <p className="mt-1 truncate text-[0.74rem] text-slateblue/70">{incident.category} · {incident.locationName}</p>
                      <p className="mt-0.5 flex items-center gap-1 text-[0.64rem] text-slateblue/45">
                        <MapPin className="h-3 w-3" /> Submitted {formatDate(incident.createdAt)}
                      </p>
                    </div>
                    <Link href={`/citizen/track?incident=${incident.incidentId}`} className="btn btn-ghost !py-1.5 !text-[0.7rem]">
                      Open timeline
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </Card>
          <Card className="p-4">
            <p className="text-sm font-semibold text-navy">How tracking works</p>
            <ol className="mt-2 space-y-2 text-[0.74rem] leading-relaxed text-slateblue/75">
              <li><strong>Submitted</strong> — your report is registered with a unique ID.</li>
              <li><strong>Under verification</strong> — the control room confirms the details.</li>
              <li><strong>Verified</strong> — priority is approved and the incident enters the response queue.</li>
              <li><strong>Assigned</strong> — a rescue team is dispatched and acknowledges the task.</li>
              <li><strong>In progress</strong> — responders publish field updates you can read.</li>
              <li><strong>Resolved</strong> — a completion report closes the incident.</li>
            </ol>
            <p className="mt-3 rounded-lg bg-canvas px-3 py-2 text-[0.68rem] leading-relaxed text-slateblue/65">
              Rejected reports include a written explanation. You can call 1078 to appeal a decision.
            </p>
          </Card>
        </div>
      )}
    </div>
  );
}
