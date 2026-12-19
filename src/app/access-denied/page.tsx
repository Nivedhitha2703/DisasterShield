import Link from "next/link";
import { LockKeyhole, ShieldAlert } from "lucide-react";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AccessDeniedPage({ searchParams }: { searchParams: Promise<{ need?: string; have?: string }> }) {
  const params = await searchParams;
  const user = await getSessionUser();
  const have = user?.role ?? params.have ?? "unknown";
  const need = params.need ?? "another role";

  return (
    <div className="grid min-h-screen place-items-center bg-canvas px-4 py-12">
      <div className="card w-full max-w-lg p-7 text-center">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-critical/10 text-critical">
          <ShieldAlert className="h-6 w-6" />
        </span>
        <h1 className="mt-4 text-xl font-semibold tracking-tight text-navy">Access denied</h1>
        <p className="mt-2 text-sm leading-relaxed text-slateblue/75">
          This area requires <strong className="text-navy">{need}</strong> access, but you are signed in with a <strong className="text-navy">{have}</strong> account. Role-based permissions are enforced on the server for every request.
        </p>
        <div className="mt-5 rounded-xl border border-line bg-canvas/70 p-3 text-left text-[0.72rem] leading-relaxed text-slateblue/70">
          <p className="flex items-center gap-1.5 font-semibold text-navy">
            <LockKeyhole className="h-3.5 w-3.5" /> What you can do
          </p>
          <ul className="mt-1.5 list-disc space-y-1 pl-4">
            <li>Use the portal that matches your role.</li>
            <li>Ask a district authority if you need additional permissions.</li>
            <li>Sign out and use a different account if you have one.</li>
          </ul>
        </div>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <Link href={have === "authority" ? "/authority" : `/${have}/dashboard`} className="btn btn-primary">
            Go to my dashboard
          </Link>
          <Link href="/" className="btn btn-ghost">
            Back to home
          </Link>
          <Link href="/login" className="btn btn-ghost">
            Switch account
          </Link>
        </div>
      </div>
    </div>
  );
}
