import { desc, eq } from "drizzle-orm";
import { Box, ClipboardList, Info } from "lucide-react";
import { db } from "@/db";
import { incidents, resourceRequests, resources } from "@/db/schema";
import { ResourceRequestForm } from "@/components/resource-request-form";
import { Badge, Card, CardHeader, Flash, PageHeader, SimulatedTag } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function OfficialResourcesPage({ searchParams }: { searchParams: Promise<{ msg?: string; error?: string }> }) {
  const user = await requireUser(["official"]);
  const params = await searchParams;
  const [inventory, requests, assigned] = await Promise.all([
    db.select().from(resources).orderBy(resources.name),
    db.select().from(resourceRequests).where(eq(resourceRequests.requestedById, user.id)).orderBy(desc(resourceRequests.createdAt)),
    user.teamId ? db.select().from(incidents).where(eq(incidents.assignedTeamId, user.teamId)) : Promise.resolve([]),
  ]);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Resource requests"
        title="Field resource requests"
        description="Request supplies against live district inventory. The server blocks requests above available stock; a district authority approves or rejects each request."
        actions={<SimulatedTag>Stock-aware allocation</SimulatedTag>}
      />
      <Flash message={params.msg} error={params.error} />

      <div className="grid gap-4 xl:grid-cols-[1.3fr_1fr]">
        <Card>
          <CardHeader title="My request history" subtitle="Approval decisions appear here and in notifications" icon={<ClipboardList className="h-4 w-4" />} />
          <div className="divide-y divide-line">
            {requests.length === 0 ? (
              <p className="px-4 py-6 text-[0.78rem] text-slateblue/60">No requests submitted yet.</p>
            ) : (
              requests.map((request) => (
                <div key={request.id} className="px-4 py-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={request.status === "APPROVED" ? "teal" : request.status === "REJECTED" ? "red" : request.status === "PARTIALLY_APPROVED" ? "orange" : "slate"}>
                      {request.status.replace("_", " ")}
                    </Badge>
                    <span className="text-[0.62rem] text-slateblue/45">{formatDate(request.createdAt)}</span>
                    <span className="ml-auto font-mono text-[0.6rem] text-slateblue/40">incident #{request.incidentId}</span>
                  </div>
                  <p className="mt-1.5 text-[0.78rem] font-semibold text-navy">
                    {request.items.map((item) => `${item.quantity} ${item.unit} ${item.name}`).join(" · ")}
                  </p>
                  <p className="mt-0.5 text-[0.7rem] leading-relaxed text-slateblue/65">{request.note}</p>
                  {request.decisionNote ? (
                    <p className="mt-1 rounded-lg bg-canvas px-2 py-1 text-[0.68rem] text-slateblue/70">
                      <strong className="text-navy">Authority decision:</strong> {request.decisionNote}
                    </p>
                  ) : null}
                </div>
              ))
            )}
          </div>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader title="New request" subtitle="Only your team's incidents can be selected" icon={<Box className="h-4 w-4" />} />
            <div className="p-4">
              {assigned.length === 0 ? (
                <p className="text-[0.76rem] text-slateblue/65">Your team has no assigned incidents, so resource requests cannot be raised yet.</p>
              ) : (
                <ResourceRequestForm
                  resources={inventory.map((resource) => ({ id: resource.id, name: resource.name, unit: resource.unit, quantity: resource.quantity, allocated: resource.allocated }))}
                  incidents={assigned.map((incident) => ({ id: incident.id, incidentId: incident.incidentId, locationName: incident.locationName }))}
                />
              )}
            </div>
          </Card>

          <Card className="p-4">
            <p className="flex items-center gap-1.5 text-sm font-semibold text-navy">
              <Info className="h-4 w-4 text-teal" /> District inventory snapshot
            </p>
            <div className="mt-2 max-h-64 space-y-1.5 overflow-y-auto pr-1">
              {inventory.map((resource) => {
                const available = resource.quantity - resource.allocated;
                return (
                  <div key={resource.id} className="flex items-center justify-between gap-2 rounded-lg border border-line px-2.5 py-1.5 text-[0.7rem]">
                    <span className="text-slateblue/80">{resource.name}</span>
                    <span className={available <= resource.lowStockThreshold ? "font-semibold text-critical" : "font-semibold text-navy"}>
                      {available} {resource.unit}
                    </span>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
