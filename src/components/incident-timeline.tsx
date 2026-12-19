import { Check, Circle, Clock, X } from "lucide-react";
import type { IncidentStatus } from "@/db/schema";
import { INCIDENT_FLOW, STATUS_LABEL, cn, formatDate } from "@/lib/utils";

export type TimelineEntry = {
  id: number;
  status: IncidentStatus;
  note: string;
  actorName: string;
  actorRole: string;
  createdAt: Date | string;
};

const ROLE_LABEL: Record<string, string> = {
  citizen: "Citizen",
  official: "Field official",
  authority: "District authority",
};

export function IncidentTimeline({ updates, status }: { updates: TimelineEntry[]; status: IncidentStatus }) {
  const sorted = [...updates].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  const currentIndex = INCIDENT_FLOW.indexOf(status);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-1">
        {INCIDENT_FLOW.map((step, index) => {
          const complete = status !== "REJECTED" && currentIndex >= index;
          const active = status !== "REJECTED" && currentIndex === index;
          return (
            <div key={step} className="flex items-center gap-1">
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 text-[0.6rem] font-semibold uppercase tracking-wide ring-1 ring-inset",
                  active
                    ? "bg-emergency text-navy ring-emergency"
                    : complete
                      ? "bg-teal/10 text-teal ring-teal/25"
                      : "bg-slate-50 text-slateblue/45 ring-slate-200",
                )}
              >
                {STATUS_LABEL[step]}
              </span>
              {index < INCIDENT_FLOW.length - 1 ? <span className={cn("h-px w-3", complete ? "bg-teal/40" : "bg-slate-200")} /> : null}
            </div>
          );
        })}
        {status === "REJECTED" ? (
          <span className="rounded-full bg-critical/10 px-2 py-0.5 text-[0.6rem] font-semibold uppercase tracking-wide text-critical ring-1 ring-inset ring-critical/25">
            Rejected
          </span>
        ) : null}
      </div>

      <ol className="relative space-y-3.5 border-l border-line pl-5">
        {sorted.length === 0 ? (
          <li className="text-xs text-slateblue/60">No status history recorded yet.</li>
        ) : (
          sorted.map((entry, index) => {
            const isLast = index === sorted.length - 1;
            const tone =
              entry.status === "REJECTED"
                ? "bg-critical text-white"
                : entry.status === "RESOLVED"
                  ? "bg-teal text-white"
                  : isLast
                    ? "bg-emergency text-navy"
                    : "bg-white text-teal ring-2 ring-teal/40";
            return (
              <li key={entry.id} className="relative">
                <span className={cn("absolute -left-[27px] top-0.5 grid h-4 w-4 place-items-center rounded-full text-[0.55rem]", tone)}>
                  {entry.status === "RESOLVED" ? <Check className="h-2.5 w-2.5" /> : entry.status === "REJECTED" ? <X className="h-2.5 w-2.5" /> : isLast ? <Clock className="h-2.5 w-2.5" /> : <Circle className="h-2 w-2" />}
                </span>
                <div className="rounded-lg border border-line bg-white px-3 py-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[0.7rem] font-semibold text-navy">{STATUS_LABEL[entry.status]}</span>
                    <span className="text-[0.6rem] text-slateblue/45">{formatDate(entry.createdAt)}</span>
                  </div>
                  <p className="mt-1 text-[0.74rem] leading-snug text-slateblue">{entry.note}</p>
                  <p className="mt-1 text-[0.6rem] font-medium uppercase tracking-wider text-slateblue/45">
                    {entry.actorName} · {ROLE_LABEL[entry.actorRole] ?? entry.actorRole}
                  </p>
                </div>
              </li>
            );
          })
        )}
      </ol>
    </div>
  );
}
