import Link from "next/link";
import { ArrowRight, ClipboardList, PlayCircle, RotateCcw, ShieldCheck } from "lucide-react";
import { Badge, Card, SimulatedTag } from "@/components/ui";
import { ensureSeeded } from "@/lib/seed";

export const dynamic = "force-dynamic";

const SCREENS = [
  { n: "01", title: "Premium landing page", body: "Explain the disaster-management problem and how DISASTERSHIELD connects the response chain.", href: "/", cta: "Open landing page" },
  { n: "02", title: "Three-domain selection", body: "Show how citizens, officials and authorities each get a separate portal, login and permission set.", href: "/get-started", cta: "Open portal selection" },
  { n: "03", title: "Citizen registration & login", body: "Demonstrate server-side validation, duplicate-email detection, scrypt password hashing and automatic sign-in.", href: "/register?role=citizen", cta: "Open registration" },
  { n: "04", title: "Citizen dashboard & reporting", body: "Show the overview, then submit the Cuddalore flood report with map-pinned coordinates and severity.", href: "/login?role=citizen", cta: "Sign in as citizen" },
  { n: "05", title: "Incident tracking", body: "Reveal the generated incident ID (for example DS-2026-0101) and the SUBMITTED → RESOLVED timeline.", href: "/login?role=citizen", cta: "Open citizen portal" },
  { n: "06", title: "Authorities command centre", body: "Sign in as the district authority and show live database KPIs, the incident queue and the operations map.", href: "/login?role=authority", cta: "Sign in as authority" },
  { n: "07", title: "Incident verification & assignment", body: "Review the suggested priority and its reasons, verify the report, then assign Alpha Rescue — SDRF.", href: "/authority/incidents", cta: "Open incident management" },
  { n: "08", title: "Officials dashboard", body: "Show the assigned operation, acknowledge it, publish a progress note and update volunteer tasks.", href: "/login?role=official", cta: "Sign in as official" },
  { n: "09", title: "Resource management", body: "Approve the pending request, watch stock deduct from inventory, and confirm the allocation in the audit log.", href: "/authority/resources", cta: "Open resource management" },
  { n: "10", title: "Citizen status update", body: "Return to the citizen portal and show the notification plus the updated timeline entry.", href: "/citizen/notifications", cta: "Open citizen notifications" },
  { n: "11", title: "Final resolution", body: "File the completion report, resolve the incident and show the full history across all three portals.", href: "/official/incidents", cta: "Open assigned incidents" },
];

const DEMO = [
  { role: "Citizen", email: "priya.citizen@disastershield.demo", note: "Owns the Cuddalore flood report DS-2026-0101." },
  { role: "Field official", email: "karthik.subramanian@disastershield.demo", note: "Lead of Alpha Rescue; acknowledges and updates the operation." },
  { role: "Volunteer", email: "vani.volunteer@disastershield.demo", note: "Executes evacuation tasks assigned by the team lead." },
  { role: "Authority", email: "authority@disastershield.demo", note: "District Collector; verifies, assigns and approves allocations." },
];

export default async function WalkthroughPage() {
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
          <Link href="/get-started" className="btn btn-primary !py-1.5 !text-[0.72rem]">
            Start the demo <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="grid gap-6 lg:grid-cols-[1.3fr_0.7fr]">
          <div>
            <p className="label-xs text-emergency">Judge presentation</p>
            <h1 className="mt-2 text-[clamp(1.8rem,3vw,2.4rem)] font-semibold leading-tight tracking-tight text-navy">
              A coherent 11-screen demonstration journey
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slateblue/80">
              Follow the sequence below to show a single flood incident travelling from a citizen&apos;s phone to the district control room, into the field and back to the citizen as a resolution. The same incident record and ID is shared across all three portals.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <Badge tone="teal">
                <PlayCircle className="h-3 w-3" /> Guided flow
              </Badge>
              <SimulatedTag>All demonstration data is labelled and resettable</SimulatedTag>
            </div>
          </div>
          <Card className="p-4">
            <p className="flex items-center gap-1.5 text-sm font-semibold text-navy">
              <RotateCcw className="h-4 w-4 text-teal" /> Reset the demonstration dataset
            </p>
            <p className="mt-1.5 text-[0.75rem] leading-relaxed text-slateblue/70">
              Sign in with the demo authority account, then open Authorities → Analytics → Demonstration controls. Resetting restores the seeded incidents, tasks, requests, notifications and audit entries and signs all sessions out.
            </p>
            <Link href="/login?role=authority" className="btn btn-ghost mt-3 w-full">
              Open authority console
            </Link>
          </Card>
        </div>

        <div className="mt-8 grid gap-3 md:grid-cols-2">
          {SCREENS.map((screen) => (
            <div key={screen.n} className="card flex gap-3 p-4">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-navy/[0.05] text-sm font-bold tabular-nums text-slateblue">{screen.n}</span>
              <div className="min-w-0">
                <p className="text-[0.85rem] font-semibold text-navy">{screen.title}</p>
                <p className="mt-1 text-[0.75rem] leading-relaxed text-slateblue/75">{screen.body}</p>
                <Link href={screen.href} className="mt-2 inline-flex items-center gap-1 text-[0.7rem] font-semibold text-teal hover:underline">
                  {screen.cta} <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-8 grid gap-4 lg:grid-cols-2">
          <Card className="p-5">
            <p className="flex items-center gap-1.5 text-sm font-semibold text-navy">
              <ClipboardList className="h-4 w-4 text-teal" /> Seeded demonstration accounts
            </p>
            <p className="mt-1 text-[0.72rem] text-slateblue/65">
              Passwords are intentionally not displayed. Use the labelled demo access panel on the landing page or sign in with these account identities once a password has been issued by an administrator.
            </p>
            <div className="mt-3 overflow-hidden rounded-lg border border-line">
              <table className="w-full text-left text-[0.75rem]">
                <thead className="bg-canvas text-[0.6rem] uppercase tracking-wider text-slateblue/60">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Role</th>
                    <th className="px-3 py-2 font-semibold">Account</th>
                    <th className="px-3 py-2 font-semibold">Purpose</th>
                  </tr>
                </thead>
                <tbody>
                  {DEMO.map((account) => (
                    <tr key={account.role} className="border-t border-line">
                      <td className="px-3 py-2 font-medium text-navy">{account.role}</td>
                      <td className="px-3 py-2 font-mono text-[0.68rem] text-slateblue">{account.email}</td>
                      <td className="px-3 py-2 text-slateblue/70">{account.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <Card className="p-5">
            <p className="text-sm font-semibold text-navy">What to emphasise to evaluators</p>
            <ul className="mt-2 space-y-2 text-[0.76rem] leading-relaxed text-slateblue/80">
              <li>• One persistent incident record with a generated ID shared by all three portals.</li>
              <li>• Server-side validation, salted scrypt password hashing and HTTP-only sessions.</li>
              <li>• Transparent intelligence: every priority suggestion lists the reasons behind the score.</li>
              <li>• Stock-aware resource allocation that refuses to oversell inventory.</li>
              <li>• Full audit history for verification, assignment, allocation and resolution.</li>
              <li>• Public information pages available without registration.</li>
            </ul>
            <div className="mt-4 rounded-lg border border-dashed border-slateblue/25 bg-canvas/60 p-3 text-[0.7rem] leading-relaxed text-slateblue/70">
              <strong className="text-navy">Environment limitations:</strong> no email delivery service is configured, so password resets are actioned by administrators and logged. Maps use OpenStreetMap tiles and registered coordinates rather than live GPS. Risk scores are documented rule-based screening models, never official warnings.
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
