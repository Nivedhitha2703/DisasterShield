import { desc } from "drizzle-orm";
import { Radar, Info, MapPin } from "lucide-react";
import { db } from "@/db";
import { riskAssessments } from "@/db/schema";
import { RiskAssessmentForm } from "@/components/authority-forms";
import { DisasterMap, type MapMarker } from "@/components/map-view";
import { Badge, Card, CardHeader, Flash, PageHeader, PriorityBadge, SimulatedTag } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AuthorityRiskPage({ searchParams }: { searchParams: Promise<{ msg?: string; error?: string }> }) {
  await requireUser(["authority"]);
  const params = await searchParams;
  const rows = await db.select().from(riskAssessments).orderBy(desc(riskAssessments.createdAt));
  const markers: MapMarker[] = rows.map((risk) => ({
    id: `risk-${risk.id}`,
    kind: "risk",
    lat: risk.latitude,
    lng: risk.longitude,
    label: `${risk.hazard} screening · ${risk.riskLevel}`,
    sub: `${risk.location} · score ${risk.score}/100`,
  }));

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Risk assessment"
        title="Transparent hazard screening"
        description="Rule-based flood, landslide and cyclone screening with documented inputs, contributing factors, data sources and limitations."
        actions={<SimulatedTag>Screening model — not an official warning</SimulatedTag>}
      />
      <Flash message={params.msg} error={params.error} />

      <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
        <div className="space-y-4">
          <Card>
            <CardHeader title="Screening map" subtitle="Recorded assessment locations" icon={<MapPin className="h-4 w-4" />} />
            <div className="p-4">
              <DisasterMap markers={markers} zoom={8} height={320} initialKinds={["risk", "incident"]} />
            </div>
          </Card>

          <div className="grid gap-3 md:grid-cols-2">
            {rows.map((risk) => (
              <Card key={risk.id} className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[0.84rem] font-semibold text-navy">{risk.hazard} screening</p>
                    <p className="text-[0.64rem] text-slateblue/55">{risk.district} · {risk.location}</p>
                  </div>
                  <PriorityBadge priority={risk.riskLevel} label={`${risk.riskLevel} · ${risk.score}`} />
                </div>
                <div className="mt-2 space-y-1">
                  {risk.factors.map((factor) => (
                    <div key={factor.factor} className="rounded-lg bg-canvas/60 px-2 py-1.5">
                      <div className="flex items-center justify-between text-[0.66rem]">
                        <span className="font-medium text-navy">{factor.factor}</span>
                        <span className="text-slateblue/45">weight {factor.weight}</span>
                      </div>
                      <p className="text-[0.62rem] leading-snug text-slateblue/60">{factor.detail}</p>
                    </div>
                  ))}
                </div>
                <p className="mt-2 text-[0.62rem] text-slateblue/45">{formatDate(risk.createdAt)} · {risk.model}</p>
                <p className="mt-1 text-[0.6rem] leading-relaxed text-slateblue/45">Source: {risk.dataSource}. Limitation: {risk.limitations}</p>
              </Card>
            ))}
            {rows.length === 0 ? (
              <Card className="p-5 text-sm text-slateblue/60">No screening assessments recorded yet. Run the model to create one.</Card>
            ) : null}
          </div>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader title="Run a screening assessment" subtitle="Documented rule-based model" icon={<Radar className="h-4 w-4" />} />
            <div className="p-4">
              <RiskAssessmentForm />
            </div>
          </Card>

          <Card className="p-4">
            <p className="flex items-center gap-1.5 text-sm font-semibold text-navy">
              <Info className="h-4 w-4 text-teal" /> How the model works
            </p>
            <ul className="mt-2 space-y-1.5 text-[0.72rem] leading-relaxed text-slateblue/70">
              <li>• Weighted thresholds per hazard (rainfall, river level, elevation, exposure for floods).</li>
              <li>• Slope, saturation and vegetation loss for landslides.</li>
              <li>• Wind speed, coastal distance, surge height and shelter readiness for cyclones.</li>
              <li>• Each factor contributes a documented weight; the total maps to LOW / MEDIUM / HIGH / CRITICAL.</li>
              <li>• Every assessment stores its inputs, timestamp, data source and limitations.</li>
            </ul>
            <p className="mt-2 rounded-lg border border-dashed border-slateblue/25 px-2.5 py-2 text-[0.66rem] leading-relaxed text-slateblue/60">
              These are screening aids built from operator-entered observations. They are not India Meteorological Department warnings and must never be represented as official alerts.
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
