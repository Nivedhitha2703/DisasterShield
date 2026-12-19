import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { Siren } from "lucide-react";
import { db } from "@/db";
import { incidents } from "@/db/schema";
import { Badge, Card, EmptyState, PageHeader, PriorityBadge, StatCard, StatusBadge, Table, Td, Th } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { citizenStats } from "@/lib/data";
import { STATUS_LABEL, formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function CitizenReportsPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string }> }) {
  const user = await requireUser(["citizen"]);
  const params = await searchParams;
  const [stats, all] = await Promise.all([
    citizenStats(user.id),
    db.select().from(incidents).where(eq(incidents.reporterId, user.id)).orderBy(desc(incidents.createdAt)),
  ]);
  const term = (params.q ?? "").toLowerCase();
  const rows = all.filter((incident) => {
    const matchesTerm = !term || `${incident.incidentId} ${incident.category} ${incident.locationName} ${incident.description}`.toLowerCase().includes(term);
    const matchesStatus = !params.status || incident.status === params.status;
    return matchesTerm && matchesStatus;
  });

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="My reports"
        title="Incident reports"
        description="Every emergency you have submitted, with the current status and the authority decision."
        actions={
          <Link href="/citizen/report" className="btn btn-emergency">
            <Siren className="h-3.5 w-3.5" /> New report
          </Link>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total reports" value={stats.total} tone="navy" />
        <StatCard label="Pending" value={stats.pending} tone="orange" hint="Submitted or under verification" />
        <StatCard label="Active assistance" value={stats.active} tone="teal" hint="Verified, assigned or in progress" />
        <StatCard label="Resolved" value={stats.resolved} tone="slate" />
      </div>

      <Card>
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-line px-4 py-3">
          <form className="flex flex-wrap items-center gap-2" action="/citizen/reports">
            <input name="q" defaultValue={params.q} placeholder="Search by incident ID, category or location" className="field !w-64 !py-1.5 !text-xs" aria-label="Search reports" />
            <select name="status" defaultValue={params.status ?? ""} className="field !w-44 !py-1.5 !text-xs" aria-label="Filter by status">
              <option value="">All statuses</option>
              {Object.entries(STATUS_LABEL).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
            <button type="submit" className="btn btn-primary !py-1.5 !text-xs">
              Apply
            </button>
          </form>
          <Badge tone="navy">{rows.length} shown</Badge>
        </div>
        {rows.length === 0 ? (
          <EmptyState
            title="No matching reports"
            description={all.length === 0 ? "You have not submitted any emergency reports yet." : "Try clearing the search or status filter."}
            icon={<Siren className="h-5 w-5" />}
            action={all.length === 0 ? { href: "/citizen/report", label: "Report an emergency" } : undefined}
          />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Incident</Th>
                <Th>Category</Th>
                <Th>Location</Th>
                <Th>Status</Th>
                <Th>Suggested priority</Th>
                <Th>Submitted</Th>
                <Th>Action</Th>
              </tr>
            </thead>
            <tbody>
              {rows.map((incident) => (
                <tr key={incident.id} className="hover:bg-canvas/60">
                  <Td className="font-semibold text-navy">{incident.incidentId}</Td>
                  <Td>{incident.category}</Td>
                  <Td className="max-w-[220px] truncate">{incident.locationName}</Td>
                  <Td>
                    <StatusBadge status={incident.status} />
                  </Td>
                  <Td>
                    <PriorityBadge priority={(incident.suggestedPriority ?? incident.severity) as "LOW" | "MEDIUM" | "HIGH" | "CRITICAL"} />
                  </Td>
                  <Td className="whitespace-nowrap text-[0.7rem]">{formatDate(incident.createdAt)}</Td>
                  <Td>
                    <Link href={`/citizen/track?incident=${incident.incidentId}`} className="text-[0.7rem] font-semibold text-teal hover:underline">
                      Track →
                    </Link>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
    </div>
  );
}
