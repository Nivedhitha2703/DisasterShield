import { desc } from "drizzle-orm";
import { BellRing, Megaphone, Radio } from "lucide-react";
import { db } from "@/db";
import { alerts } from "@/db/schema";
import { toggleAlert } from "@/app/actions/authority";
import { AlertForm } from "@/components/authority-forms";
import { AlertBadge, Badge, Card, CardHeader, Flash, PageHeader, SimulatedTag } from "@/components/ui";
import { SubmitButton } from "@/components/form";
import { requireUser } from "@/lib/auth";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AuthorityAlertsPage({ searchParams }: { searchParams: Promise<{ msg?: string; error?: string }> }) {
  await requireUser(["authority"]);
  const params = await searchParams;
  const rows = await db.select().from(alerts).orderBy(desc(alerts.createdAt));
  const active = rows.filter((row) => row.isActive);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Alert management"
        title="Public bulletins"
        description="Publish, withdraw and review district bulletins. Publishing notifies every citizen and official account."
        actions={
          <div className="flex gap-2">
            <Badge tone="teal">{active.length} active</Badge>
            <Badge tone="slate">{rows.length - active.length} withdrawn</Badge>
          </div>
        }
      />
      <Flash message={params.msg} error={params.error} />

      <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
        <Card>
          <CardHeader title="Bulletin register" subtitle="Published and archived alerts" icon={<Megaphone className="h-4 w-4" />} />
          <div className="divide-y divide-line">
            {rows.map((alert) => (
              <div key={alert.id} className={`px-4 py-3 ${alert.isActive ? "" : "opacity-60"}`}>
                <div className="flex flex-wrap items-center gap-2">
                  <AlertBadge severity={alert.severity} />
                  <span className="text-[0.62rem] font-semibold uppercase tracking-wider text-slateblue/45">{alert.category}</span>
                  <span className="text-[0.62rem] text-slateblue/45">{alert.district}</span>
                  <span className="ml-auto text-[0.62rem] text-slateblue/45">{formatDate(alert.createdAt)}</span>
                </div>
                <p className="mt-1.5 text-[0.84rem] font-semibold text-navy">{alert.title}</p>
                <p className="mt-0.5 text-[0.74rem] leading-relaxed text-slateblue/70">{alert.summary}</p>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[0.62rem] text-slateblue/45">Issued by {alert.source}</p>
                  <form action={toggleAlert}>
                    <input type="hidden" name="alertId" value={alert.id} />
                    <SubmitButton pendingLabel="…" className="btn btn-ghost !py-1 !text-[0.66rem]">
                      {alert.isActive ? "Withdraw alert" : "Re-activate alert"}
                    </SubmitButton>
                  </form>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader title="Publish an alert" subtitle="Broadcasts to citizens and officials" icon={<BellRing className="h-4 w-4" />} />
            <div className="p-4">
              <AlertForm />
            </div>
          </Card>
          <Card className="p-4">
            <p className="flex items-center gap-1.5 text-sm font-semibold text-navy">
              <Radio className="h-4 w-4 text-teal" /> Publishing standards
            </p>
            <ul className="mt-2 space-y-1.5 text-[0.72rem] leading-relaxed text-slateblue/70">
              <li>• Alerts are advisory bulletins issued by the district control room.</li>
              <li>• Publishing creates notifications for all citizen and official accounts.</li>
              <li>• Withdrawing an alert keeps it in the public archive for transparency.</li>
              <li>• Risk screening outputs must never be published as official warnings.</li>
            </ul>
            <div className="mt-2">
              <SimulatedTag>Demonstration alert feed</SimulatedTag>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
