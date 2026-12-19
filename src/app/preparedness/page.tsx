import Link from "next/link";
import { CheckCircle2, CloudRain, Flame, ShieldCheck, Waves, Wind, Mountain, PhoneCall } from "lucide-react";
import { Badge, Card, SimulatedTag } from "@/components/ui";
import { ensureSeeded } from "@/lib/seed";

export const dynamic = "force-dynamic";

const HAZARDS = [
  {
    title: "Flood",
    icon: Waves,
    tone: "text-sky-700 bg-sky-50",
    dos: ["Move to higher floors or the roof and signal for help.", "Switch off electricity at the main board before water enters.", "Drink only boiled or bottled water.", "Keep documents and medicines in a waterproof bag."],
    donts: ["Do not walk or drive through moving water.", "Do not use lifts or enter flooded basements.", "Do not touch electrical switches with wet hands."],
  },
  {
    title: "Cyclone",
    icon: Wind,
    tone: "text-emergency bg-orange-50",
    dos: ["Stay indoors in a reinforced building away from windows.", "Store three days of water, dry food and medicines.", "Charge phones and power banks before landfall.", "Follow official evacuation orders immediately."],
    donts: ["Do not venture out during the calm eye of the storm.", "Do not shelter under trees or near towers.", "Do not ignore official warnings."],
  },
  {
    title: "Landslide",
    icon: Mountain,
    tone: "text-amber-700 bg-amber-50",
    dos: ["Watch for new cracks in walls, ground or roads.", "Move to a safe open area if you notice slope movement.", "Inform the village officer or control room.", "Keep an emergency kit ready during heavy rain."],
    donts: ["Do not stay at the toe of a steep slope during heavy rain.", "Do not cross roads blocked by fresh debris.", "Do not ignore tilting trees or poles."],
  },
  {
    title: "Fire",
    icon: Flame,
    tone: "text-critical bg-critical/10",
    dos: ["Get out, stay out and call 112.", "Crawl low under smoke and cover your nose.", "Stop, drop and roll if clothing catches fire.", "Know two exit routes from every room."],
    donts: ["Do not use the lift during a fire.", "Do not open a hot door.", "Do not re-enter a burning building."],
  },
  {
    title: "Heatwave",
    icon: CloudRain,
    tone: "text-teal bg-teal/10",
    dos: ["Drink water frequently even if not thirsty.", "Avoid outdoor work between 12:00 and 15:30.", "Wear light cotton clothing and a hat.", "Check on elderly neighbours."],
    donts: ["Do not leave children or pets in parked vehicles.", "Do not ignore dizziness or confusion."],
  },
];

const KIT = [
  "Drinking water (3 days) and oral rehydration salts",
  "Dry food, baby food and pet food for 3 days",
  "Medicines, first-aid box and a thermometer",
  "Torch, extra batteries, power bank and a battery radio",
  "ID proofs, insurance papers and bank details in a waterproof pouch",
  "Cash in small denominations and an emergency contact card",
  "Whistle, multipurpose knife, rope and rain protection",
  "Sanitary supplies, masks and hand sanitiser",
];

export default async function PreparednessPage() {
  await ensureSeeded();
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
        <p className="label-xs text-teal">Public information</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-navy">Preparedness centre</h1>
        <p className="mt-2 max-w-2xl text-sm text-slateblue/75">
          Curated safety guidance summarised from national disaster-management preparedness material. This library is also available inside the platform&apos;s bilingual assistant.
        </p>

        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {HAZARDS.map((hazard) => (
            <Card key={hazard.title} className="p-5">
              <div className="flex items-center gap-2.5">
                <span className={`grid h-9 w-9 place-items-center rounded-lg ${hazard.tone}`}>
                  <hazard.icon className="h-4.5 w-4.5" />
                </span>
                <h2 className="text-base font-semibold text-navy">{hazard.title}</h2>
              </div>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div>
                  <p className="text-[0.62rem] font-semibold uppercase tracking-wider text-teal">Do</p>
                  <ul className="mt-1.5 space-y-1.5">
                    {hazard.dos.map((item) => (
                      <li key={item} className="flex gap-1.5 text-[0.74rem] leading-snug text-slateblue/80">
                        <CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 text-teal" /> {item}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="text-[0.62rem] font-semibold uppercase tracking-wider text-critical">Avoid</p>
                  <ul className="mt-1.5 space-y-1.5">
                    {hazard.donts.map((item) => (
                      <li key={item} className="flex gap-1.5 text-[0.74rem] leading-snug text-slateblue/80">
                        <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-critical" /> {item}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </Card>
          ))}
        </div>

        <div className="mt-6 grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
          <Card className="p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-navy">Emergency go-bag checklist</h2>
              <Badge tone="teal">8 essentials</Badge>
            </div>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {KIT.map((item) => (
                <li key={item} className="flex items-start gap-2 rounded-lg border border-line bg-canvas/50 px-2.5 py-2 text-[0.74rem] text-slateblue/80">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal" /> {item}
                </li>
              ))}
            </ul>
          </Card>
          <Card className="p-5">
            <p className="flex items-center gap-1.5 text-base font-semibold text-navy">
              <PhoneCall className="h-4 w-4 text-critical" /> Emergency contacts
            </p>
            <dl className="mt-3 space-y-2 text-[0.78rem]">
              {[
                ["112", "All-in-one emergency response"],
                ["1078", "District Disaster Management Control Room"],
                ["1070", "State Emergency Operations Centre"],
                ["108", "Ambulance"],
                ["1077", "Fire and rescue"],
              ].map(([number, label]) => (
                <div key={number} className="flex items-center justify-between gap-2 rounded-lg bg-canvas px-3 py-2">
                  <dt className="font-mono text-sm font-semibold text-critical">{number}</dt>
                  <dd className="text-right text-[0.72rem] text-slateblue/70">{label}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-4 rounded-lg border border-dashed border-slateblue/25 p-3">
              <p className="text-[0.7rem] font-semibold text-navy">Be prepared, then be connected</p>
              <p className="mt-1 text-[0.7rem] leading-relaxed text-slateblue/70">
                Register as a citizen to report emergencies, receive district alerts and track the response to your own reports.
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <Link href="/register?role=citizen" className="btn btn-primary !py-1.5 !text-[0.7rem]">
                  Create account
                </Link>
                <Link href="/login?role=citizen" className="btn btn-ghost !py-1.5 !text-[0.7rem]">
                  Sign in
                </Link>
              </div>
            </div>
            <div className="mt-3">
              <SimulatedTag>Curated safety library · not an official warning</SimulatedTag>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
