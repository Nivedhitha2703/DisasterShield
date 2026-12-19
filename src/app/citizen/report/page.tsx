import Link from "next/link";
import { ArrowLeft, ShieldCheck, Siren } from "lucide-react";
import { ReportForm } from "@/components/report-form";
import { Flash, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function ReportEmergencyPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const user = await requireUser(["citizen"]);
  const params = await searchParams;

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <PageHeader
        eyebrow="Emergency reporting"
        title="Report an emergency"
        description="Every field is validated on the server. Your report receives a unique incident ID and immediately enters the district verification queue."
        actions={
          <Link href="/citizen/dashboard" className="btn btn-ghost">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to overview
          </Link>
        }
      />
      <Flash error={params.error} />

      <div className="grid gap-5 lg:grid-cols-[1.6fr_0.9fr]">
        <div className="card p-5">
          <ReportForm defaultContactName={user.fullName} defaultContactPhone={user.mobile} defaultLocation={user.location ?? "Cuddalore"} />
        </div>

        <aside className="space-y-4">
          <div className="card p-4">
            <p className="flex items-center gap-1.5 text-sm font-semibold text-navy">
              <Siren className="h-4 w-4 text-critical" /> What happens after you submit
            </p>
            <ol className="mt-3 space-y-2.5">
              {[
                "An incident ID such as DS-2026-0101 is generated.",
                "The district control room verifies the report and approves priority.",
                "A rescue team is assigned and acknowledges the operation.",
                "You receive notifications at every status change.",
                "The incident is resolved with a written completion report.",
              ].map((step, index) => (
                <li key={step} className="flex gap-2.5 text-[0.75rem] leading-snug text-slateblue/80">
                  <span className="grid h-4 w-4 shrink-0 place-items-center rounded-full bg-navy/[0.06] text-[0.58rem] font-bold text-slateblue">{index + 1}</span>
                  {step}
                </li>
              ))}
            </ol>
          </div>
          <div className="card p-4">
            <p className="flex items-center gap-1.5 text-sm font-semibold text-navy">
              <ShieldCheck className="h-4 w-4 text-teal" /> Accuracy matters
            </p>
            <p className="mt-1.5 text-[0.74rem] leading-relaxed text-slateblue/70">
              Report only genuine emergencies. False reports delay help for people in real danger and are recorded in the audit trail. Duplicate reports for the same location are flagged for review rather than dispatched twice.
            </p>
          </div>
          <div className="card p-4">
            <p className="text-sm font-semibold text-navy">Reporting limitations</p>
            <p className="mt-1.5 text-[0.72rem] leading-relaxed text-slateblue/65">
              Photographs are stored with the incident record (max 350 KB, JPG/PNG) rather than on a separate file server in this environment. Location is captured from the map pin or browser geolocation — it is not continuously tracked.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
