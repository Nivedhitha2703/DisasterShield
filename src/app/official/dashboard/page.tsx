import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { AlertTriangle, ArrowRight, Bell, Box, CheckCheck, ClipboardList, Clock, LifeBuoy, Map, MapPin, Radio, Users } from "lucide-react";
import { db } from "@/db";
import { incidents, notifications, resourceRequests, tasks, teams } from "@/db/schema";
import { Badge, Card, CardHeader, EmptyState, Flash, PageHeader, PriorityBadge, Progress, SimulatedTag, StatCard, StatusBadge, Table, Td, Th } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { latestAlerts, officialStats } from "@/lib/data";
import { formatDate, timeAgo } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function OfficialDashboard({ searchParams }: { searchParams: Promise<{ msg?: string; error?: string }> }) {
  const user = await requireUser(["official"]);
  const params = await searchParams;
  const [stats, myTeamRows, assigned, myTasks, myRequests, districtAlerts, notes] = await Promise.all([
    officialStats(user),
    user.teamId ? db.select().from(teams).where(eq(teams.id, user.teamId)).limit(1) : Promise.resolve([]),
    user.teamId
      ? db.select().from(incidents).where(eq(incidents.assignedTeamId, user.teamId)).orderBy(desc(incidents.updatedAt)).limit(6)
      : Promise.resolve([]),
    db.select().from(tasks).where(eq(tasks.assigneeId, user.id)).orderBy(desc(tasks.updatedAt)).limit(5),
    db.select().from(resourceRequests).where(eq(resourceRequests.requestedById, user.id)).orderBy(desc(resourceRequests.createdAt)).limit(4),
    latestAlerts(3),
    db.select().from(notifications).where(eq(notifications.userId, user.id)).orderBy(desc(notifications.createdAt)).limit(4),
  ]);
  const team = myTeamRows[0];
  const taskTotal = stats.tasksOpen + stats.tasksActive + stats.tasksDone;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={`${user.officialType === "volunteer" ? "Volunteer" : "Field official"} · ${team?.name ?? "Unassigned team"}`}
        title="Field operations dashboard"
        description="Your assignments, tasks and resource requests. Only incidents assigned to your team are visible."
        actions={
          <>
            <Link href="/official/incidents" className="btn btn-primary">
              <LifeBuoy className="h-3.5 w-3.5" /> Assigned incidents
            </Link>
            <Link href="/official/map" className="btn btn-ghost">
              <Map className="h-3.5 w-3.5" /> Operations map
            </Link>
          </>
        }
      />
      <Flash message={params.msg} error={params.error} />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Assigned incidents" value={stats.assigned} hint={`Team ${team?.code ?? "—"}`} tone="navy" icon={<LifeBuoy className="h-4 w-4" />} />
        <StatCard label="Active operations" value={stats.activeOperations} hint="Assigned or in progress" tone="orange" icon={<Radio className="h-4 w-4" />} />
        <StatCard label="My open tasks" value={stats.tasksOpen + stats.tasksActive} hint={`${stats.tasksDone} completed`} tone="teal" icon={<CheckCheck className="h-4 w-4" />} href="/official/tasks" />
        <StatCard label="Completed operations" value={stats.completed} hint="Resolved by your team" tone="slate" icon={<ClipboardList className="h-4 w-4" />} />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.5fr_1fr]">
        <div className="space-y-4">
          <Card>
            <CardHeader title="Team assignments" subtitle={team ? `${team.name} · ${team.type} · ${team.memberCount} members` : "No team linked to your account"} action={<Link href="/official/incidents" className="text-[0.7rem] font-semibold text-teal hover:underline">All →</Link>} />
            {assigned.length === 0 ? (
              <EmptyState title="No assignments yet" description="When the district authority assigns an incident to your team it will appear here immediately." icon={<LifeBuoy className="h-5 w-5" />} />
            ) : (
              <Table>
                <thead>
                  <tr>
                    <Th>Incident</Th>
                    <Th>Category</Th>
                    <Th>Status</Th>
                    <Th>Priority</Th>
                    <Th>Acknowledged</Th>
                    <Th>Updated</Th>
                  </tr>
                </thead>
                <tbody>
                  {assigned.map((incident) => (
                    <tr key={incident.id} className="hover:bg-canvas/60">
                      <Td>
                        <Link href={`/official/incidents?incident=${incident.incidentId}`} className="font-semibold text-navy hover:text-teal">
                          {incident.incidentId}
                        </Link>
                        <p className="max-w-[220px] truncate text-[0.65rem] text-slateblue/55">{incident.locationName}</p>
                      </Td>
                      <Td>{incident.category}</Td>
                      <Td>
                        <StatusBadge status={incident.status} />
                      </Td>
                      <Td>
                        <PriorityBadge priority={(incident.suggestedPriority ?? incident.severity) as "LOW" | "MEDIUM" | "HIGH" | "CRITICAL"} />
                      </Td>
                      <Td className="text-[0.7rem]">{incident.acknowledgedAt ? formatDate(incident.acknowledgedAt) : <span className="font-semibold text-emergency">Pending</span>}</Td>
                      <Td className="whitespace-nowrap text-[0.7rem]">{timeAgo(incident.updatedAt)}</Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            )}
          </Card>

          <Card>
            <CardHeader title="My tasks" subtitle="Update status as the operation progresses" action={<Link href="/official/tasks" className="text-[0.7rem] font-semibold text-teal hover:underline">Manage →</Link>} />
            <div className="divide-y divide-line">
              {myTasks.length === 0 ? (
                <p className="px-4 py-5 text-[0.76rem] text-slateblue/60">No tasks assigned to you.</p>
              ) : (
                myTasks.map((task) => (
                  <div key={task.id} className="flex items-start justify-between gap-3 px-4 py-2.5">
                    <div>
                      <p className="text-[0.78rem] font-semibold text-navy">{task.title}</p>
                      <p className="mt-0.5 text-[0.66rem] text-slateblue/55">{task.notes ?? "No notes"}</p>
                    </div>
                    <Badge tone={task.status === "DONE" ? "teal" : task.status === "IN_PROGRESS" ? "orange" : "slate"}>{task.status.replace("_", " ")}</Badge>
                  </div>
                ))
              )}
            </div>
            <div className="border-t border-line px-4 py-3">
              <div className="flex items-center justify-between text-[0.66rem] text-slateblue/60">
                <span>Task completion</span>
                <span className="font-semibold text-navy">{stats.tasksDone}/{taskTotal}</span>
              </div>
              <div className="mt-1">
                <Progress value={stats.tasksDone} max={Math.max(1, taskTotal)} />
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader title="Resource requests" subtitle="Approval is controlled by the district authority" action={<Link href="/official/resources" className="text-[0.7rem] font-semibold text-teal hover:underline">New request →</Link>} />
            <div className="divide-y divide-line">
              {myRequests.length === 0 ? (
                <p className="px-4 py-5 text-[0.76rem] text-slateblue/60">No resource requests raised yet.</p>
              ) : (
                myRequests.map((request) => (
                  <div key={request.id} className="px-4 py-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[0.72rem] font-semibold text-navy">
                        {request.items.map((item) => `${item.quantity} ${item.unit} ${item.name}`).join(" · ")}
                      </p>
                      <Badge tone={request.status === "APPROVED" ? "teal" : request.status === "REJECTED" ? "red" : request.status === "PARTIALLY_APPROVED" ? "orange" : "slate"}>
                        {request.status.replace("_", " ")}
                      </Badge>
                    </div>
                    <p className="mt-0.5 text-[0.64rem] text-slateblue/50">{request.decisionNote ?? request.note}</p>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>

        <div className="space-y-4">
          <Card className="p-4">
            <p className="flex items-center gap-1.5 text-sm font-semibold text-navy">
              <Users className="h-4 w-4 text-teal" /> Team information
            </p>
            {team ? (
              <dl className="mt-2 grid grid-cols-2 gap-2.5 text-[0.72rem]">
                <div>
                  <dt className="label-xs">Team</dt>
                  <dd className="mt-0.5 font-medium text-navy">{team.name}</dd>
                </div>
                <div>
                  <dt className="label-xs">Code</dt>
                  <dd className="mt-0.5 font-mono text-navy">{team.code}</dd>
                </div>
                <div>
                  <dt className="label-xs">Status</dt>
                  <dd className="mt-0.5"><Badge tone={team.status === "DEPLOYED" ? "orange" : "teal"}>{team.status}</Badge></dd>
                </div>
                <div>
                  <dt className="label-xs">Members</dt>
                  <dd className="mt-0.5 text-navy">{team.memberCount}</dd>
                </div>
                <div className="col-span-2">
                  <dt className="label-xs">Base</dt>
                  <dd className="mt-0.5 flex items-center gap-1 text-navy">
                    <MapPin className="h-3 w-3" /> {team.baseLocation}
                  </dd>
                </div>
              </dl>
            ) : (
              <p className="mt-1.5 text-[0.74rem] text-slateblue/65">Your account is not linked to a team yet. Contact the district control room.</p>
            )}
            <Link href="/official/map" className="btn btn-ghost mt-3 w-full !py-1.5 !text-[0.72rem]">
              Open operations map <ArrowRight className="h-3 w-3" />
            </Link>
          </Card>

          <Card>
            <CardHeader title="Important alerts" icon={<AlertTriangle className="h-4 w-4" />} />
            <div className="divide-y divide-line">
              {districtAlerts.map((alert) => (
                <div key={alert.id} className="px-4 py-2.5">
                  <div className="flex items-center gap-2">
                    <Badge tone={alert.severity === "EMERGENCY" ? "red" : alert.severity === "WARNING" ? "orange" : alert.severity === "WATCH" ? "amber" : "sky"}>{alert.severity}</Badge>
                    <span className="text-[0.6rem] text-slateblue/45">{alert.district}</span>
                  </div>
                  <p className="mt-1 text-[0.74rem] font-semibold text-navy">{alert.title}</p>
                  <p className="mt-0.5 line-clamp-2 text-[0.68rem] text-slateblue/65">{alert.summary}</p>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <CardHeader title="Notifications" icon={<Bell className="h-4 w-4" />} action={<Link href="/official/notifications" className="text-[0.7rem] font-semibold text-teal hover:underline">All →</Link>} />
            <div className="divide-y divide-line">
              {notes.length === 0 ? (
                <p className="px-4 py-5 text-[0.75rem] text-slateblue/60">No notifications yet.</p>
              ) : (
                notes.map((note) => (
                  <div key={note.id} className="px-4 py-2.5">
                    <p className="text-[0.75rem] font-semibold text-navy">{note.title}</p>
                    <p className="mt-0.5 line-clamp-2 text-[0.68rem] text-slateblue/65">{note.body}</p>
                    <p className="mt-1 text-[0.58rem] text-slateblue/40">{timeAgo(note.createdAt)}</p>
                  </div>
                ))
              )}
            </div>
          </Card>

          <div className="card border-dashed p-4">
            <p className="flex items-center gap-1.5 text-[0.74rem] font-semibold text-navy">
              <Clock className="h-3.5 w-3.5 text-teal" /> Availability
            </p>
            <p className="mt-1 text-[0.7rem] leading-relaxed text-slateblue/65">
              Current status: <strong className="text-navy">{user.availability ?? "AVAILABLE"}</strong>. Update it from Profile & Availability.
            </p>
            <div className="mt-2">
              <SimulatedTag>Restricted to your team&apos;s records</SimulatedTag>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
