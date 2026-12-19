import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  CheckCircle2,
  ClipboardList,
  Clock,
  HeartPulse,
  LifeBuoy,
  MapPin,
  Siren,
  Sparkles,
  Tent,
} from "lucide-react";
import { db } from "@/db";
import { alerts, incidents, notifications, shelters } from "@/db/schema";
import { AlertBadge, Avatar, Badge, Card, CardHeader, EmptyState, Flash, PageHeader, PriorityBadge, Progress, SimulatedTag, StatCard, StatusBadge, Table, Td, Th } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { citizenStats, latestAlerts } from "@/lib/data";
import { formatDate, timeAgo } from "@/lib/utils";

export const dynamic = "force-dynamic";

const CHECKLIST = [
  { label: "Emergency contacts saved (112 / 1078)", done: true },
  { label: "Go-bag packed for 3 days", done: true },
  { label: "Nearest shelter route known", done: false },
  { label: "Family reunion point agreed", done: false },
  { label: "Important documents waterproofed", done: true },
];

export default async function CitizenDashboard({ searchParams }: { searchParams: Promise<{ msg?: string; error?: string }> }) {
  const user = await requireUser(["citizen"]);
  const params = await searchParams;
  const [stats, myIncidents, districtAlerts, nearbyShelters, notes] = await Promise.all([
    citizenStats(user.id),
    db.select().from(incidents).where(eq(incidents.reporterId, user.id)).orderBy(desc(incidents.createdAt)).limit(5),
    latestAlerts(3),
    db.select().from(shelters).where(eq(shelters.status, "OPEN")).limit(3),
    db
      .select()
      .from(notifications)
      .where(eq(notifications.userId, user.id))
      .orderBy(desc(notifications.createdAt))
      .limit(4),
  ]);
  const preparedness = Math.round((CHECKLIST.filter((item) => item.done).length / CHECKLIST.length) * 100);
  const active = myIncidents.find((incident) => ["VERIFIED", "ASSIGNED", "IN_PROGRESS"].includes(incident.status));

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={`Welcome back, ${user.fullName.split(" ")[0]}`}
        title="Your safety command centre"
        description="Track your reports, receive district alerts and keep your household prepared."
        actions={
          <>
            <Link href="/citizen/report" className="btn btn-emergency">
              <Siren className="h-3.5 w-3.5" /> Report an Emergency
            </Link>
            <Link href="/citizen/assistant" className="btn btn-ghost">
              <Sparkles className="h-3.5 w-3.5" /> Ask the assistant
            </Link>
          </>
        }
      />
      <Flash message={params.msg} error={params.error} />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="My incident reports" value={stats.total} hint="All reports you have submitted" tone="navy" icon={<LifeBuoy className="h-4 w-4" />} href="/citizen/reports" />
        <StatCard label="Pending verification" value={stats.pending} hint="Awaiting district control room review" tone="orange" icon={<Clock className="h-4 w-4" />} href="/citizen/track" />
        <StatCard label="Active assistance" value={stats.active} hint="Verified, assigned or in progress" tone="teal" icon={<HeartPulse className="h-4 w-4" />} href="/citizen/track" />
        <StatCard label="Resolved incidents" value={stats.resolved} hint="Completed with a resolution report" tone="slate" icon={<CheckCircle2 className="h-4 w-4" />} href="/citizen/reports" />
      </div>

      {active ? (
        <div className="relative overflow-hidden rounded-xl border border-emergency/25 bg-navy p-5 text-white">
          <div className="pointer-events-none absolute inset-0 grid-lines opacity-40" />
          <div className="relative flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-[0.6rem] font-semibold uppercase tracking-[0.16em] text-emergency">Active operation</p>
              <h2 className="mt-1 text-lg font-semibold">
                {active.incidentId} · {active.category} at {active.locationName}
              </h2>
              <p className="mt-1.5 max-w-2xl text-[0.8rem] leading-relaxed text-white/70">
                {active.description}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <StatusBadge status={active.status} />
                <PriorityBadge priority={(active.suggestedPriority ?? active.severity) as "LOW" | "MEDIUM" | "HIGH" | "CRITICAL"} label={`Priority ${(active.suggestedPriority ?? active.severity).toLowerCase()}`} />
                <span className="text-[0.68rem] text-white/55">Last update {timeAgo(active.updatedAt)}</span>
              </div>
            </div>
            <Link href={`/citizen/track?incident=${active.incidentId}`} className="btn btn-emergency">
              Track incident <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      ) : null}

      <div className="grid gap-4 xl:grid-cols-[1.55fr_1fr]">
        <div className="space-y-4">
          <Card>
            <CardHeader
              title="My incident reports"
              subtitle="The five most recent reports you have submitted"
              action={
                <Link href="/citizen/reports" className="text-[0.7rem] font-semibold text-teal hover:underline">
                  View all →
                </Link>
              }
            />
            {myIncidents.length === 0 ? (
              <EmptyState
                title="No reports yet"
                description="When you report an emergency, the incident ID and full status timeline will appear here."
                icon={<Siren className="h-5 w-5" />}
                action={{ href: "/citizen/report", label: "Report an emergency" }}
              />
            ) : (
              <Table>
                <thead>
                  <tr>
                    <Th>Incident</Th>
                    <Th>Category</Th>
                    <Th>Status</Th>
                    <Th>Priority</Th>
                    <Th>Submitted</Th>
                  </tr>
                </thead>
                <tbody>
                  {myIncidents.map((incident) => (
                    <tr key={incident.id} className="hover:bg-canvas/60">
                      <Td>
                        <Link href={`/citizen/track?incident=${incident.incidentId}`} className="font-semibold text-navy hover:text-teal">
                          {incident.incidentId}
                        </Link>
                        <p className="text-[0.65rem] text-slateblue/55">{incident.locationName}</p>
                      </Td>
                      <Td>{incident.category}</Td>
                      <Td>
                        <StatusBadge status={incident.status} />
                      </Td>
                      <Td>
                        <PriorityBadge priority={(incident.suggestedPriority ?? incident.severity) as "LOW" | "MEDIUM" | "HIGH" | "CRITICAL"} />
                      </Td>
                      <Td className="whitespace-nowrap text-[0.7rem]">{formatDate(incident.createdAt)}</Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            )}
          </Card>

          <Card>
            <CardHeader title="Relevant alerts" subtitle="Published by the district emergency operations centre" action={<Link href="/citizen/alerts" className="text-[0.7rem] font-semibold text-teal hover:underline">All alerts →</Link>} />
            <div className="divide-y divide-line">
              {districtAlerts.map((alert) => (
                <div key={alert.id} className="px-4 py-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <AlertBadge severity={alert.severity} />
                    <span className="text-[0.62rem] uppercase tracking-wider text-slateblue/45">{alert.district}</span>
                    <span className="ml-auto text-[0.62rem] text-slateblue/45">{timeAgo(alert.createdAt)}</span>
                  </div>
                  <p className="mt-1.5 text-[0.82rem] font-semibold text-navy">{alert.title}</p>
                  <p className="mt-0.5 text-[0.74rem] leading-relaxed text-slateblue/70">{alert.summary}</p>
                </div>
              ))}
            </div>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader title="Preparedness checklist" subtitle={`${preparedness}% of household actions complete`} icon={<ClipboardList className="h-4 w-4" />} action={<Link href="/citizen/preparedness" className="text-[0.7rem] font-semibold text-teal hover:underline">Open →</Link>} />
            <div className="px-4 pb-3 pt-3">
              <Progress value={preparedness} max={100} tone={preparedness > 60 ? "teal" : "orange"} />
              <ul className="mt-3 space-y-2">
                {CHECKLIST.map((item) => (
                  <li key={item.label} className="flex items-start gap-2 text-[0.75rem] text-slateblue/80">
                    <span className={`mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full ${item.done ? "bg-teal text-white" : "bg-slate-100 text-slateblue/40"}`}>
                      {item.done ? <CheckCircle2 className="h-2.5 w-2.5" /> : <Clock className="h-2.5 w-2.5" />}
                    </span>
                    <span className={item.done ? "line-through decoration-slateblue/30" : ""}>{item.label}</span>
                  </li>
                ))}
              </ul>
            </div>
          </Card>

          <Card>
            <CardHeader title="Nearby verified shelters" subtitle="Occupancy maintained by camp officials" icon={<Tent className="h-4 w-4" />} action={<Link href="/citizen/shelters" className="text-[0.7rem] font-semibold text-teal hover:underline">All →</Link>} />
            <div className="divide-y divide-line">
              {nearbyShelters.map((shelter) => (
                <div key={shelter.id} className="px-4 py-3">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-[0.78rem] font-semibold text-navy">{shelter.name}</p>
                    <Badge tone={shelter.status === "OPEN" ? "teal" : "orange"}>{shelter.status}</Badge>
                  </div>
                  <p className="mt-0.5 flex items-center gap-1 text-[0.66rem] text-slateblue/55">
                    <MapPin className="h-3 w-3" /> {shelter.district}
                  </p>
                  <div className="mt-2">
                    <Progress value={shelter.occupancy} max={shelter.capacity} tone={shelter.occupancy / Math.max(1, shelter.capacity) > 0.85 ? "orange" : "teal"} />
                    <p className="mt-1 text-[0.62rem] text-slateblue/55">{shelter.occupancy} of {shelter.capacity} occupied</p>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <CardHeader title="Recent notifications" subtitle="Updates on your reports" icon={<Bell className="h-4 w-4" />} action={<Link href="/citizen/notifications" className="text-[0.7rem] font-semibold text-teal hover:underline">All →</Link>} />
            <div className="divide-y divide-line">
              {notes.length === 0 ? (
                <p className="px-4 py-5 text-[0.75rem] text-slateblue/60">No notifications yet.</p>
              ) : (
                notes.map((note) => (
                  <div key={note.id} className="flex gap-2.5 px-4 py-2.5">
                    <Avatar name={note.title} size="sm" tone={note.kind === "success" ? "teal" : note.kind === "error" ? "orange" : "navy"} />
                    <div className="min-w-0">
                      <p className="truncate text-[0.75rem] font-semibold text-navy">{note.title}</p>
                      <p className="line-clamp-2 text-[0.68rem] leading-snug text-slateblue/65">{note.body}</p>
                      <p className="mt-0.5 text-[0.58rem] text-slateblue/40">{timeAgo(note.createdAt)}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </Card>

          <div className="card border-dashed p-4">
            <p className="flex items-center gap-1.5 text-[0.75rem] font-semibold text-navy">
              <AlertTriangle className="h-3.5 w-3.5 text-critical" /> Before you travel
            </p>
            <p className="mt-1 text-[0.7rem] leading-relaxed text-slateblue/65">
              Check active alerts and shelter occupancy before moving. In a life-threatening situation call 112 first.
            </p>
            <div className="mt-2">
              <SimulatedTag>Demonstration workspace</SimulatedTag>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
