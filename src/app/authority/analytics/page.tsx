import { desc } from "drizzle-orm";
import { Activity, Download, RotateCcw, TrendingUp, Users } from "lucide-react";
import { db } from "@/db";
import { alerts, incidents, resources, shelters, teams, users } from "@/db/schema";
import { resetDemoDataAction, setIncidentPriorityBulk } from "@/app/actions/authority";
import { BarChartCard, DonutChart, TrendChart } from "@/components/charts";
import { Badge, Card, CardHeader, PageHeader, SimulatedTag, StatCard } from "@/components/ui";
import { SubmitButton } from "@/components/form";
import { requireUser } from "@/lib/auth";
import { authorityStats } from "@/lib/data";
import { timeAgo } from "@/lib/utils";

export const dynamic = "force-dynamic";

const DAY_MS = 24 * 60 * 60 * 1000;

export default async function AuthorityAnalyticsPage({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  await requireUser(["authority"]);
  const params = await searchParams;
  const [stats, allIncidents, allTeams, inventory, allShelters, allUsers, alertRows] = await Promise.all([
    authorityStats(),
    db.select().from(incidents).orderBy(desc(incidents.createdAt)),
    db.select().from(teams),
    db.select().from(resources),
    db.select().from(shelters),
    db.select({ role: users.role, status: users.status, officialType: users.officialType }).from(users),
    db.select().from(alerts).orderBy(desc(alerts.createdAt)).limit(1),
  ]);

  const trend = Array.from({ length: 14 }).map((_, index) => {
    const dayStart = new Date(Date.now() - (13 - index) * DAY_MS);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(dayStart.getTime() + DAY_MS);
    const inDay = allIncidents.filter((incident) => incident.createdAt >= dayStart && incident.createdAt < dayEnd);
    return {
      label: dayStart.toLocaleDateString("en-IN", { day: "2-digit", month: "short" }),
      reported: inDay.length,
      resolved: inDay.filter((incident) => incident.status === "RESOLVED").length,
    };
  });

  const categoryMap = new Map<string, number>();
  for (const incident of allIncidents) categoryMap.set(incident.category, (categoryMap.get(incident.category) ?? 0) + 1);
  const categoryData = Array.from(categoryMap.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([label, value]) => ({ label, value }));

  const priorityData = ["CRITICAL", "HIGH", "MEDIUM", "LOW"].map((priority) => ({
    name: priority,
    value: allIncidents.filter((incident) => (incident.suggestedPriority ?? incident.severity) === priority).length,
  }));

  const resolved = allIncidents.filter((incident) => incident.resolvedAt);
  const avgResponseHours = resolved.length
    ? Math.round(resolved.reduce((sum, incident) => sum + (new Date(incident.resolvedAt!).getTime() - new Date(incident.createdAt).getTime()) / 3_600_000, 0) / resolved.length)
    : 0;

  const teamPerformance = allTeams.map((team) => ({
    label: team.code.replace("TN-", ""),
    value: allIncidents.filter((incident) => incident.assignedTeamId === team.id && incident.status === "RESOLVED").length,
  }));

  const resourceData = inventory
    .map((resource) => ({ label: resource.name.split(" ")[0], value: resource.quantity - resource.allocated }))
    .slice(0, 8);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Analytics"
        title="District performance analytics"
        description="Operational metrics derived from incident, team, resource and shelter records. No hardcoded figures."
        actions={
          <div className="flex gap-2">
            <form action={setIncidentPriorityBulk}>
              <input type="hidden" name="priority" value="HIGH" />
              <input type="hidden" name="status" value="PENDING" />
              <SubmitButton pendingLabel="Exporting…" className="btn btn-ghost !py-1.5 !text-[0.7rem]">
                <Download className="h-3 w-3" /> Export queue snapshot
              </SubmitButton>
            </form>
            <form action={resetDemoDataAction}>
              <SubmitButton pendingLabel="Resetting…" className="btn btn-ghost !py-1.5 !text-[0.7rem]" confirm="Reset all demonstration data and sessions?">
                <RotateCcw className="h-3 w-3" /> Reset demo data
              </SubmitButton>
            </form>
          </div>
        }
      />
      {params.msg ? (
        <div className="rounded-lg border border-teal/25 bg-teal/5 px-3 py-2 text-[0.75rem] font-medium text-teal">{params.msg}</div>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total incidents" value={stats.totalIncidents} hint={`${stats.resolved} resolved (${stats.totalIncidents ? Math.round((stats.resolved / stats.totalIncidents) * 100) : 0}%)`} tone="navy" icon={<Activity className="h-4 w-4" />} />
        <StatCard label="Avg. time to resolution" value={`${avgResponseHours}h`} hint="From report submission to resolution" tone="orange" icon={<TrendingUp className="h-4 w-4" />} />
        <StatCard label="Verification backlog" value={stats.submitted + stats.underVerification} hint="Awaiting authority review" tone="red" icon={<Users className="h-4 w-4" />} />
        <StatCard label="Registered accounts" value={allUsers.length} hint={`${stats.registeredCitizens} citizens · ${stats.activeOfficials} officials · ${stats.registeredVolunteers} volunteers`} tone="teal" icon={<Users className="h-4 w-4" />} />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.5fr_1fr]">
        <div className="space-y-4">
          <Card>
            <CardHeader title="Reporting trend" subtitle="Reported vs resolved, last 14 days" />
            <div className="p-3">
              <TrendChart data={trend} series={[{ key: "reported", color: "#FF8A34", name: "Reported" }, { key: "resolved", color: "#16A394", name: "Resolved" }]} />
            </div>
          </Card>
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader title="Incidents by category" subtitle="All recorded reports" />
              <div className="p-3">
                {categoryData.length ? <BarChartCard data={categoryData} color="#263B59" name="Incidents" /> : <p className="py-10 text-center text-sm text-slateblue/60">No data</p>}
              </div>
            </Card>
            <Card>
              <CardHeader title="Priority distribution" subtitle="Suggested priorities" />
              <div className="p-3">
                {priorityData.some((entry) => entry.value > 0) ? <DonutChart data={priorityData} /> : <p className="py-10 text-center text-sm text-slateblue/60">No data</p>}
              </div>
            </Card>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader title="Resolved operations by team" subtitle="Completed incidents per team code" />
              <div className="p-3">
                <BarChartCard data={teamPerformance} color="#16A394" name="Resolved" />
              </div>
            </Card>
            <Card>
              <CardHeader title="Available inventory" subtitle="Free stock by resource" />
              <div className="p-3">
                <BarChartCard data={resourceData} color="#FF8A34" name="Available" />
              </div>
            </Card>
          </div>
        </div>

        <div className="space-y-4">
          <Card className="p-4">
            <p className="text-sm font-semibold text-navy">Operational summary</p>
            <dl className="mt-2 space-y-1.5 text-[0.74rem]">
              {[
                ["Submitted", stats.submitted],
                ["Under verification", stats.underVerification],
                ["Verified", stats.verified],
                ["Assigned", stats.assigned],
                ["In progress", stats.inProgress],
                ["Resolved", stats.resolved],
                ["Rejected", stats.rejected],
                ["Critical unresolved", stats.critical],
              ].map(([label, value]) => (
                <div key={String(label)} className="flex items-center justify-between border-b border-line/60 pb-1.5 last:border-0">
                  <dt className="text-slateblue/60">{label}</dt>
                  <dd className="font-semibold text-navy">{value}</dd>
                </div>
              ))}
            </dl>
          </Card>

          <Card className="p-4">
            <p className="text-sm font-semibold text-navy">Asset readiness</p>
            <div className="mt-2 space-y-2 text-[0.72rem]">
              <div className="flex items-center justify-between">
                <span className="text-slateblue/65">Teams available</span>
                <span className="font-semibold text-navy">{stats.availableTeams}/{stats.totalTeams}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slateblue/65">Shelters open</span>
                <span className="font-semibold text-navy">{stats.openShelters}/{allShelters.length}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slateblue/65">Shelter occupancy</span>
                <span className="font-semibold text-navy">{stats.shelterOccupancy}/{stats.shelterCapacity}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slateblue/65">Low-stock resources</span>
                <span className="font-semibold text-critical">{inventory.filter((resource) => resource.quantity - resource.allocated <= resource.lowStockThreshold).length}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slateblue/65">Active alerts</span>
                <span className="font-semibold text-navy">{alertRows.filter((alert) => alert.isActive).length}</span>
              </div>
            </div>
            {alertRows[0] ? <p className="mt-2 text-[0.64rem] text-slateblue/45">Latest bulletin: {alertRows[0].title} · {timeAgo(alertRows[0].createdAt)}</p> : null}
          </Card>

          <Card className="border-dashed p-4">
            <p className="text-sm font-semibold text-navy">Demonstration controls</p>
            <p className="mt-1 text-[0.72rem] leading-relaxed text-slateblue/65">
              Reset restores the seeded Cuddalore flood scenario, tasks, requests, notifications and audit entries, and invalidates all sessions. Use it between judge demonstrations.
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <SimulatedTag>Controlled demo reset</SimulatedTag>
              <Badge tone="navy">Authorised only</Badge>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
