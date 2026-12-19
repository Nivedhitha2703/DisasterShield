import { desc } from "drizzle-orm";
import { Plus, Tent, Users } from "lucide-react";
import { db } from "@/db";
import { shelters } from "@/db/schema";
import { saveShelter } from "@/app/actions/authority";
import { DisasterMap, type MapMarker } from "@/components/map-view";
import { Badge, Card, CardHeader, Flash, PageHeader, Progress, SimulatedTag } from "@/components/ui";
import { SubmitButton } from "@/components/form";
import { requireUser } from "@/lib/auth";
import { DISTRICTS } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AuthoritySheltersPage({ searchParams }: { searchParams: Promise<{ msg?: string; error?: string }> }) {
  await requireUser(["authority"]);
  const params = await searchParams;
  const rows = await db.select().from(shelters).orderBy(desc(shelters.capacity));
  const capacity = rows.reduce((sum, row) => sum + row.capacity, 0);
  const occupancy = rows.reduce((sum, row) => sum + row.occupancy, 0);
  const markers: MapMarker[] = rows.map((shelter) => ({
    id: `shelter-${shelter.id}`,
    kind: "shelter",
    lat: shelter.latitude,
    lng: shelter.longitude,
    label: shelter.name,
    sub: `${shelter.district} · ${shelter.occupancy}/${shelter.capacity} · ${shelter.status}`,
  }));

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Shelter management"
        title="Relief shelters"
        description="Commission shelters, update occupancy and control status. Occupancy is published to the public shelter directory."
        actions={<Badge tone="teal">{rows.length} shelters · {Math.round((occupancy / Math.max(1, capacity)) * 100)}% occupied</Badge>}
      />
      <Flash message={params.msg} error={params.error} />

      <Card className="p-4">
        <DisasterMap markers={markers} zoom={9} height={320} initialKinds={["shelter"]} />
      </Card>

      <div className="grid gap-4 xl:grid-cols-[1.5fr_1fr]">
        <div className="grid gap-3 md:grid-cols-2">
          {rows.map((shelter) => (
            <Card key={shelter.id} className="p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[0.84rem] font-semibold text-navy">{shelter.name}</p>
                  <p className="text-[0.64rem] text-slateblue/55">{shelter.address}</p>
                </div>
                <Badge tone={shelter.status === "OPEN" ? "teal" : shelter.status === "FULL" ? "orange" : "red"}>{shelter.status}</Badge>
              </div>
              <div className="mt-2">
                <div className="flex items-center justify-between text-[0.66rem] text-slateblue/60">
                  <span>{shelter.occupancy} / {shelter.capacity} occupied</span>
                  <span className="font-semibold text-navy">{Math.round((shelter.occupancy / Math.max(1, shelter.capacity)) * 100)}%</span>
                </div>
                <div className="mt-1">
                  <Progress value={shelter.occupancy} max={shelter.capacity} tone={shelter.occupancy / Math.max(1, shelter.capacity) > 0.85 ? "orange" : "teal"} />
                </div>
              </div>
              <p className="mt-2 text-[0.68rem] leading-relaxed text-slateblue/60">{shelter.facilities}</p>
              <form action={saveShelter} className="mt-2 space-y-1.5">
                <input type="hidden" name="shelterId" value={shelter.id} />
                <input type="hidden" name="name" value={shelter.name} />
                <input type="hidden" name="district" value={shelter.district} />
                <input type="hidden" name="address" value={shelter.address} />
                <input type="hidden" name="latitude" value={shelter.latitude} />
                <input type="hidden" name="longitude" value={shelter.longitude} />
                <input type="hidden" name="capacity" value={shelter.capacity} />
                <input type="hidden" name="facilities" value={shelter.facilities} />
                <input type="hidden" name="contact" value={shelter.contact} />
                <div className="flex items-center gap-1.5">
                  <input name="occupancy" type="number" min={0} max={shelter.capacity} defaultValue={shelter.occupancy} className="field !w-20 !py-1 !text-[0.68rem]" aria-label={`Occupancy for ${shelter.name}`} />
                  <select name="status" defaultValue={shelter.status} className="field !flex-1 !py-1 !text-[0.68rem]" aria-label={`Status for ${shelter.name}`}>
                    <option value="OPEN">Open</option>
                    <option value="FULL">Full</option>
                    <option value="STANDBY">Standby</option>
                    <option value="CLOSED">Closed</option>
                  </select>
                  <SubmitButton pendingLabel="…" className="btn btn-ghost !px-2 !py-1 !text-[0.66rem]">
                    Update
                  </SubmitButton>
                </div>
              </form>
            </Card>
          ))}
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader title="Commission a shelter" subtitle="New designated relief camp" icon={<Plus className="h-4 w-4" />} />
            <form action={saveShelter} className="space-y-2 p-4">
              <input name="name" required placeholder="Shelter name" className="field !py-1.5 !text-xs" />
              <select name="district" className="field !py-1.5 !text-xs" defaultValue="Cuddalore" aria-label="District">
                {DISTRICTS.map((district) => (
                  <option key={district} value={district}>
                    {district}
                  </option>
                ))}
              </select>
              <input name="address" required placeholder="Full address" className="field !py-1.5 !text-xs" />
              <div className="grid grid-cols-2 gap-2">
                <input name="latitude" type="number" step="0.0001" defaultValue={11.748} className="field !py-1.5 !text-xs" aria-label="Latitude" />
                <input name="longitude" type="number" step="0.0001" defaultValue={79.7714} className="field !py-1.5 !text-xs" aria-label="Longitude" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input name="capacity" type="number" min={1} defaultValue={200} className="field !py-1.5 !text-xs" aria-label="Capacity" />
                <input name="occupancy" type="number" min={0} defaultValue={0} className="field !py-1.5 !text-xs" aria-label="Occupancy" />
              </div>
              <select name="status" className="field !py-1.5 !text-xs" defaultValue="OPEN" aria-label="Status">
                <option value="OPEN">Open</option>
                <option value="STANDBY">Standby</option>
              </select>
              <input name="facilities" placeholder="Facilities (water, toilets, medical desk…)" className="field !py-1.5 !text-xs" />
              <input name="contact" placeholder="Contact (default 1078)" className="field !py-1.5 !text-xs" />
              <SubmitButton pendingLabel="Commissioning…" className="btn btn-primary w-full !py-1.5 !text-[0.72rem]">
                <Tent className="h-3.5 w-3.5" /> Commission shelter
              </SubmitButton>
            </form>
          </Card>

          <Card className="p-4">
            <p className="flex items-center gap-1.5 text-sm font-semibold text-navy">
              <Users className="h-4 w-4 text-teal" /> Capacity summary
            </p>
            <div className="mt-2 grid grid-cols-2 gap-2 text-[0.7rem]">
              <div className="rounded-lg bg-canvas px-2.5 py-2">
                <p className="label-xs">Total beds</p>
                <p className="mt-0.5 font-semibold text-navy">{capacity.toLocaleString("en-IN")}</p>
              </div>
              <div className="rounded-lg bg-canvas px-2.5 py-2">
                <p className="label-xs">Occupied</p>
                <p className="mt-0.5 font-semibold text-navy">{occupancy.toLocaleString("en-IN")}</p>
              </div>
              <div className="rounded-lg bg-canvas px-2.5 py-2">
                <p className="label-xs">Open shelters</p>
                <p className="mt-0.5 font-semibold text-navy">{rows.filter((row) => row.status === "OPEN").length}</p>
              </div>
              <div className="rounded-lg bg-canvas px-2.5 py-2">
                <p className="label-xs">Near capacity</p>
                <p className="mt-0.5 font-semibold text-emergency">{rows.filter((row) => row.occupancy / Math.max(1, row.capacity) > 0.85).length}</p>
              </div>
            </div>
            <div className="mt-2">
              <SimulatedTag>Demonstration shelter records</SimulatedTag>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
