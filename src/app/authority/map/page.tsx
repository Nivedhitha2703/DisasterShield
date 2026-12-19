import { db } from "@/db";
import { incidents, riskAssessments, shelters, teams } from "@/db/schema";
import { DisasterMap, type MapMarker } from "@/components/map-view";
import { Card, PageHeader, SimulatedTag } from "@/components/ui";
import { requireUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AuthorityMapPage() {
  await requireUser(["authority"]);
  const [allIncidents, allTeams, allShelters, risks] = await Promise.all([
    db.select().from(incidents),
    db.select().from(teams),
    db.select().from(shelters),
    db.select().from(riskAssessments),
  ]);
  const markers: MapMarker[] = [
    ...allIncidents.map((incident) => ({
      id: `incident-${incident.id}`,
      kind: "incident" as const,
      lat: incident.latitude,
      lng: incident.longitude,
      label: `${incident.incidentId} · ${incident.category}`,
      sub: `${incident.locationName} · ${incident.status} · ${incident.suggestedPriority ?? incident.severity}`,
      tone: incident.status === "RESOLVED" ? "#16A394" : incident.status === "REJECTED" ? "#8b96a8" : incident.severity === "CRITICAL" ? "#E5484D" : "#FF8A34",
      href: `/authority/incidents?incident=${incident.incidentId}`,
    })),
    ...allShelters.map((shelter) => ({
      id: `shelter-${shelter.id}`,
      kind: "shelter" as const,
      lat: shelter.latitude,
      lng: shelter.longitude,
      label: shelter.name,
      sub: `${shelter.district} · ${shelter.occupancy}/${shelter.capacity} · ${shelter.status}`,
    })),
    ...allTeams.map((team) => ({
      id: `team-${team.id}`,
      kind: "team" as const,
      lat: team.latitude,
      lng: team.longitude,
      label: team.name,
      sub: `${team.baseLocation} · ${team.status}`,
      tone: team.status === "DEPLOYED" ? "#E5484D" : "#263B59",
    })),
    ...risks.map((risk) => ({
      id: `risk-${risk.id}`,
      kind: "risk" as const,
      lat: risk.latitude,
      lng: risk.longitude,
      label: `${risk.hazard} screening · ${risk.riskLevel}`,
      sub: `${risk.location} · score ${risk.score}/100`,
      href: "/authority/risk",
    })),
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Disaster monitoring map"
        title="District operations picture"
        description="Verified incidents, authorised rescue-team bases, shelters and risk assessment locations in one interactive view."
        actions={<SimulatedTag>Registered positions — no live GPS fabrication</SimulatedTag>}
      />
      <Card className="p-4">
        <DisasterMap markers={markers} zoom={10} height={560} />
      </Card>
      <div className="grid gap-3 md:grid-cols-4">
        {[
          { label: "Incidents mapped", value: allIncidents.length },
          { label: "Shelters mapped", value: allShelters.length },
          { label: "Teams mapped", value: allTeams.length },
          { label: "Risk zones mapped", value: risks.length },
        ].map((item) => (
          <Card key={item.label} className="p-4">
            <p className="label-xs">{item.label}</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-navy">{item.value}</p>
          </Card>
        ))}
      </div>
      <Card className="p-4">
        <p className="text-sm font-semibold text-navy">Layer guidance</p>
        <ul className="mt-1.5 space-y-1 text-[0.74rem] leading-relaxed text-slateblue/70">
          <li>• Incident markers reflect the coordinates submitted with each report; colours indicate severity and resolution state.</li>
          <li>• Team markers are registered bases, not live vehicle positions.</li>
          <li>• Risk markers are rule-based screening outputs and must not be read as official warnings.</li>
          <li>• Base map tiles are provided by OpenStreetMap contributors.</li>
        </ul>
      </Card>
    </div>
  );
}
