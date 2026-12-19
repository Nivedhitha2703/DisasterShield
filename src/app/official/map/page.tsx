import { eq } from "drizzle-orm";
import { MapPin } from "lucide-react";
import { db } from "@/db";
import { incidents, shelters, teams } from "@/db/schema";
import { DisasterMap, type MapMarker } from "@/components/map-view";
import { Card, PageHeader, SimulatedTag } from "@/components/ui";
import { requireUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function OfficialMapPage() {
  const user = await requireUser(["official"]);
  const [assigned, allTeams, allShelters] = await Promise.all([
    user.teamId ? db.select().from(incidents).where(eq(incidents.assignedTeamId, user.teamId)) : Promise.resolve([]),
    db.select().from(teams),
    db.select().from(shelters),
  ]);
  const myTeam = allTeams.find((team) => team.id === user.teamId);
  const markers: MapMarker[] = [
    ...assigned.map((incident) => ({
      id: `incident-${incident.id}`,
      kind: "incident" as const,
      lat: incident.latitude,
      lng: incident.longitude,
      label: `${incident.incidentId} · ${incident.category}`,
      sub: `${incident.locationName} · ${incident.status}`,
      tone: incident.status === "RESOLVED" ? "#16A394" : "#E5484D",
      href: `/official/incidents?incident=${incident.incidentId}`,
    })),
    ...allShelters.map((shelter) => ({
      id: `shelter-${shelter.id}`,
      kind: "shelter" as const,
      lat: shelter.latitude,
      lng: shelter.longitude,
      label: shelter.name,
      sub: `${shelter.district} · ${shelter.occupancy}/${shelter.capacity} occupied`,
    })),
    ...allTeams.map((team) => ({
      id: `team-${team.id}`,
      kind: "team" as const,
      lat: team.latitude,
      lng: team.longitude,
      label: team.name,
      sub: `${team.baseLocation} · ${team.status}`,
      tone: team.id === user.teamId ? "#16A394" : "#263B59",
    })),
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Operations map"
        title="Field situation map"
        description="Your team's assigned incidents, district shelters and rescue team bases. Toggle layers to focus the picture."
        actions={<SimulatedTag>Registered positions — not live GPS</SimulatedTag>}
      />
      <Card className="p-4">
        <DisasterMap markers={markers} zoom={10} height={480} center={myTeam ? [myTeam.latitude, myTeam.longitude] : undefined} />
      </Card>
      <div className="grid gap-3 md:grid-cols-3">
        {[
          { label: "Assigned incidents", value: assigned.length, note: "Only your team's records are shown" },
          { label: "Shelters", value: allShelters.length, note: "Open camps with occupancy records" },
          { label: "Rescue teams", value: allTeams.length, note: "Registered team bases in the district" },
        ].map((item) => (
          <Card key={item.label} className="p-4">
            <p className="label-xs">{item.label}</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-navy">{item.value}</p>
            <p className="mt-0.5 text-[0.68rem] text-slateblue/60">{item.note}</p>
          </Card>
        ))}
      </div>
      <Card className="p-4">
        <p className="flex items-center gap-1.5 text-sm font-semibold text-navy">
          <MapPin className="h-4 w-4 text-critical" /> Navigation guidance
        </p>
        <p className="mt-1 text-[0.74rem] leading-relaxed text-slateblue/70">
          Positions are the coordinates submitted with each incident report or registered as a team base. DISASTERSHIELD does not fabricate live GPS tracks. Confirm the exact approach with the incident reporter before moving.
        </p>
      </Card>
    </div>
  );
}
