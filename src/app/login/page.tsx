import Link from "next/link";
import { ArrowLeft, ShieldCheck, Siren, Users, Landmark, Radio } from "lucide-react";
import { SignInForm, ForgotPasswordForm, DemoHint } from "@/components/auth-forms";
import { Flash } from "@/components/ui";
import { ensureSeeded } from "@/lib/seed";

export const dynamic = "force-dynamic";

const ROLES = [
  { key: "citizen", label: "Citizen", icon: Siren, blurb: "Report emergencies, track incidents, find shelters." },
  { key: "official", label: "Official / Volunteer", icon: Users, blurb: "Execute assignments, tasks and resource requests." },
  { key: "authority", label: "Authority", icon: Landmark, blurb: "Verify reports, coordinate teams and resources." },
];

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string; error?: string; msg?: string; next?: string }>;
}) {
  await ensureSeeded();
  const params = await searchParams;
  const role = ROLES.find((item) => item.key === params.role) ?? null;

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_0.95fr]">
      <div className="relative hidden overflow-hidden bg-navy p-10 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute inset-0 grid-lines opacity-60" />
        <div className="pointer-events-none absolute -right-24 top-1/3 h-[420px] w-[420px] rounded-full bg-teal/15 blur-[120px]" />
        <div className="relative">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-lg bg-emergency text-navy">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <span>
              <span className="block text-[0.85rem] font-semibold tracking-[0.03em]">DISASTERSHIELD</span>
              <span className="block text-[0.58rem] uppercase tracking-[0.16em] text-white/45">Intelligent disaster ecosystem</span>
            </span>
          </Link>
          <h1 className="mt-12 max-w-md text-3xl font-semibold leading-tight tracking-tight">
            Secure, role-based access to the district response network.
          </h1>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-white/65">
            One platform, three separate portals. Citizens report and track, officials execute and coordinate, authorities verify and command — with every action recorded in the audit trail.
          </p>
        </div>
        <div className="relative space-y-3">
          {ROLES.map((item) => (
            <div key={item.key} className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/[0.04] p-3">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white/10 text-emergency">
                <item.icon className="h-4 w-4" />
              </span>
              <div>
                <p className="text-[0.8rem] font-semibold">{item.label}</p>
                <p className="text-[0.72rem] text-white/55">{item.blurb}</p>
              </div>
            </div>
          ))}
          <div className="flex items-center gap-2 rounded-xl border border-teal/25 bg-teal/10 px-3 py-2 text-[0.7rem] font-medium text-teal">
            <Radio className="h-3.5 w-3.5" /> Sessions are HTTP-only, encrypted in transit and expire automatically.
          </div>
        </div>
      </div>

      <div className="flex flex-col justify-center px-5 py-10 sm:px-10">
        <div className="mx-auto w-full max-w-md">
          <Link href="/" className="mb-6 inline-flex items-center gap-1.5 text-[0.72rem] font-medium text-slateblue/70 hover:text-navy">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to home
          </Link>
          <div className="mb-6">
            <p className="label-xs text-teal">Secure sign in</p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight text-navy">
              {role ? `${role.label} portal` : "Access your portal"}
            </h2>
            <p className="mt-1.5 text-sm text-slateblue/75">
              {role ? role.blurb : "Use the account that matches your role. You will be routed to the correct dashboard automatically."}
            </p>
          </div>

          <div className="mb-5 flex flex-wrap gap-1.5">
            {ROLES.map((item) => (
              <Link
                key={item.key}
                href={`/login?role=${item.key}`}
                className={`rounded-full px-2.5 py-1 text-[0.68rem] font-semibold ring-1 ring-inset transition ${
                  params.role === item.key ? "bg-navy text-white ring-navy" : "bg-white text-slateblue ring-line hover:bg-canvas"
                }`}
              >
                {item.label}
              </Link>
            ))}
          </div>

          <div className="space-y-4">
            <Flash message={params.msg} error={params.error} />
            <SignInForm roleHint={role?.label} next={params.next} />
            <ForgotPasswordForm />
            <DemoHint />
          </div>
        </div>
      </div>
    </div>
  );
}
