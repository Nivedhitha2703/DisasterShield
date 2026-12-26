import Image from "next/image";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  BellRing,
  Building2,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  CloudRain,
  Compass,
  HeartPulse,
  Landmark,
  MapPinned,
  Radio,
  Route,
  ShieldCheck,
  Sparkles,
  Tent,
  Users,
  Waves,
  Wind,
} from "lucide-react";
import { demoSignIn } from "@/app/actions/auth";
import { AlertBadge, Badge, Card, SimulatedTag } from "@/components/ui";
import { latestAlerts, shelterSummary } from "@/lib/data";
import { ensureSeeded } from "@/lib/seed";
import { authorityStats } from "@/lib/data";
import { timeAgo } from "@/lib/utils";

export const dynamic = "force-dynamic";

const NAV = [
  { href: "#platform", label: "Platform" },
  { href: "#features", label: "Capabilities" },
  { href: "#how-it-works", label: "How it works" },
  { href: "#preparedness", label: "Preparedness" },
  { href: "#alerts", label: "Public alerts" },
  { href: "/walkthrough", label: "Walkthrough" },
];

const FEATURES = [
  {
    icon: SirenGlyph,
    title: "One-click emergency reporting",
    body: "Citizens report with map-pinned location, severity and photographs. A unique incident ID is generated and shared across every portal.",
  },
  {
    icon: RadarGlyph,
    title: "Transparent intelligence",
    body: "Rule-based triage scoring, duplicate screening and documented flood, landslide and cyclone risk models — every recommendation shows its reasons.",
  },
  {
    icon: MapPinned,
    title: "Live operations map",
    body: "Leaflet and OpenStreetMap render verified incidents, shelters, team bases and risk assessments with layer filters.",
  },
  {
    icon: BoxesGlyph,
    title: "Controlled resource allocation",
    body: "Officials raise requests, authorities approve against real stock, and the platform refuses to allocate more than the inventory holds.",
  },
  {
    icon: Radio,
    title: "Cross-portal notifications",
    body: "Every verification, assignment, progress note and resolution notifies the right citizen, official and authority account.",
  },
  {
    icon: Sparkles,
    title: "Bilingual safety assistant",
    body: "An English and Tamil assistant answers from a curated safety library and your own authorised records — it never invents alerts.",
  },
];

const STEPS = [
  {
    step: "01",
    title: "Report",
    body: "A citizen submits a geotagged emergency with severity and assistance needs. DISASTERSHIELD generates an incident ID such as DS-2026-0101.",
    icon: SirenGlyph,
  },
  {
    step: "02",
    title: "Verify",
    body: "The district authority reviews the suggested priority, duplicate flags and evidence, then verifies or rejects with a written reason.",
    icon: ShieldCheck,
  },
  {
    step: "03",
    title: "Respond",
    body: "A rescue team is assigned, acknowledges the task, updates progress and coordinates volunteers and resources from the field.",
    icon: Users,
  },
  {
    step: "04",
    title: "Resolve",
    body: "The official files a completion report, the authority closes the incident, and the citizen sees the full timeline and resolution.",
    icon: CheckCircle2,
  },
];

const PORTALS = [
  {
    key: "citizen",
    title: "Citizen Portal",
    tagline: "For ordinary citizens who need to report emergencies, receive updates and find assistance.",
    icon: HeartPulse,
    tone: "teal" as const,
    bullets: ["Report emergencies with map pinning", "Track every status change", "Shelters, alerts and preparedness guidance"],
    login: "/login?role=citizen",
    register: "/register?role=citizen",
    registerLabel: "Create citizen account",
  },
  {
    key: "official",
    title: "Officials Portal",
    tagline: "For verified field officials and volunteers who coordinate and execute emergency-response activities.",
    icon: Users,
    tone: "orange" as const,
    bullets: ["Acknowledge assignments and update progress", "Coordinate volunteers and tasks", "Raise resource requests against inventory"],
    login: "/login?role=official",
    register: "/register?role=official",
    registerLabel: "Request official access",
  },
  {
    key: "authority",
    title: "Authorities Portal",
    tagline: "For administrators who monitor incidents, verify reports and coordinate disaster-management operations.",
    icon: Landmark,
    tone: "red" as const,
    bullets: ["Command-centre analytics and mapping", "Verification, triage and team assignment", "Resources, shelters, alerts and audit trail"],
    login: "/login?role=authority",
    register: null,
    registerLabel: "Access is provisioned by an existing authority",
  },
];

const CHECKLIST = [
  "Keep a go-bag: water, dry food, medicines, torch, power bank, copies of ID and insurance.",
  "Save 112 (all emergencies) and 1078 (district control room) on speed dial for every family member.",
  "Know two routes to higher ground and the location of your nearest designated shelter.",
  "Store drinking water and keep electrical appliances unplugged before floodwater enters the house.",
  "Agree on an out-of-city relative as the family contact so you can confirm each other's safety.",
];

export default async function LandingPage() {
  await ensureSeeded();
  const [stats, shelters, alerts] = await Promise.all([authorityStats(), shelterSummary(), latestAlerts(3)]);
  const resolved = stats.resolved;

  return (
    <div className="min-h-screen bg-white">
      {/* Navigation */}
      <header className="sticky top-0 z-40 border-b border-line/80 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-lg bg-navy text-emergency">
              <ShieldCheck className="h-5 w-5" strokeWidth={2.2} />
            </span>
            <span>
              <span className="block text-[0.85rem] font-semibold leading-tight tracking-[0.03em] text-navy">DISASTERSHIELD</span>
              <span className="block text-[0.58rem] font-medium uppercase tracking-[0.16em] text-slateblue/50">Intelligent disaster ecosystem</span>
            </span>
          </Link>
          <nav className="ml-4 hidden items-center gap-1 lg:flex">
            {NAV.map((item) => (
              <Link key={item.href} href={item.href} className="rounded-md px-2.5 py-1.5 text-[0.78rem] font-medium text-slateblue transition hover:bg-canvas hover:text-navy">
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <Link href="/login" className="hidden rounded-lg px-3 py-1.5 text-[0.78rem] font-semibold text-slateblue hover:bg-canvas sm:inline-flex">
              Sign in
            </Link>
            <Link href="/get-started" className="btn btn-primary !py-2">
              Get started <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden bg-navy text-white">
        <div className="pointer-events-none absolute inset-0 grid-lines opacity-60" />
        <div className="pointer-events-none absolute -left-40 top-0 h-[520px] w-[520px] rounded-full bg-teal/15 blur-[120px]" />
        <div className="pointer-events-none absolute -right-20 bottom-0 h-[420px] w-[420px] rounded-full bg-emergency/20 blur-[130px]" />
        <div className="relative mx-auto grid max-w-7xl gap-12 px-4 py-16 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:py-24">
          <div className="fade-up">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[0.66rem] font-semibold uppercase tracking-[0.12em] text-white/70">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-teal opacity-80" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-teal" />
              </span>
              Tamil Nadu district operations network
            </div>
            <h1 className="mt-5 max-w-2xl text-[clamp(2.1rem,4.4vw,3.6rem)] font-semibold leading-[1.05] tracking-tight">
              When Disasters Strike,
              <br />
              <span className="text-emergency">Every Second Matters.</span>
            </h1>
            <p className="mt-5 max-w-xl text-[0.98rem] leading-relaxed text-white/70">
              Connecting citizens, emergency responders and disaster-management authorities through one intelligent platform.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link href="#platform" className="btn btn-emergency !px-5 !py-2.5 !text-sm">
                Explore Platform <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/login?role=citizen&next=%2Fcitizen%2Freport" className="btn !border !border-white/25 !bg-white/5 !px-5 !py-2.5 !text-sm !text-white hover:!bg-white/10">
                <SirenGlyph className="h-4 w-4" /> Report an Emergency
              </Link>
            </div>
            <dl className="mt-10 grid max-w-xl grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-4">
              {[
                { label: "Incidents tracked", value: stats.totalIncidents },
                { label: "Response teams", value: stats.totalTeams },
                { label: "Active shelters", value: shelters.count },
                { label: "Resolved", value: resolved },
              ].map((item) => (
                <div key={item.label}>
                  <dd className="text-2xl font-semibold tabular-nums text-white">{item.value}</dd>
                  <dt className="mt-0.5 text-[0.62rem] font-medium uppercase tracking-[0.1em] text-white/45">{item.label}</dt>
                </div>
              ))}
            </dl>
          </div>

          <div className="relative fade-up">
            <div className="relative overflow-hidden rounded-2xl border border-white/10 shadow-[0_40px_80px_-40px_rgba(0,0,0,0.8)]">
              <Image src="/images/hero-flood.png" alt="Rescue boat navigating flooded streets" width={960} height={720} className="h-[320px] w-full object-cover sm:h-[380px]" priority />
              <div className="absolute inset-0 bg-gradient-to-t from-navy via-navy/20 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-4">
                <div className="flex items-center gap-2 text-[0.62rem] font-semibold uppercase tracking-[0.12em] text-white/70">
                  <span className="h-1.5 w-1.5 rounded-full bg-critical" /> Active operation · Cuddalore
                </div>
                <p className="mt-1 text-sm font-semibold text-white">DS-2026-0101 · Flood evacuation in Annamalai Nagar</p>
                <div className="mt-3 grid grid-cols-3 gap-2">
                  {[
                    { label: "Status", value: "In progress" },
                    { label: "Team", value: "Alpha Rescue" },
                    { label: "Affected", value: "42 people" },
                  ].map((item) => (
                    <div key={item.label} className="rounded-lg border border-white/10 bg-navy/70 px-2 py-1.5 backdrop-blur">
                      <p className="text-[0.55rem] uppercase tracking-wider text-white/45">{item.label}</p>
                      <p className="text-[0.72rem] font-semibold text-white">{item.value}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="absolute -bottom-5 -left-3 hidden rounded-xl border border-line bg-white p-3 shadow-xl sm:block">
              <p className="label-xs">Shelter occupancy</p>
              <div className="mt-1 flex items-end gap-2">
                <span className="text-xl font-semibold text-navy">{shelters.occupancy.toLocaleString("en-IN")}</span>
                <span className="pb-0.5 text-[0.65rem] text-slateblue/60">of {shelters.capacity.toLocaleString("en-IN")} beds</span>
              </div>
              <div className="mt-2 h-1.5 w-40 overflow-hidden rounded-full bg-slate-100">
                <div className="h-full rounded-full bg-teal" style={{ width: `${Math.min(100, Math.round((shelters.occupancy / Math.max(1, shelters.capacity)) * 100))}%` }} />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Platform introduction + problem */}
      <section id="platform" className="border-b border-line bg-canvas/60">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr]">
            <div>
              <p className="label-xs text-emergency">The platform</p>
              <h2 className="mt-2 text-[clamp(1.7rem,2.6vw,2.4rem)] font-semibold leading-tight tracking-tight text-navy">
                A single operating picture for the whole response chain.
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-slateblue/80">
                DISASTERSHIELD is a full-stack disaster-management ecosystem built for district administrations. It replaces phone-tag and paper registers with one persistent record: the same incident ID travels from a citizen&apos;s phone to the control room, to the rescue boat, and back to the citizen when the operation closes.
              </p>
              <div className="mt-6 flex flex-wrap gap-2">
                {["PostgreSQL persistence", "Role-based access control", "Leaflet + OpenStreetMap", "Rule-based risk screening", "English & Tamil assistant"].map((chip) => (
                  <span key={chip} className="rounded-full border border-line bg-white px-2.5 py-1 text-[0.68rem] font-medium text-slateblue">
                    {chip}
                  </span>
                ))}
              </div>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link href="/walkthrough" className="btn btn-primary">
                  Watch the 11-step walkthrough <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <Link href="/get-started" className="btn btn-ghost">
                  Choose your portal
                </Link>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2 rounded-xl border border-critical/20 bg-white p-5">
                <div className="flex items-center gap-2 text-critical">
                  <AlertTriangle className="h-4 w-4" />
                  <p className="label-xs !text-critical">The problem</p>
                </div>
                <h3 className="mt-2 text-base font-semibold text-navy">Response fails when information is fragmented</h3>
                <ul className="mt-3 grid gap-2 text-[0.8rem] leading-relaxed text-slateblue/80 sm:grid-cols-2">
                  <li>• Duplicate calls flood the control room with no shared record.</li>
                  <li>• Citizens cannot see whether anyone has actually been dispatched.</li>
                  <li>• Field teams work from stale spreadsheets and verbal handovers.</li>
                  <li>• Resource allocation is decided without real inventory visibility.</li>
                </ul>
              </div>
              <div className="rounded-xl border border-teal/20 bg-white p-5">
                <div className="flex items-center gap-2 text-teal">
                  <CheckCircle2 className="h-4 w-4" />
                  <p className="label-xs !text-teal">Citizens</p>
                </div>
                <h3 className="mt-2 text-sm font-semibold text-navy">Report once, track everything</h3>
                <p className="mt-1.5 text-[0.78rem] leading-relaxed text-slateblue/75">Geotagged reports, alerts, shelters and a status timeline that updates whenever the response changes.</p>
              </div>
              <div className="rounded-xl border border-emergency/25 bg-white p-5">
                <div className="flex items-center gap-2 text-emergency">
                  <Activity className="h-4 w-4" />
                  <p className="label-xs !text-emergency">Officials</p>
                </div>
                <h3 className="mt-2 text-sm font-semibold text-navy">Execute with live context</h3>
                <p className="mt-1.5 text-[0.78rem] leading-relaxed text-slateblue/75">Assignments, tasks, volunteer coordination and stock-aware resource requests in the field.</p>
              </div>
              <div className="sm:col-span-2 relative overflow-hidden rounded-xl border border-line bg-navy p-5 text-white">
                <div className="pointer-events-none absolute inset-0 grid-lines opacity-50" />
                <div className="relative flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="label-xs !text-emergency">The solution</p>
                    <h3 className="mt-2 text-base font-semibold">One incident record, three connected portals</h3>
                    <p className="mt-2 max-w-xl text-[0.8rem] leading-relaxed text-white/70">
                      Role-based authentication, backend permission checks, audit logging and a complete incident lifecycle from SUBMITTED to RESOLVED — all backed by PostgreSQL.
                    </p>
                  </div>
                  <Image src="/images/ops-center.png" alt="Emergency operations centre" width={320} height={180} className="h-24 w-40 rounded-lg border border-white/10 object-cover" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="label-xs text-teal">Core capabilities</p>
            <h2 className="mt-2 text-[clamp(1.6rem,2.4vw,2.2rem)] font-semibold tracking-tight text-navy">Built for the realities of district response</h2>
          </div>
          <p className="max-w-md text-sm text-slateblue/75">
            Every module is backed by real database records, server-side validation and permission checks — not static mock-ups.
          </p>
        </div>
        <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => (
            <div key={feature.title} className="card group p-5 transition hover:-translate-y-0.5 hover:shadow-lg">
              <div className="grid h-10 w-10 place-items-center rounded-lg bg-navy/[0.04] text-navy transition group-hover:bg-navy group-hover:text-emergency">
                <feature.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-sm font-semibold text-navy">{feature.title}</h3>
              <p className="mt-1.5 text-[0.8rem] leading-relaxed text-slateblue/75">{feature.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="bg-navy py-16 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="label-xs text-emergency">How it works</p>
              <h2 className="mt-2 text-[clamp(1.6rem,2.4vw,2.2rem)] font-semibold tracking-tight">Four stages, one shared record</h2>
            </div>
            <Link href="/walkthrough" className="btn !border !border-white/20 !bg-white/5 !text-white hover:!bg-white/10">
              See the judge walkthrough <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((step) => (
              <div key={step.step} className="rounded-xl border border-white/10 bg-white/[0.04] p-5">
                <div className="flex items-center justify-between">
                  <span className="grid h-9 w-9 place-items-center rounded-lg bg-white/10 text-emergency">
                    <step.icon className="h-4.5 w-4.5" />
                  </span>
                  <span className="text-2xl font-semibold tabular-nums text-white/20">{step.step}</span>
                </div>
                <h3 className="mt-4 text-sm font-semibold">{step.title}</h3>
                <p className="mt-1.5 text-[0.78rem] leading-relaxed text-white/60">{step.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Preparedness + alerts */}
      <section id="preparedness" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
          <Card className="p-6">
            <div className="flex items-center gap-2">
              <span className="grid h-9 w-9 place-items-center rounded-lg bg-orange-50 text-emergency">
                <ClipboardList className="h-4.5 w-4.5" />
              </span>
              <div>
                <p className="label-xs">Disaster preparedness</p>
                <h2 className="text-base font-semibold text-navy">Five things every household should do today</h2>
              </div>
            </div>
            <ul className="mt-4 space-y-3">
              {CHECKLIST.map((item) => (
                <li key={item} className="flex gap-2.5 text-[0.82rem] leading-relaxed text-slateblue/85">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal" />
                  {item}
                </li>
              ))}
            </ul>
            <div className="mt-5 flex flex-wrap gap-2">
              <Link href="/preparedness" className="btn btn-ghost">
                Open preparedness centre <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
              <Link href="/shelters" className="btn btn-ghost">
                View public shelters
              </Link>
            </div>
          </Card>

          <div id="alerts" className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="label-xs text-critical">Public alerts</p>
                <h2 className="text-base font-semibold text-navy">Current district bulletins</h2>
              </div>
              <Link href="/alerts" className="text-[0.72rem] font-semibold text-teal hover:underline">
                All alerts →
              </Link>
            </div>
            {alerts.map((alert) => (
              <div key={alert.id} className="card p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <AlertBadge severity={alert.severity} />
                  <span className="text-[0.62rem] font-medium uppercase tracking-wider text-slateblue/45">{alert.category}</span>
                  <span className="ml-auto text-[0.62rem] text-slateblue/45">{timeAgo(alert.createdAt)}</span>
                </div>
                <h3 className="mt-2 text-[0.88rem] font-semibold text-navy">{alert.title}</h3>
                <p className="mt-1 text-[0.76rem] leading-relaxed text-slateblue/75">{alert.summary}</p>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <p className="text-[0.6rem] text-slateblue/50">{alert.district} · {alert.source}</p>
                  <SimulatedTag>Demo bulletin</SimulatedTag>
                </div>
              </div>
            ))}
            {alerts.length === 0 ? (
              <Card className="p-5 text-sm text-slateblue/70">No active public alerts at the moment.</Card>
            ) : null}
          </div>
        </div>
      </section>

      {/* Portals */}
      <section id="portals" className="border-y border-line bg-canvas/70 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="text-center">
            <p className="label-xs text-emergency">Three connected domains</p>
            <h2 className="mt-2 text-[clamp(1.6rem,2.4vw,2.2rem)] font-semibold tracking-tight text-navy">Choose the portal built for your role</h2>
            <p className="mx-auto mt-3 max-w-2xl text-sm text-slateblue/75">
              Citizens, field officials and authorities never share a dashboard. Each role sees only the records it is authorised to act on — and every action is audited.
            </p>
          </div>
          <div className="mt-9 grid gap-4 lg:grid-cols-3">
            {PORTALS.map((portal) => (
              <div key={portal.key} className="card flex flex-col p-5">
                <div className="flex items-center justify-between">
                  <span
                    className={`grid h-10 w-10 place-items-center rounded-lg ${
                      portal.tone === "teal" ? "bg-teal/10 text-teal" : portal.tone === "orange" ? "bg-orange-50 text-emergency" : "bg-critical/10 text-critical"
                    }`}
                  >
                    <portal.icon className="h-5 w-5" />
                  </span>
                  <Badge tone={portal.tone === "red" ? "red" : portal.tone}>{portal.key}</Badge>
                </div>
                <h3 className="mt-4 text-base font-semibold text-navy">{portal.title}</h3>
                <p className="mt-1.5 text-[0.8rem] leading-relaxed text-slateblue/75">{portal.tagline}</p>
                <ul className="mt-3 space-y-1.5">
                  {portal.bullets.map((bullet) => (
                    <li key={bullet} className="flex gap-2 text-[0.75rem] text-slateblue/80">
                      <ChevronRight className="mt-0.5 h-3 w-3 shrink-0 text-teal" />
                      {bullet}
                    </li>
                  ))}
                </ul>
                <div className="mt-5 flex flex-col gap-2 border-t border-line pt-4">
                  <Link href={portal.login} className="btn btn-primary">
                    Sign in to {portal.title.replace(" Portal", "")} <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                  {portal.register ? (
                    <Link href={portal.register} className="btn btn-ghost">
                      {portal.registerLabel}
                    </Link>
                  ) : (
                    <p className="rounded-lg bg-canvas px-3 py-2 text-center text-[0.68rem] font-medium text-slateblue/70">{portal.registerLabel}</p>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 flex flex-col gap-3 rounded-xl border border-dashed border-slateblue/25 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="flex items-center gap-2 text-sm font-semibold text-navy">
                <Compass className="h-4 w-4 text-teal" /> Judge demo access
              </p>
              <p className="mt-1 max-w-2xl text-[0.75rem] leading-relaxed text-slateblue/70">
                Sign straight into a seeded demonstration account without typing credentials. Demonstration data is labelled throughout; use the reset control in the authorities console to restore it.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {[
                { role: "citizen", label: "Demo citizen" },
                { role: "official", label: "Demo official" },
                { role: "volunteer", label: "Demo volunteer" },
                { role: "authority", label: "Demo authority" },
              ].map((account) => (
                <form key={account.role} action={demoSignIn}>
                  <input type="hidden" name="role" value={account.role} />
                  <button type="submit" className="btn btn-ghost !text-[0.7rem]">
                    {account.label}
                  </button>
                </form>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-navy-deep text-white">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-lg bg-emergency text-navy">
                <ShieldCheck className="h-5 w-5" />
              </span>
              <span className="text-sm font-semibold tracking-[0.03em]">DISASTERSHIELD</span>
            </div>
            <p className="mt-3 max-w-xs text-[0.78rem] leading-relaxed text-white/55">
              Prepared for Disasters. Connected for Response. An intelligent disaster-management ecosystem for citizens, field officials and district authorities.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Badge tone="navy" className="!bg-white/10 !text-white/70 !ring-white/15">
                <BellRing className="h-3 w-3" /> 112 · 1078
              </Badge>
            </div>
          </div>
          {[
            {
              title: "Platform",
              links: [
                { href: "#platform", label: "Overview" },
                { href: "#features", label: "Capabilities" },
                { href: "#how-it-works", label: "How it works" },
                { href: "/walkthrough", label: "Product walkthrough" },
              ],
            },
            {
              title: "Public information",
              links: [
                { href: "/alerts", label: "Disaster alerts" },
                { href: "/preparedness", label: "Preparedness centre" },
                { href: "/shelters", label: "Shelter directory" },
              ],
            },
            {
              title: "Portals",
              links: [
                { href: "/login?role=citizen", label: "Citizen sign in" },
                { href: "/login?role=official", label: "Officials sign in" },
                { href: "/login?role=authority", label: "Authorities sign in" },
                { href: "/register?role=official", label: "Request official access" },
              ],
            },
          ].map((column) => (
            <div key={column.title}>
              <p className="text-[0.62rem] font-semibold uppercase tracking-[0.14em] text-white/40">{column.title}</p>
              <ul className="mt-3 space-y-2">
                {column.links.map((link) => (
                  <li key={link.href + link.label}>
                    <Link href={link.href} className="text-[0.78rem] text-white/65 transition hover:text-white">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="border-t border-white/10">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-4 text-[0.65rem] text-white/40 sm:px-6">
            <span>© {new Date().getFullYear()} DISASTERSHIELD · Demonstration platform for evaluation</span>
            <span className="inline-flex items-center gap-1.5">
              <Building2 className="h-3 w-3" /> District Disaster Management Authority · Cuddalore
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}

function SirenGlyph(props: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={props.className} aria-hidden>
      <path d="M6 18v-5a6 6 0 0 1 12 0v5" />
      <path d="M4 18h16v2H4z" />
      <path d="M12 2v1M4.5 5.5l.8.8M19.5 5.5l-.8.8" />
    </svg>
  );
}

function RadarGlyph(props: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={props.className} aria-hidden>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="5" />
      <path d="M12 12 18 6" />
      <circle cx="12" cy="12" r="1.2" fill="currentColor" />
    </svg>
  );
}

function BoxesGlyph(props: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={props.className} aria-hidden>
      <path d="m12 3 8 4.5v9L12 21l-8-4.5v-9z" />
      <path d="m4 7.5 8 4.5 8-4.5M12 12v9" />
    </svg>
  );
}

