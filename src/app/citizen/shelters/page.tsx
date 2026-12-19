import { MapPin, Phone, Tent } from "lucide-react";
import { db } from "@/db";
import { shelters } from "@/db/schema";
import { Badge, Card, EmptyState, PageHeader, Progress, SimulatedTag } from "@/components/ui";
import { DisasterMap, type MapMarker } from "@/components/map-view";
import { requireUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function CitizenSheltersPage() {
  const user = await requireUser(["citizen"]);
  const rows = await db.select().from(shelters).orderBy(shelters.name);
  const markers: MapMarker[] = rows.map((shelter) => ({
    id: `shelter-${shelter.id}`,
    kind: "shelter",
    lat: shelter.latitude,
    lng: shelter.longitude,
    label: shelter.name,
    sub: `${shelter.district} · ${shelter.occupancy}/${shelter.capacity} · ${shelter.status}`,
  }));
  const nearest = rows.filter((row) => row.district === user.location?.split(",").pop()?.trim() || row.district === "Cuddalore");

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Shelter directory"
        title="Find a verified shelter"
        description="Designated relief shelters with current occupancy recorded by camp officials. Plan your route before conditions worsen."
        actions={<SimulatedTag>Official occupancy records</SimulatedTag>}
      />

      <Card className="p-4">
        <DisasterMap markers={markers} zoom={9} height={360} initialKinds={["shelter"]} />
      </Card>

      {nearest.length ? (
        <Card>
          <div className="border-b border-line px-4 py-3">
            <p className="text-sm font-semibold text-navy">Nearest options</p>
            <p className="text-[0.7rem] text-slateblue/60">Filtered to your registered district: {user.location ?? "Cuddalore"}</p>
          </div>
          <div className="grid gap-3 p-4 sm:grid-cols-2">
            {nearest.map((shelter) => (
              <div key={shelter.id} className="rounded-xl border border-line bg-canvas/40 p-3">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-[0.82rem] font-semibold text-navy">{shelter.name}</p>
                  <Badge tone={shelter.status === "OPEN" ? "teal" : shelter.status === "FULL" ? "orange" : "red"}>{shelter.status}</Badge>
                </div>
                <p className="mt-1 flex items-center gap-1 text-[0.68rem] text-slateblue/60">
                  <MapPin className="h-3 w-3" /> {shelter.address}
                </p>
                <div className="mt-2">
                  <Progress value={shelter.occupancy} max={shelter.capacity} tone={shelter.occupancy / Math.max(1, shelter.capacity) > 0.85 ? "orange" : "teal"} />
                  <p className="mt-1 text-[0.64rem] text-slateblue/60">{shelter.occupancy} of {shelter.capacity} occupied</p>
                </div>
                <p className="mt-2 flex items-center gap-1 text-[0.66rem] text-slateblue/55">
                  <Phone className="h-3 w-3" /> {shelter.contact}
                </p>
              </div>
            ))}
          </div>
        </Card>
      ) : null}

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {rows.map((shelter) => (
          <Card key={shelter.id} className="p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-2">
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-teal/10 text-teal">
                  <Tent className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-[0.82rem] font-semibold text-navy">{shelter.name}</p>
                  <p className="text-[0.66rem] text-slateblue/55">{shelter.district}</p>
                </div>
              </div>
              <Badge tone={shelter.status === "OPEN" ? "teal" : shelter.status === "FULL" ? "orange" : "red"}>{shelter.status}</Badge>
            </div>
            <p className="mt-2 text-[0.7rem] leading-relaxed text-slateblue/65">{shelter.address}</p>
            <div className="mt-2">
              <Progress value={shelter.occupancy} max={shelter.capacity} tone={shelter.occupancy / Math.max(1, shelter.capacity) > 0.85 ? "orange" : "teal"} />
              <p className="mt-1 flex items-center justify-between text-[0.62rem] text-slateblue/55">
                <span>{shelter.occupancy} / {shelter.capacity} occupied</span>
                <span>{Math.round((shelter.occupancy / Math.max(1, shelter.capacity)) * 100)}%</span>
              </p>
            </div>
            <p className="mt-2 text-[0.66rem] text-slateblue/60">{shelter.facilities}</p>
          </Card>
        ))}
      </div>
      {rows.length === 0 ? <Card><EmptyState title="No shelters listed" description="The district administration has not published shelter records yet." /></Card> : null}
    </div>
  );
}
