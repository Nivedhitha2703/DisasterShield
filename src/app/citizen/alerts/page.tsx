import { desc, eq } from "drizzle-orm";
import { BellRing, ShieldAlert } from "lucide-react";
import { db } from "@/db";
import { alerts } from "@/db/schema";
import { AlertBadge, Card, PageHeader, SimulatedTag } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function CitizenAlertsPage() {
  await requireUser(["citizen"]);
  const rows = await db.select().from(alerts).orderBy(desc(alerts.createdAt));
  const active = rows.filter((row) => row.isActive);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Disaster alerts"
        title="District bulletins"
        description="Official bulletins published by the district emergency operations centre. Alerts are broadcast to every citizen account."
        actions={<SimulatedTag>Demonstration bulletins</SimulatedTag>}
      />
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {rows.map((alert) => (
          <Card key={alert.id} className={`p-4 ${alert.isActive ? "" : "opacity-60"}`}>
            <div className="flex flex-wrap items-center gap-2">
              <AlertBadge severity={alert.severity} />
              <span className="text-[0.62rem] font-semibold uppercase tracking-wider text-slateblue/45">{alert.category}</span>
              {alert.isActive ? null : <span className="ml-auto text-[0.6rem] font-semibold uppercase tracking-wider text-slateblue/40">Withdrawn</span>}
            </div>
            <h2 className="mt-2 text-[0.88rem] font-semibold text-navy">{alert.title}</h2>
            <p className="mt-1 text-[0.74rem] leading-relaxed text-slateblue/75">{alert.summary}</p>
            <div className="mt-3 flex items-center justify-between border-t border-line pt-2 text-[0.62rem] text-slateblue/50">
              <span>{alert.district}</span>
              <span>{formatDate(alert.createdAt)}</span>
            </div>
          </Card>
        ))}
      </div>
      <Card className="p-4">
        <p className="flex items-center gap-1.5 text-sm font-semibold text-navy">
          <ShieldAlert className="h-4 w-4 text-critical" /> If an emergency is happening now
        </p>
        <p className="mt-1.5 text-[0.76rem] leading-relaxed text-slateblue/70">
          Call <strong>112</strong> for immediate assistance, then report through the citizen portal so responders have a traceable record. Do not wait for an alert to act.
        </p>
        <p className="mt-2 flex items-center gap-1 text-[0.66rem] text-slateblue/50">
          <BellRing className="h-3 w-3" /> {active.length} active bulletins currently published
        </p>
      </Card>
    </div>
  );
}
