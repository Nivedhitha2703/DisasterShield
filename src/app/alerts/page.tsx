import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { BellRing, ShieldCheck } from "lucide-react";
import { db } from "@/db";
import { alerts } from "@/db/schema";
import { AlertBadge, Badge, Card, SimulatedTag } from "@/components/ui";
import { ensureSeeded } from "@/lib/seed";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function PublicAlertsPage() {
  await ensureSeeded();
  const rows = await db.select().from(alerts).orderBy(desc(alerts.createdAt));
  const active = rows.filter((row) => row.isActive);

  return (
    <div className="min-h-screen bg-canvas">
      <div className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-lg bg-navy text-emergency">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <span className="text-[0.82rem] font-semibold tracking-[0.03em] text-navy">DISASTERSHIELD</span>
          </Link>
          <Link href="/" className="text-[0.72rem] font-medium text-slateblue/70 hover:text-navy">
            ← Back to home
          </Link>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="label-xs text-critical">Public information</p>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight text-navy">Disaster alerts</h1>
            <p className="mt-2 max-w-2xl text-sm text-slateblue/75">
              Bulletins published by the Cuddalore District Emergency Operations Centre. Public visitors can read every alert without registering.
            </p>
          </div>
          <Badge tone="red">
            <BellRing className="h-3 w-3" /> {active.length} active
          </Badge>
        </div>

        <div className="mt-6 grid gap-4 lg:grid-cols-[1.5fr_1fr]">
          <div className="space-y-3">
            {active.length === 0 ? (
              <Card className="p-6 text-sm text-slateblue/70">No active alerts at the moment.</Card>
            ) : (
              active.map((alert) => (
                <Card key={alert.id} className="p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <AlertBadge severity={alert.severity} />
                    <span className="text-[0.62rem] font-semibold uppercase tracking-wider text-slateblue/50">{alert.category}</span>
                    <span className="text-[0.62rem] text-slateblue/50">{alert.district}</span>
                    <span className="ml-auto text-[0.62rem] text-slateblue/45">{formatDate(alert.createdAt)}</span>
                  </div>
                  <h2 className="mt-2 text-base font-semibold text-navy">{alert.title}</h2>
                  <p className="mt-1.5 text-[0.82rem] leading-relaxed text-slateblue/80">{alert.summary}</p>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
                    <p className="text-[0.65rem] text-slateblue/55">Issued by {alert.source}</p>
                    <SimulatedTag>Demonstration bulletin</SimulatedTag>
                  </div>
                </Card>
              ))
            )}
          </div>

          <div className="space-y-4">
            <Card className="p-5">
              <p className="text-sm font-semibold text-navy">Archived bulletins</p>
              <ul className="mt-2 space-y-2">
                {rows.filter((row) => !row.isActive).length === 0 ? (
                  <li className="text-[0.75rem] text-slateblue/60">No archived bulletins.</li>
                ) : (
                  rows
                    .filter((row) => !row.isActive)
                    .map((row) => (
                      <li key={row.id} className="rounded-lg border border-line bg-canvas/50 px-3 py-2">
                        <p className="text-[0.75rem] font-medium text-navy">{row.title}</p>
                        <p className="text-[0.62rem] text-slateblue/55">{formatDate(row.createdAt)} · withdrawn</p>
                      </li>
                    ))
                )}
              </ul>
            </Card>
            <Card className="p-5">
              <p className="text-sm font-semibold text-navy">Emergency numbers</p>
              <dl className="mt-2 space-y-1.5 text-[0.76rem]">
                {[
                  ["112", "Integrated police, fire and medical"],
                  ["1078", "District Disaster Management Control Room"],
                  ["1070", "State Emergency Operations Centre"],
                  ["108", "Ambulance"],
                  ["1077", "Fire and rescue"],
                ].map(([number, label]) => (
                  <div key={number} className="flex items-center justify-between gap-2 border-b border-line/60 pb-1.5 last:border-0">
                    <dt className="font-mono text-sm font-semibold text-critical">{number}</dt>
                    <dd className="text-right text-slateblue/70">{label}</dd>
                  </div>
                ))}
              </dl>
              <Link href="/login?role=citizen" className="btn btn-primary mt-3 w-full">
                Report an emergency
              </Link>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
