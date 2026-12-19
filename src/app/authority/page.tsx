import Link from "next/link";
import { desc } from "drizzle-orm";
import { Activity, AlertTriangle, ArrowRight, Bell, Box, Building2, CheckCircle2, Clock, LifeBuoy, MapPin, Radio, RotateCcw, ShieldCheck, Tent, Users } from "lucide-react";
import { db } from "@/db";
import { alerts, incidents, resources, shelters, teams } from "@/db/schema";
import { resetDemoDataAction } from "@/app/actions/authority";
import { DonutChart, TrendChart } from "@/components/charts";
import { DisasterMap, type MapMarker } from "@/components/map-view";
import { AlertBadge, Badge, Card, CardHeader, PriorityBadge, Progress, SimulatedTag, StatCard, StatusBadge, Table, Td, Th } from "@/components/ui";
import { SubmitButton } from "@/components/form";
import { requireUser } from "@/lib/auth";
import { authorityStats, latestAlerts, recentAudit } from "@/lib/data";
import { timeAgo } from "@/lib/utils";

export const dynamic = "force-dynamic";

const DAY_MS = 24 * 60 * 60 * 1000;

export default async function AuthorityDashboard() {
  await requireUser(["authority"]);
  const [stats, recentIncidents, allIncidents, allTeams, allShelters, inventory, districtAlerts, activity] = await Promise.all([
    authorityStats(),
    db.select().from(incidents).orderBy(desc(incidents.createdAt)).limit(6),
    db.select({ createdAt: incidents.createdAt, status: incidents.status }).from(incidents),
    db.select().from(teams),
    db.select().from(shelters),
    db.select().from(resources),
    latestAlerts(3),
    recentAudit(7),
  ]);

  const statusData = [
    { name: "Submitted", value: stats.submitted },
    { name: "Verification", value: stats.underVerification },
    { name: "Verified", value: stats.verified },
    { name: "Assigned", value: stats.assigned },
    { name: "In progress", value: stats.inProgress },
    { name: "Resolved", value: stats.resolved },
    { name: "Rejected", value: stats.rejected },
  ].filter((entry) => entry.value > 0);

  const trend = Array.from({ length: 7 }).map((_, index) => {
    const dayStart = new Date(Date.now() - (6 - index) * DAY_MS);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(dayStart.getTime() + DAY_MS);
    const inDay = allIncidents.filter((incident) => incident.createdAt >= dayStart && incident.createdAt < dayEnd);
    return {
      label: dayStart.toLocaleDateString("en-IN", { day: "2-digit", month: "short" }),
      reported: inDay.length,
      resolved: inDay.filter((incident) => incident.status === "RESOLVED").length,
    };
  });

  const mapMarkers: MapMarker[] = [
    ...recentIncidents
      .filter((incident) => incident.status !== "REJECTED" && incident.status !== "RESOLVED")
      .map((incident) => ({
        id: `incident-${incident.id}`,
        kind: "incident" as const,
        lat: incident.latitude,
        lng: incident.longitude,
        label: `${incident.incidentId} · ${incident.category}`,
        sub: `${incident.locationName} · ${incident.status}`,
        href: `/authority/incidents?incident=${incident.incidentId}`,
        tone: incident.severity === "CRITICAL" ? "#E5484D" : "#FF8A34",
      })),
    ...allShelters.map((shelter) => ({
      id: `shelter-${shelter.id}`,
      kind: "shelter" as const,
      lat: shelter.latitude,
      lng: shelter.longitude,
      label: shelter.name,
      sub: `${shelter.district} · ${shelter.occupancy}/${shelter.capacity}`,
    })),
    ...allTeams.map((team) => ({
      id: `team-${team.id}`,
      kind: "team" as const,
      lat: team.latitude,
      lng: team.longitude,
      label: team.name,
      sub: `${team.status} · ${team.baseLocation}`,
    })),
  ];

  const occupancy = stats.shelterCapacity ? Math.round((stats.shelterOccupancy / stats.shelterCapacity) * 100) : 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="label-xs text-critical">Emergency operations centre</p>
          <h1 className="mt-1 text-[1.6rem] font-semibold leading-tight tracking-tight text-navy">Cuddalore district command centre</h1>
          <p className="mt-1.5 max-w-3xl text-sm text-slateblue/75">
            Live view of every incident, team, shelter and resource in the district. All figures are derived from database records, not static placeholders.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="teal">
            <span className="h-1.5 w-1.5 rounded-full bg-teal" /> Systems operational
          </Badge>
          <Badge tone="orange">
            <AlertTriangle className="h-3 w-3" /> {stats.critical} critical
          </Badge>
          <form action={resetDemoDataAction}>
            <SubmitButton pendingLabel="Resetting…" className="btn btn-ghost !py-1.5 !text-[0.7rem]" confirm="Reset all demonstration data? All current records and sessions will be replaced.">
              <RotateCcw className="h-3 w-3" /> Reset demo data
            </SubmitButton>
          </form>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total incidents" value={stats.totalIncidents} hint={`${stats.submitted + stats.underVerification} awaiting verification`} tone="navy" icon={<ShieldCheck className="h-4 w-4" />} href="/authority/incidents" />
        <StatCard label="Pending verification" value={stats.submitted + stats.underVerification} hint="Submitted or under review" tone="orange" icon={<Clock className="h-4 w-4" />} href="/authority/incidents?status=UNDER_VERIFICATION" />
        <StatCard label="Critical incidents" value={stats.critical} hint="Unresolved critical priority" tone="red" icon={<AlertTriangle className="h-4 w-4" />} href="/authority/incidents?priority=CRITICAL" />
        <StatCard label="Active rescue operations" value={stats.assigned + stats.inProgress} hint={`${stats.inProgress} in progress`} tone="teal" icon={<LifeBuoy className="h-4 w-4" />} href="/authority/incidents?status=IN_PROGRESS" />
        <StatCard label="Available teams" value={`${stats.availableTeams}/${stats.totalTeams}`} hint={`${stats.deployedTeams} deployed`} tone="navy" icon={<Users className="h-4 w-4" />} href="/authority/teams" />
        <StatCard label="Registered volunteers" value={stats.registeredVolunteers} hint={`${stats.activeOfficials} active officials`} tone="teal" icon={<Activity className="h-4 w-4" />} href="/authority/volunteers" />
        <StatCard label="Shelter occupancy" value={`${occupancy}%`} hint={`${stats.shelterOccupancy}/${stats.shelterCapacity} across ${stats.openShelters} shelters`} tone="orange" icon={<Tent className="h-4 w-4" />} href="/authority/shelters" />
        <StatCard label="Pending approvals" value={stats.pendingApprovals} hint="Access requests and reports" tone="red" icon={<Bell className="h-4 w-4" />} href="/authority/users" />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.55fr_1fr]">
        <div className="space-y-4">
          <Card>
            <CardHeader
              title="Disaster monitoring map"
              subtitle="Verified incidents, shelters and authorised team bases"
              icon={<MapPin className="h-4 w-4" />}
              action={
                <Link href="/authority/map" className="text-[0.7rem] font-semibold text-teal hover:underline">
                  Full map →
                </Link>
              }
            />
            <div className="p-4">
              <DisasterMap markers={mapMarkers} height={330} />
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Incident management queue"
              subtitle="Newest reports first — verify, assign and track"
              icon={<ShieldCheck className="h-4 w-4" />}
              action={
                <Link href="/authority/incidents" className="text-[0.7rem] font-semibold text-teal hover:underline">
                  Manage all →
                </Link>
              }
            />
            <Table>
              <thead>
                <tr>
                  <Th>Incident</Th>
                  <Th>Category</Th>
                  <Th>Status</Th>
                  <Th>Priority</Th>
                  <Th>Location</Th>
                  <Th>Reported</Th>
                </tr>
              </thead>
              <tbody>
                {recentIncidents.map((incident) => (
                  <tr key={incident.id} className="hover:bg-canvas/60">
                    <Td>
                      <Link href={`/authority/incidents?incident=${incident.incidentId}`} className="font-semibold text-navy hover:text-teal">
                        {incident.incidentId}
                      </Link>
                    </Td>
                    <Td>{incident.category}</Td>
                    <Td>
                      <StatusBadge status={incident.status} />
                    </Td>
                    <Td>
                      <PriorityBadge priority={(incident.suggestedPriority ?? incident.severity) as "LOW" | "MEDIUM" | "HIGH" | "CRITICAL"} />
                    </Td>
                    <Td className="max-w-[200px] truncate">{incident.locationName}</Td>
                    <Td className="whitespace-nowrap text-[0.68rem]">{timeAgo(incident.createdAt)}</Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </Card>

          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader title="Incident trends" subtitle="Last 7 days from incident records" />
              <div className="p-3">
                <TrendChart data={trend} series={[{ key: "reported", color: "#FF8A34", name: "Reported" }, { key: "resolved", color: "#16A394", name: "Resolved" }]} />
              </div>
            </Card>
            <Card>
              <CardHeader title="Response status overview" subtitle="Current distribution" />
              <div className="p-3">
                {statusData.length ? <DonutChart data={statusData} /> : <p className="py-10 text-center text-sm text-slateblue/60">No incidents recorded yet.</p>}
              </div>
            </Card>
          </div>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader title="Resource allocation" subtitle="Allocated vs total stock" icon={<Box className="h-4 w-4" />} action={<Link href="/authority/resources" className="text-[0.7rem] font-semibold text-teal hover:underline">Manage →</Link>} />
            <div className="space-y-2.5 p-4">
              {inventory.slice(0, 6).map((resource) => (
                <div key={resource.id}>
                  <div className="flex items-center justify-between text-[0.7rem]">
                    <span className="text-slateblue/80">{resource.name}</span>
                    <span className="font-semibold text-navy">{resource.quantity - resource.allocated} {resource.unit} free</span>
                  </div>
                  <div className="mt-1">
                    <Progress value={resource.allocated} max={Math.max(1, resource.quantity)} tone={resource.quantity - resource.allocated <= resource.lowStockThreshold ? "red" : "teal"} />
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <CardHeader title="Active alerts" icon={<Bell className="h-4 w-4" />} action={<Link href="/authority/alerts" className="text-[0.7rem] font-semibold text-teal hover:underline">Manage →</Link>} />
            <div className="divide-y divide-line">
              {districtAlerts.map((alert) => (
                <div key={alert.id} className="px-4 py-2.5">
                  <div className="flex items-center gap-2">
                    <AlertBadge severity={alert.severity} />
                    <span className="ml-auto text-[0.6rem] text-slateblue/45">{alert.district}</span>
                  </div>
                  <p className="mt-1 text-[0.76rem] font-semibold text-navy">{alert.title}</p>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <CardHeader title="Recent activity" subtitle="Audit trail" icon={<Radio className="h-4 w-4" />} action={<Link href="/authority/audit" className="text-[0.7rem] font-semibold text-teal hover:underline">All →</Link>} />
            <ol className="space-y-2.5 p-4">
              {activity.map((entry) => (
                <li key={entry.id} className="flex gap-2">
                  <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-emergency" />
                  <div>
                    <p className="text-[0.72rem] font-semibold text-navy">{entry.action.replaceAll("_", " ").toLowerCase()}</p>
                    <p className="text-[0.66rem] leading-snug text-slateblue/65">{entry.details}</p>
                    <p className="text-[0.58rem] text-slateblue/40">{entry.actorName} · {timeAgo(entry.createdAt)}</p>
                  </div>
                </li>
              ))}
            </ol>
          </Card>

          <Card className="p-4">
            <p className="flex items-center gap-1.5 text-[0.74rem] font-semibold text-navy">
              <Building2 className="h-3.5 w-3.5 text-teal" /> District readiness
            </p>
            <div className="mt-2 grid grid-cols-2 gap-2 text-[0.68rem]">
              <div className="rounded-lg bg-canvas px-2.5 py-2">
                <p className="label-xs">Shelter beds</p>
                <p className="mt-0.5 font-semibold text-navy">{stats.shelterCapacity.toLocaleString("en-IN")}</p>
              </div>
              <div className="rounded-lg bg-canvas px-2.5 py-2">
                <p className="label-xs">Occupied</p>
                <p className="mt-0.5 font-semibold text-navy">{stats.shelterOccupancy.toLocaleString("en-IN")}</p>
              </div>
              <div className="rounded-lg bg-canvas px-2.5 py-2">
                <p className="label-xs">Citizens</p>
                <p className="mt-0.5 font-semibold text-navy">{stats.registeredCitizens}</p>
              </div>
              <div className="rounded-lg bg-canvas px-2.5 py-2">
                <p className="label-xs">Resolved</p>
                <p className="mt-0.5 flex items-center gap-1 font-semibold text-teal"><CheckCircle2 className="h-3 w-3" /> {stats.resolved}</p>
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between gap-2">
              <SimulatedTag>Live database records</SimulatedTag>
              <Link href="/authority/analytics" className="inline-flex items-center gap-1 text-[0.68rem] font-semibold text-teal hover:underline">
                Analytics <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
