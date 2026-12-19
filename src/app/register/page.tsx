import Link from "next/link";
import { ArrowLeft, Building2, ShieldCheck, Siren, UserPlus, Users } from "lucide-react";
import { CitizenRegisterForm, OfficialRegisterForm } from "@/components/auth-forms";
import { ensureSeeded } from "@/lib/seed";

export const dynamic = "force-dynamic";

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ role?: string }> }) {
  await ensureSeeded();
  const params = await searchParams;
  const role = params.role === "official" ? "official" : "citizen";

  return (
    <div className="min-h-screen bg-canvas">
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href="/" className="inline-flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-navy text-emergency">
              <ShieldCheck className="h-4 w-4" />
            </span>
            <span className="text-[0.82rem] font-semibold tracking-[0.03em] text-navy">DISASTERSHIELD</span>
          </Link>
          <Link href="/login" className="text-[0.72rem] font-medium text-slateblue/70 hover:text-navy">
            <ArrowLeft className="mr-1 inline h-3 w-3" /> Back to sign in
          </Link>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-[0.85fr_1.15fr]">
          <div className="space-y-4">
            <div>
              <p className="label-xs text-teal">Account creation</p>
              <h1 className="mt-1 text-2xl font-semibold tracking-tight text-navy">
                {role === "citizen" ? "Create your citizen account" : "Request official access"}
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-slateblue/75">
                {role === "citizen"
                  ? "Citizen registration is instant. Your account is verified by email ownership and you are signed in immediately after creation."
                  : "Official accounts are reviewed by a district authority. Submit your employee or volunteer identification and wait for approval."}
              </p>
            </div>

            <div className="grid gap-2">
              {[
                { key: "citizen", label: "Citizen registration", description: "Instant access · report and track incidents", icon: Siren, href: "/register?role=citizen" },
                { key: "official", label: "Official / volunteer access request", description: "Pending until a district authority approves", icon: Users, href: "/register?role=official" },
              ].map((option) => (
                <Link
                  key={option.key}
                  href={option.href}
                  className={`flex items-start gap-3 rounded-xl border p-3 transition ${
                    role === option.key ? "border-teal bg-white shadow-sm" : "border-line bg-white/60 hover:border-slateblue/30"
                  }`}
                >
                  <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${role === option.key ? "bg-teal/10 text-teal" : "bg-canvas text-slateblue/60"}`}>
                    <option.icon className="h-4 w-4" />
                  </span>
                  <span>
                    <span className="block text-[0.8rem] font-semibold text-navy">{option.label}</span>
                    <span className="block text-[0.7rem] text-slateblue/65">{option.description}</span>
                  </span>
                </Link>
              ))}
            </div>

            <div className="rounded-xl border border-line bg-white p-4">
              <p className="flex items-center gap-1.5 text-[0.75rem] font-semibold text-navy">
                <Building2 className="h-3.5 w-3.5 text-critical" /> Authority access
              </p>
              <p className="mt-1.5 text-[0.72rem] leading-relaxed text-slateblue/70">
                Public registration for administrator accounts is disabled. Authority accounts are created only by an existing authority from User Management, with employee verification and a full audit entry.
              </p>
              <Link href="/login?role=authority" className="mt-2 inline-flex text-[0.7rem] font-semibold text-teal hover:underline">
                Authority sign in →
              </Link>
            </div>

            <div className="rounded-xl border border-dashed border-slateblue/25 bg-white/70 p-4">
              <p className="flex items-center gap-1.5 text-[0.75rem] font-semibold text-navy">
                <UserPlus className="h-3.5 w-3.5 text-teal" /> Already registered?
              </p>
              <Link href="/login" className="mt-1 inline-flex text-[0.72rem] font-semibold text-teal hover:underline">
                Sign in to your portal →
              </Link>
            </div>
          </div>

          <div className="card p-5 sm:p-6">
            <div className="mb-4 flex items-center gap-2 border-b border-line pb-3">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-navy text-emergency">
                {role === "citizen" ? <Siren className="h-4 w-4" /> : <Users className="h-4 w-4" />}
              </span>
              <div>
                <p className="text-sm font-semibold text-navy">{role === "citizen" ? "Citizen registration" : "Official access request"}</p>
                <p className="text-[0.68rem] text-slateblue/60">
                  {role === "citizen" ? "All fields are validated on the server before the record is created." : "Requests remain pending until an authority approves them."}
                </p>
              </div>
            </div>
            {role === "citizen" ? <CitizenRegisterForm /> : <OfficialRegisterForm />}
          </div>
        </div>
      </div>
    </div>
  );
}
