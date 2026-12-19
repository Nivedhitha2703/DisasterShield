import Link from "next/link";
import { Check, Clock, LogOut, ShieldCheck } from "lucide-react";
import { signOut } from "@/app/actions/auth";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function PendingApprovalPage({ searchParams }: { searchParams: Promise<{ name?: string; kind?: string }> }) {
  const params = await searchParams;
  const user = await getSessionUser();
  const name = user?.fullName ?? params.name ?? "Applicant";
  const kind = user?.officialType === "volunteer" || params.kind === "volunteer" ? "volunteer" : "field official";

  const steps = [
    { label: "Request submitted", detail: "Your details, designation and employee identification were recorded.", done: true },
    { label: "District authority review", detail: "An administrator verifies your department and identification number.", done: false },
    { label: "Access granted", detail: "Once approved you can sign in and see only the incidents assigned to your team.", done: false },
  ];

  return (
    <div className="grid min-h-screen place-items-center bg-canvas px-4 py-12">
      <div className="w-full max-w-xl">
        <div className="card overflow-hidden">
          <div className="relative bg-navy px-6 py-7 text-white">
            <div className="pointer-events-none absolute inset-0 grid-lines opacity-50" />
            <div className="relative flex items-start gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-emergency text-navy">
                <Clock className="h-5 w-5" />
              </span>
              <div>
                <p className="text-[0.6rem] font-semibold uppercase tracking-[0.16em] text-white/50">Access request</p>
                <h1 className="mt-1 text-xl font-semibold tracking-tight">Awaiting authority approval</h1>
                <p className="mt-1.5 text-[0.8rem] leading-relaxed text-white/65">
                  Thank you, {name}. Your {kind} request is in the district approval queue. Official dashboards stay locked until an authority approves your account.
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-5 px-6 py-6">
            <ol className="space-y-3">
              {steps.map((step, index) => (
                <li key={step.label} className="flex gap-3">
                  <span
                    className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full text-[0.6rem] font-bold ${
                      step.done ? "bg-teal text-white" : index === 1 ? "bg-emergency text-navy" : "bg-slate-100 text-slateblue/50"
                    }`}
                  >
                    {step.done ? <Check className="h-3 w-3" /> : index + 1}
                  </span>
                  <div>
                    <p className="text-[0.82rem] font-semibold text-navy">{step.label}</p>
                    <p className="text-[0.72rem] leading-relaxed text-slateblue/70">{step.detail}</p>
                  </div>
                </li>
              ))}
            </ol>

            <div className="rounded-xl border border-line bg-canvas/70 p-3.5">
              <p className="flex items-center gap-1.5 text-[0.74rem] font-semibold text-navy">
                <ShieldCheck className="h-3.5 w-3.5 text-teal" /> What happens next
              </p>
              <p className="mt-1 text-[0.72rem] leading-relaxed text-slateblue/70">
                The district control room reviews requests in the Authorities Portal under User Management. In this demonstration environment you can sign in with the demo authority account to approve pending requests and see the full workflow.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 border-t border-line pt-4">
              <Link href="/" className="btn btn-ghost">
                Back to home
              </Link>
              {user ? (
                <form action={signOut}>
                  <button type="submit" className="btn btn-danger">
                    <LogOut className="h-3.5 w-3.5" /> Sign out
                  </button>
                </form>
              ) : (
                <Link href="/login" className="btn btn-primary">
                  Go to sign in
                </Link>
              )}
              <Link href="/walkthrough" className="ml-auto text-[0.72rem] font-semibold text-teal hover:underline">
                View walkthrough →
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
