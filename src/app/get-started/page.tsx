import Link from "next/link";
import { ArrowRight, HeartPulse, Landmark, ShieldCheck, Users } from "lucide-react";
import { Badge } from "@/components/ui";
import { ensureSeeded } from "@/lib/seed";

export const dynamic = "force-dynamic";

const PORTALS = [
  {
    key: "citizen",
    title: "Citizen Portal",
    icon: HeartPulse,
    tone: "teal",
    description:
      "For ordinary citizens who need to report emergencies, receive updates and find assistance.",
    bullets: ["Report an emergency with map-pinned location", "Track every status change with a shared incident ID", "Find verified shelters, alerts and preparedness guidance"],
    login: "/login?role=citizen",
    register: "/register?role=citizen",
    action: "Create citizen account",
  },
  {
    key: "official",
    title: "Officials Portal",
    icon: Users,
    tone: "orange",
    description:
      "For verified field officials and volunteers who coordinate and execute emergency-response activities.",
    bullets: ["Acknowledge assignments and publish progress updates", "Coordinate volunteers and field tasks", "Raise resource requests against real inventory"],
    login: "/login?role=official",
    register: "/register?role=official",
    action: "Request official access",
  },
  {
    key: "authority",
    title: "Authorities Portal",
    icon: Landmark,
    tone: "red",
    description:
      "For administrators who monitor incidents, verify reports and coordinate disaster-management operations.",
    bullets: ["Command centre with live database statistics", "Verify reports, approve triage and assign teams", "Control resources, shelters, alerts and audit logs"],
    login: "/login?role=authority",
    register: null,
    action: "Authority access is provisioned internally",
  },
] as const;

export default async function GetStartedPage() {
  await ensureSeeded();
  return (
    <div className="min-h-screen bg-canvas">
      <div className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-lg bg-navy text-emergency">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <span className="text-[0.82rem] font-semibold tracking-[0.03em] text-navy">DISASTERSHIELD</span>
          </Link>
          <Link href="/login" className="btn btn-ghost !py-1.5 !text-[0.72rem]">
            Sign in
          </Link>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="max-w-3xl">
          <p className="label-xs text-emergency">Choose your portal</p>
          <h1 className="mt-2 text-[clamp(1.8rem,3.2vw,2.6rem)] font-semibold leading-tight tracking-tight text-navy">
            Three domains. One connected disaster-management ecosystem.
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-slateblue/80">
            DISASTERSHIELD never sends every user to the same dashboard. Select the domain that matches your responsibility — each portal has its own sign-in, its own registration or access-request flow, and its own permissions.
          </p>
        </div>

        <div className="mt-9 grid gap-5 lg:grid-cols-3">
          {PORTALS.map((portal) => (
            <div key={portal.key} className="card flex flex-col p-6">
              <div className="flex items-start justify-between">
                <span
                  className={`grid h-11 w-11 place-items-center rounded-xl ${
                    portal.tone === "teal" ? "bg-teal/10 text-teal" : portal.tone === "orange" ? "bg-orange-50 text-emergency" : "bg-critical/10 text-critical"
                  }`}
                >
                  <portal.icon className="h-5 w-5" />
                </span>
                <Badge tone={portal.tone === "red" ? "red" : portal.tone}>{portal.key}</Badge>
              </div>
              <h2 className="mt-4 text-lg font-semibold text-navy">{portal.title}</h2>
              <p className="mt-1.5 text-[0.82rem] leading-relaxed text-slateblue/75">{portal.description}</p>
              <ul className="mt-4 space-y-2 border-t border-line pt-4">
                {portal.bullets.map((bullet) => (
                  <li key={bullet} className="flex gap-2 text-[0.76rem] leading-snug text-slateblue/80">
                    <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-teal" />
                    {bullet}
                  </li>
                ))}
              </ul>
              <div className="mt-5 flex flex-col gap-2">
                <Link href={portal.login} className="btn btn-primary w-full">
                  Sign in <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                {portal.register ? (
                  <Link href={portal.register} className="btn btn-ghost w-full">
                    {portal.action}
                  </Link>
                ) : (
                  <p className="rounded-lg bg-canvas px-3 py-2 text-center text-[0.7rem] font-medium text-slateblue/70">{portal.action}</p>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-8 grid gap-4 rounded-xl border border-line bg-white p-5 sm:grid-cols-3">
          {[
            { title: "Role-based routing", body: "Citizens land on /citizen/dashboard, approved officials on /official/dashboard and authorities on /authority." },
            { title: "Pending access is locked", body: "Unapproved officials are routed to a pending-approval page — no dashboard access before authorisation." },
            { title: "Every action audited", body: "Verification, assignment, allocation and resolution all write to the audit trail with the actor identity." },
          ].map((item) => (
            <div key={item.title}>
              <p className="text-[0.8rem] font-semibold text-navy">{item.title}</p>
              <p className="mt-1 text-[0.74rem] leading-relaxed text-slateblue/70">{item.body}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
