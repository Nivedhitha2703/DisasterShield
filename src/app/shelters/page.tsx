import Link from "next/link";
import { MapPin, ShieldCheck, Tent, Users } from "lucide-react";
import { db } from "@/db";
import { shelters } from "@/db/schema";
import { Badge, Card, Progress, SimulatedTag } from "@/components/ui";
import { DisasterMap, type MapMarker } from "@/components/map-view";
import { ensureSeeded } from "@/lib/seed";

export const dynamic = "force-dynamic";

export default async function PublicSheltersPage() {
  await ensureSeeded();
  const rows = await db.select().from(shelters).orderBy(shelters.name);
  const markers: MapMarker[] = rows.map((shelter) => ({
    id: `shelter-${shelter.id}`,
    kind: "shelter",
    lat: shelter.latitude,
    lng: shelter.longitude,
    label: shelter.name,
    sub: `${shelter.district} · ${shelter.occupancy}/${shelter.capacity} occupied · ${shelter.status}`,
  }));
  const totalCapacity = rows.reduce((sum, row) => sum + row.capacity, 0);
  const totalOccupancy = rows.reduce((sum, row) => sum + row.occupancy, 0);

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
            <p className="label-xs text-teal">Public information</p>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight text-navy">Verified shelter directory</h1>
            <p className="mt-2 max-w-2xl text-sm text-slateblue/75">
              Designated relief shelters with live occupancy recorded by camp officials. Occupancy changes are maintained by the district administration.
            </p>
          </div>
          <div className="flex gap-2">
            <Badge tone="teal">
              <Tent className="h-3 w-3" /> {rows.length} shelters
            </Badge>
            <Badge tone="navy">
              <Users className="h-3 w-3" /> {totalOccupancy.toLocaleString("en-IN")}/{totalCapacity.toLocaleString("en-IN")}
            </Badge>
          </div>
        </div>

        <Card className="mt-6 p-4">
          <DisasterMap markers={markers} zoom={9} height={340} initialKinds={["shelter"]} />
        </Card>

        <div className="mt-5 grid gap-3 md:grid-cols-2">
          {rows.map((shelter) => (
            <Card key={shelter.id} className="p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-[0.9rem] font-semibold text-navy">{shelter.name}</h2>
                  <p className="mt-0.5 flex items-center gap-1 text-[0.7rem] text-slateblue/60">
                    <MapPin className="h-3 w-3" /> {shelter.address}
                  </p>
                </div>
                <Badge tone={shelter.status === "OPEN" ? "teal" : shelter.status === "FULL" ? "orange" : "red"}>{shelter.status}</Badge>
              </div>
              <div className="mt-3">
                <div className="flex items-center justify-between text-[0.68rem] text-slateblue/70">
                  <span>
                    Occupancy {shelter.occupancy} / {shelter.capacity}
                  </span>
                  <span className="font-semibold text-navy">{Math.round((shelter.occupancy / Math.max(1, shelter.capacity)) * 100)}%</span>
                </div>
                <div className="mt-1">
                  <Progress value={shelter.occupancy} max={shelter.capacity} tone={shelter.occupancy / Math.max(1, shelter.capacity) > 0.85 ? "orange" : "teal"} />
                </div>
              </div>
              <p className="mt-3 text-[0.7rem] leading-relaxed text-slateblue/70">{shelter.facilities}</p>
              <p className="mt-2 text-[0.62rem] font-medium text-slateblue/50">Contact: {shelter.contact}</p>
            </Card>
          ))}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-slateblue/25 bg-white p-4">
          <p className="text-[0.75rem] leading-relaxed text-slateblue/70">
            If a camp is marked FULL, choose another listed camp. Shelter availability shown here is a record maintained by camp officials — not a live sensor feed.
          </p>
          <SimulatedTag>Demonstration shelter records</SimulatedTag>
        </div>
      </div>
    </div>
  );
}
