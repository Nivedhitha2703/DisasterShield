import { desc } from "drizzle-orm";
import { ScrollText, Search, ShieldCheck } from "lucide-react";
import { db } from "@/db";
import { auditLogs } from "@/db/schema";
import { Badge, Card, EmptyState, Flash, PageHeader, SimulatedTag } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AuthorityAuditPage({ searchParams }: { searchParams: Promise<{ q?: string; role?: string; msg?: string }> }) {
  await requireUser(["authority"]);
  const params = await searchParams;
  const rows = await db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(300);
  const term = (params.q ?? "").toLowerCase();
  const filtered = rows.filter((row) => {
    const matchesTerm = !term || `${row.actorName} ${row.action} ${row.details} ${row.entityId ?? ""}`.toLowerCase().includes(term);
    const matchesRole = !params.role || row.actorRole === params.role;
    return matchesTerm && matchesRole;
  });
  const actions = Array.from(new Set(rows.map((row) => row.action))).sort();

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Audit logs"
        title="Accountability trail"
        description="Every privileged action is recorded with the actor, role, timestamp and affected record. Entries are append-only."
        actions={<Badge tone="navy">{rows.length} recent entries</Badge>}
      />
      <Flash message={params.msg} />

      <Card>
        <div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-3">
          <form action="/authority/audit" className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slateblue/40" />
              <input name="q" defaultValue={params.q} placeholder="Search actor, action or details" className="field !w-72 !py-1.5 !pl-8 !text-xs" aria-label="Search audit logs" />
            </div>
            <select name="role" defaultValue={params.role ?? ""} className="field !w-40 !py-1.5 !text-xs" aria-label="Filter by role">
              <option value="">All roles</option>
              <option value="authority">Authority</option>
              <option value="official">Official</option>
              <option value="citizen">Citizen</option>
            </select>
            <button type="submit" className="btn btn-primary !py-1.5 !text-xs">
              Apply
            </button>
          </form>
          <div className="ml-auto flex items-center gap-2">
            <SimulatedTag>Append-only records</SimulatedTag>
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5 border-b border-line px-4 py-2">
          {actions.slice(0, 12).map((action) => (
            <span key={action} className="rounded-full bg-canvas px-2 py-0.5 font-mono text-[0.6rem] text-slateblue/70">
              {action}
            </span>
          ))}
        </div>
        {filtered.length === 0 ? (
          <EmptyState title="No matching audit entries" description="Try clearing the search or role filter." icon={<ScrollText className="h-5 w-5" />} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse text-left text-sm">
              <thead>
                <tr>
                  {["Timestamp", "Actor", "Role", "Action", "Entity", "Details"].map((heading) => (
                    <th key={heading} className="whitespace-nowrap border-b border-line bg-canvas/70 px-3 py-2 text-[0.62rem] font-semibold uppercase tracking-wider text-slateblue/70">
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((row) => (
                  <tr key={row.id} className="hover:bg-canvas/60">
                    <td className="whitespace-nowrap border-b border-line/70 px-3 py-2 text-[0.66rem] text-slateblue/60">{formatDate(row.createdAt)}</td>
                    <td className="border-b border-line/70 px-3 py-2 text-[0.72rem] font-medium text-navy">{row.actorName}</td>
                    <td className="border-b border-line/70 px-3 py-2">
                      <Badge tone={row.actorRole === "authority" ? "red" : row.actorRole === "official" ? "orange" : "slate"}>{row.actorRole}</Badge>
                    </td>
                    <td className="border-b border-line/70 px-3 py-2 font-mono text-[0.66rem] text-slateblue/80">{row.action}</td>
                    <td className="border-b border-line/70 px-3 py-2 text-[0.66rem] text-slateblue/60">
                      {row.entityType}
                      {row.entityId ? ` · ${row.entityId}` : ""}
                    </td>
                    <td className="max-w-[360px] border-b border-line/70 px-3 py-2 text-[0.7rem] leading-snug text-slateblue/70">{row.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card className="p-4">
        <p className="flex items-center gap-1.5 text-sm font-semibold text-navy">
          <ShieldCheck className="h-4 w-4 text-teal" /> Why the audit trail matters
        </p>
        <p className="mt-1 text-[0.74rem] leading-relaxed text-slateblue/70">
          Incident verification, team assignment, priority overrides, resource allocation, shelter updates, alert publishing, user approvals and password resets all write immutable entries. This supports post-incident review and prevents disputed decisions during a live operation.
        </p>
      </Card>
    </div>
  );
}
