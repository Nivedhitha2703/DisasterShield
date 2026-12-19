import Link from "next/link";
import { CheckCircle2, ClipboardList, Flame, Mountain, Waves, Wind, Sparkles } from "lucide-react";
import { Card, CardHeader, PageHeader, Progress, SimulatedTag } from "@/components/ui";
import { requireUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

const ACTIONS = [
  { label: "Emergency contacts saved for every family member", done: true },
  { label: "Go-bag ready with 3 days of water and food", done: true },
  { label: "Two evacuation routes identified", done: false },
  { label: "Nearest shelter location known", done: true },
  { label: "Important documents in a waterproof pouch", done: false },
  { label: "Out-of-city family contact agreed", done: false },
  { label: "Home electrical isolation point identified", done: true },
  { label: "Monthly drill completed with household", done: false },
];

const GUIDES = [
  { title: "Flood", icon: Waves, points: ["Move to higher floors and never walk through moving water.", "Switch off electricity at the main board before water enters.", "Drink only boiled or bottled water."] },
  { title: "Cyclone", icon: Wind, points: ["Stay indoors in a reinforced building away from windows.", "Store three days of water, food and medicines.", "Follow official evacuation orders immediately."] },
  { title: "Landslide", icon: Mountain, points: ["Watch for new cracks in walls, ground or roads.", "Move to a safe open area if the slope shifts.", "Inform the village officer or control room."] },
  { title: "Fire", icon: Flame, points: ["Get out, stay out and call 112.", "Crawl low under smoke and cover your nose.", "Never use the lift during a fire."] },
];

export default async function CitizenPreparednessPage() {
  await requireUser(["citizen"]);
  const complete = ACTIONS.filter((action) => action.done).length;
  const percent = Math.round((complete / ACTIONS.length) * 100);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Preparedness centre"
        title="Be ready before the next emergency"
        description="Household readiness actions and curated hazard guidance. Preparedness reduces the load on the response system."
        actions={
          <Link href="/citizen/assistant" className="btn btn-ghost">
            <Sparkles className="h-3.5 w-3.5" /> Ask the assistant
          </Link>
        }
      />

      <div className="grid gap-4 xl:grid-cols-[1fr_1.3fr]">
        <Card>
          <CardHeader
            title="Household readiness"
            subtitle={`${complete} of ${ACTIONS.length} actions complete`}
            icon={<ClipboardList className="h-4 w-4" />}
          />
          <div className="p-4">
            <Progress value={complete} max={ACTIONS.length} tone={percent > 60 ? "teal" : "orange"} />
            <p className="mt-1 text-[0.68rem] text-slateblue/60">{percent}% ready</p>
            <ul className="mt-3 space-y-2">
              {ACTIONS.map((action) => (
                <li key={action.label} className="flex items-start gap-2 rounded-lg border border-line bg-canvas/40 px-2.5 py-2 text-[0.74rem] text-slateblue/80">
                  <span className={`mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full ${action.done ? "bg-teal text-white" : "bg-white text-slateblue/40 ring-1 ring-line"}`}>
                    {action.done ? <CheckCircle2 className="h-2.5 w-2.5" /> : null}
                  </span>
                  <span className={action.done ? "line-through decoration-slateblue/25" : ""}>{action.label}</span>
                </li>
              ))}
            </ul>
            <div className="mt-3">
              <SimulatedTag>Self-assessment checklist</SimulatedTag>
            </div>
          </div>
        </Card>

        <div className="space-y-3">
          {GUIDES.map((guide) => (
            <Card key={guide.title} className="p-4">
              <div className="flex items-center gap-2">
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-navy/[0.05] text-navy">
                  <guide.icon className="h-4 w-4" />
                </span>
                <h3 className="text-sm font-semibold text-navy">{guide.title} safety</h3>
              </div>
              <ul className="mt-2 space-y-1.5">
                {guide.points.map((point) => (
                  <li key={point} className="flex gap-2 text-[0.74rem] leading-relaxed text-slateblue/75">
                    <CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 text-teal" /> {point}
                  </li>
                ))}
              </ul>
            </Card>
          ))}
          <Card className="p-4">
            <p className="text-sm font-semibold text-navy">Emergency kit essentials</p>
            <p className="mt-1 text-[0.74rem] leading-relaxed text-slateblue/70">
              Three days of drinking water, dry food, medicines, torch, power bank, battery radio, whistle, copies of ID and insurance, cash in small denominations and sanitary supplies.
            </p>
            <Link href="/preparedness" className="mt-2 inline-flex text-[0.72rem] font-semibold text-teal hover:underline">
              Full public preparedness centre →
            </Link>
          </Card>
        </div>
      </div>
    </div>
  );
}
