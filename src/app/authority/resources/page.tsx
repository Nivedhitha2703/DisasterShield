import { desc } from "drizzle-orm";
import { AlertTriangle, Box, CheckCircle2, PackageCheck, XCircle } from "lucide-react";
import { db } from "@/db";
import { allocations, resourceRequests, resources } from "@/db/schema";
import { adjustResourceStock, decideResourceRequest } from "@/app/actions/authority";
import { AddResourceForm } from "@/components/authority-forms";
import { Badge, Card, CardHeader, Flash, PageHeader, Progress, SimulatedTag } from "@/components/ui";
import { SubmitButton } from "@/components/form";
import { requireUser } from "@/lib/auth";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AuthorityResourcesPage({ searchParams }: { searchParams: Promise<{ msg?: string; error?: string }> }) {
  await requireUser(["authority"]);
  const params = await searchParams;
  const [inventory, requests, allocationRows] = await Promise.all([
    db.select().from(resources).orderBy(resources.name),
    db.select().from(resourceRequests).orderBy(desc(resourceRequests.createdAt)),
    db.select().from(allocations).orderBy(desc(allocations.createdAt)).limit(8),
  ]);
  const pending = requests.filter((request) => request.status === "PENDING");
  const lowStock = inventory.filter((resource) => resource.quantity - resource.allocated <= resource.lowStockThreshold);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Resource management"
        title="District inventory & allocations"
        description="Approve field requests against real stock. The platform deducts stock and refuses allocations beyond available inventory."
        actions={
          <div className="flex gap-2">
            <Badge tone={pending.length ? "orange" : "teal"}>{pending.length} pending</Badge>
            <Badge tone={lowStock.length ? "red" : "slate"}>{lowStock.length} low stock</Badge>
          </div>
        }
      />
      <Flash message={params.msg} error={params.error} />

      <div className="grid gap-4 xl:grid-cols-[1.45fr_1fr]">
        <div className="space-y-4">
          <Card>
            <CardHeader title="Pending requests" subtitle="Approval issues stock and notifies the requesting team" icon={<PackageCheck className="h-4 w-4" />} />
            {pending.length === 0 ? (
              <p className="px-4 py-6 text-[0.78rem] text-slateblue/60">No requests awaiting a decision.</p>
            ) : (
              <div className="divide-y divide-line">
                {pending.map((request) => (
                  <div key={request.id} className="px-4 py-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone="amber">Pending</Badge>
                      <span className="text-[0.68rem] font-semibold text-navy">{request.requestedByName}</span>
                      <span className="text-[0.64rem] text-slateblue/50">Incident #{request.incidentId} · {formatDate(request.createdAt)}</span>
                    </div>
                    <ul className="mt-1.5 space-y-1">
                      {request.items.map((item) => {
                        const resource = inventory.find((row) => row.id === item.resourceId);
                        const available = resource ? resource.quantity - resource.allocated : 0;
                        return (
                          <li key={item.resourceId} className="flex items-center justify-between gap-2 text-[0.72rem]">
                            <span className="text-slateblue/80">{item.name} — requested {item.quantity} {item.unit}</span>
                            <span className={available >= item.quantity ? "font-semibold text-teal" : "font-semibold text-critical"}>{available} available</span>
                          </li>
                        );
                      })}
                    </ul>
                    <p className="mt-1 text-[0.7rem] leading-relaxed text-slateblue/65">{request.note}</p>
                    <div className="mt-2 flex flex-wrap items-end gap-2">
                      <form action={decideResourceRequest} className="flex flex-1 flex-wrap items-end gap-2">
                        <input type="hidden" name="requestId" value={request.id} />
                        <input type="hidden" name="decision" value="APPROVE" />
                        <input name="note" placeholder="Decision note (optional)" className="field !flex-1 !py-1 !text-[0.68rem]" />
                        <SubmitButton pendingLabel="Approving…" className="btn btn-teal !py-1 !text-[0.68rem]">
                          <CheckCircle2 className="h-3 w-3" /> Approve allocation
                        </SubmitButton>
                      </form>
                      <form action={decideResourceRequest}>
                        <input type="hidden" name="requestId" value={request.id} />
                        <input type="hidden" name="decision" value="REJECT" />
                        <SubmitButton pendingLabel="Rejecting…" className="btn btn-danger !py-1 !text-[0.68rem]">
                          <XCircle className="h-3 w-3" /> Reject
                        </SubmitButton>
                      </form>
                    </div>
                    <p className="mt-1 text-[0.62rem] text-slateblue/45">
                      Partial approval is automatic when stock is limited — only available quantities are issued.
                    </p>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card>
            <CardHeader title="Inventory" subtitle="Stock levels and allocations" icon={<Box className="h-4 w-4" />} />
            <div className="divide-y divide-line">
              {inventory.map((resource) => {
                const available = resource.quantity - resource.allocated;
                const low = available <= resource.lowStockThreshold;
                return (
                  <div key={resource.id} className="px-4 py-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-[0.78rem] font-semibold text-navy">
                          {resource.name} <span className="text-[0.62rem] font-normal text-slateblue/45">· {resource.category}</span>
                        </p>
                        <p className="text-[0.64rem] text-slateblue/50">{resource.location}</p>
                      </div>
                      <div className="flex items-center gap-2 text-[0.7rem]">
                        <span className="text-slateblue/60">{resource.allocated} allocated</span>
                        <span className={low ? "font-semibold text-critical" : "font-semibold text-teal"}>{available} {resource.unit} free</span>
                        {low ? <Badge tone="red">Low</Badge> : null}
                      </div>
                    </div>
                    <div className="mt-1.5">
                      <Progress value={resource.allocated} max={Math.max(1, resource.quantity)} tone={low ? "red" : "teal"} />
                    </div>
                    <form action={adjustResourceStock} className="mt-1.5 flex items-center gap-1.5">
                      <input type="hidden" name="resourceId" value={resource.id} />
                      <input name="delta" type="number" placeholder="+/- qty" className="field !w-24 !py-1 !text-[0.68rem]" aria-label={`Stock adjustment for ${resource.name}`} />
                      <SubmitButton pendingLabel="…" className="btn btn-ghost !py-1 !text-[0.66rem]">
                        Adjust stock
                      </SubmitButton>
                      <span className="text-[0.62rem] text-slateblue/45">Total {resource.quantity} {resource.unit}</span>
                    </form>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader title="Add inventory" subtitle="New stock line for the district" icon={<Box className="h-4 w-4" />} />
            <div className="p-4">
              <AddResourceForm />
            </div>
          </Card>

          <Card>
            <CardHeader title="Request history" subtitle="Decided allocations" />
            <div className="max-h-72 divide-y divide-line overflow-y-auto">
              {requests.filter((request) => request.status !== "PENDING").length === 0 ? (
                <p className="px-4 py-5 text-[0.74rem] text-slateblue/60">No decisions recorded yet.</p>
              ) : (
                requests
                  .filter((request) => request.status !== "PENDING")
                  .map((request) => (
                    <div key={request.id} className="px-4 py-2">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[0.7rem] font-semibold text-navy">{request.items.map((item) => `${item.quantity} ${item.unit} ${item.name}`).join(" · ")}</p>
                        <Badge tone={request.status === "APPROVED" ? "teal" : request.status === "REJECTED" ? "red" : "orange"}>{request.status.replace("_", " ")}</Badge>
                      </div>
                      <p className="text-[0.64rem] text-slateblue/55">{request.requestedByName} · {request.decisionNote}</p>
                    </div>
                  ))
              )}
            </div>
          </Card>

          <Card>
            <CardHeader title="Recent allocations" subtitle="Stock issued to operations" />
            <div className="divide-y divide-line">
              {allocationRows.length === 0 ? (
                <p className="px-4 py-5 text-[0.74rem] text-slateblue/60">No allocations yet.</p>
              ) : (
                allocationRows.map((allocation) => {
                  const resource = inventory.find((row) => row.id === allocation.resourceId);
                  return (
                    <div key={allocation.id} className="flex items-center justify-between gap-2 px-4 py-2 text-[0.7rem]">
                      <span className="text-slateblue/80">{allocation.quantity} {resource?.unit ?? ""} {resource?.name ?? "resource"}</span>
                      <span className="text-slateblue/45">incident #{allocation.incidentId}</span>
                    </div>
                  );
                })
              )}
            </div>
          </Card>

          {lowStock.length ? (
            <Card className="border-critical/25 p-4">
              <p className="flex items-center gap-1.5 text-sm font-semibold text-critical">
                <AlertTriangle className="h-4 w-4" /> Low stock warning
              </p>
              <ul className="mt-1.5 space-y-1 text-[0.72rem] text-slateblue/70">
                {lowStock.map((resource) => (
                  <li key={resource.id}>• {resource.name}: {resource.quantity - resource.allocated} {resource.unit} free</li>
                ))}
              </ul>
              <p className="mt-1.5 text-[0.66rem] text-slateblue/55">Raise replenishment before approving large allocations.</p>
            </Card>
          ) : null}

          <div className="card p-4">
            <p className="text-[0.74rem] font-semibold text-navy">Allocation safeguards</p>
            <ul className="mt-1.5 space-y-1 text-[0.7rem] leading-relaxed text-slateblue/65">
              <li>• Stock cannot go below already-allocated quantities.</li>
              <li>• Requests above available stock are partially fulfilled automatically.</li>
              <li>• Every approval writes an allocation record and an audit entry.</li>
            </ul>
            <div className="mt-2">
              <SimulatedTag>Demonstration inventory</SimulatedTag>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
