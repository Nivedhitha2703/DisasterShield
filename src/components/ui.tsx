import type { ReactNode } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowRight, CheckCircle2, Info, XCircle } from "lucide-react";
import { cn, PRIORITY_TONE, STATUS_LABEL, STATUS_TONE, ALERT_TONE } from "@/lib/utils";
import type { AlertSeverity, IncidentStatus, Priority } from "@/db/schema";

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("card", className)}>{children}</div>;
}

export function CardHeader({
  title,
  subtitle,
  action,
  icon,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-5 py-4">
      <div className="flex items-start gap-3">
        {icon ? <div className="mt-0.5 grid h-8 w-8 place-items-center rounded-lg bg-canvas text-slateblue">{icon}</div> : null}
        <div>
          <h3 className="text-[0.95rem] font-semibold text-navy">{title}</h3>
          {subtitle ? <p className="mt-0.5 text-xs text-slateblue/70">{subtitle}</p> : null}
        </div>
      </div>
      {action}
    </div>
  );
}

export function SectionTitle({ eyebrow, title, description, action }: { eyebrow?: string; title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow ? <p className="label-xs text-emergency">{eyebrow}</p> : null}
        <h2 className="mt-1 text-2xl font-semibold tracking-tight text-navy">{title}</h2>
        {description ? <p className="mt-1.5 max-w-2xl text-sm text-slateblue/80">{description}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div>
        {eyebrow ? <p className="label-xs text-teal">{eyebrow}</p> : null}
        <h1 className="mt-1 text-[1.6rem] font-semibold leading-tight tracking-tight text-navy">{title}</h1>
        {description ? <p className="mt-1.5 max-w-3xl text-sm text-slateblue/80">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

const STAT_TONES = {
  navy: { bar: "bg-navy", icon: "bg-navy/5 text-navy", value: "text-navy" },
  teal: { bar: "bg-teal", icon: "bg-teal/10 text-teal", value: "text-teal" },
  orange: { bar: "bg-emergency", icon: "bg-orange-50 text-emergency", value: "text-emergency" },
  red: { bar: "bg-critical", icon: "bg-critical/10 text-critical", value: "text-critical" },
  slate: { bar: "bg-slateblue", icon: "bg-slateblue/10 text-slateblue", value: "text-slateblue" },
} as const;

export function StatCard({
  label,
  value,
  hint,
  tone = "navy",
  icon,
  href,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  tone?: keyof typeof STAT_TONES;
  icon?: ReactNode;
  href?: string;
}) {
  const styles = STAT_TONES[tone];
  const body = (
    <div className="card relative overflow-hidden p-4">
      <span className={cn("absolute inset-y-0 left-0 w-1", styles.bar)} />
      <div className="flex items-start justify-between gap-2">
        <p className="label-xs">{label}</p>
        {icon ? <span className={cn("grid h-7 w-7 place-items-center rounded-md", styles.icon)}>{icon}</span> : null}
      </div>
      <p className={cn("mt-2 text-2xl font-semibold tabular-nums tracking-tight", styles.value)}>{value}</p>
      {hint ? <p className="mt-1 text-[0.7rem] leading-snug text-slateblue/65">{hint}</p> : null}
    </div>
  );
  return href ? (
    <Link href={href} className="block transition-transform hover:-translate-y-0.5">
      {body}
    </Link>
  ) : (
    body
  );
}

export function Badge({ children, tone = "slate", className }: { children: ReactNode; tone?: "slate" | "teal" | "orange" | "red" | "navy" | "amber" | "sky"; className?: string }) {
  const tones: Record<string, string> = {
    slate: "bg-slate-100 text-slateblue ring-slate-200",
    teal: "bg-teal/10 text-teal ring-teal/25",
    orange: "bg-orange-50 text-emergency ring-orange-200",
    red: "bg-critical/10 text-critical ring-critical/25",
    navy: "bg-navy/5 text-navy ring-navy/15",
    amber: "bg-amber-50 text-amber-700 ring-amber-200",
    sky: "bg-sky-50 text-sky-700 ring-sky-200",
  };
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[0.65rem] font-semibold uppercase tracking-wide ring-1 ring-inset", tones[tone], className)}>
      {children}
    </span>
  );
}

export function StatusBadge({ status }: { status: IncidentStatus }) {
  return <span className={cn("inline-flex items-center rounded-full px-2 py-0.5 text-[0.65rem] font-semibold uppercase tracking-wide ring-1 ring-inset", STATUS_TONE[status])}>{STATUS_LABEL[status]}</span>;
}

export function PriorityBadge({ priority, label }: { priority: Priority; label?: string }) {
  return <span className={cn("inline-flex items-center rounded-full px-2 py-0.5 text-[0.65rem] font-semibold uppercase tracking-wide ring-1 ring-inset", PRIORITY_TONE[priority])}>{label ?? priority}</span>;
}

export function AlertBadge({ severity }: { severity: AlertSeverity }) {
  return <span className={cn("inline-flex items-center rounded-full px-2 py-0.5 text-[0.65rem] font-semibold uppercase tracking-wide ring-1 ring-inset", ALERT_TONE[severity])}>{severity}</span>;
}

export function Flash({ message, error, notice }: { message?: string; error?: string; notice?: string }) {
  if (!message && !error && !notice) return null;
  const tone = error
    ? "border-critical/25 bg-critical/5 text-critical"
    : notice
      ? "border-slateblue/15 bg-white text-slateblue"
      : "border-teal/25 bg-teal/5 text-teal";
  const Icon = error ? XCircle : notice ? Info : CheckCircle2;
  return (
    <div className={cn("fade-up flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm", tone)} role="status">
      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <p className="font-medium leading-snug">{error ?? message ?? notice}</p>
    </div>
  );
}

export function Field({
  label,
  htmlFor,
  error,
  hint,
  children,
  className,
}: {
  label: string;
  htmlFor?: string;
  error?: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={htmlFor} className="block text-xs font-semibold text-slateblue">
        {label}
      </label>
      {children}
      {hint && !error ? <p className="text-[0.7rem] text-slateblue/60">{hint}</p> : null}
      {error ? <p className="flex items-center gap-1 text-[0.7rem] font-medium text-critical"><AlertTriangle className="h-3 w-3" />{error}</p> : null}
    </div>
  );
}

export function EmptyState({ title, description, action, icon }: { title: string; description?: string; action?: { href: string; label: string }; icon?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
      {icon ? <div className="grid h-11 w-11 place-items-center rounded-full bg-canvas text-slateblue/70">{icon}</div> : null}
      <p className="text-sm font-semibold text-navy">{title}</p>
      {description ? <p className="max-w-sm text-xs text-slateblue/70">{description}</p> : null}
      {action ? (
        <Link href={action.href} className="btn btn-ghost mt-2">
          {action.label} <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      ) : null}
    </div>
  );
}

export function Table({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className="overflow-x-auto">
      <table className={cn("w-full min-w-[640px] border-collapse text-left text-sm", className)}>{children}</table>
    </div>
  );
}

export function Th({ children, className }: { children?: ReactNode; className?: string }) {
  return (
    <th className={cn("whitespace-nowrap border-b border-line bg-canvas/70 px-4 py-2.5 text-[0.65rem] font-semibold uppercase tracking-wider text-slateblue/70", className)}>
      {children}
    </th>
  );
}

export function Td({ children, className }: { children?: ReactNode; className?: string }) {
  return <td className={cn("border-b border-line/70 px-4 py-3 align-middle text-[0.8rem] text-slateblue", className)}>{children}</td>;
}

export function Progress({ value, max, tone = "teal" }: { value: number; max: number; tone?: "teal" | "orange" | "red" | "navy" }) {
  const percent = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  const tones = { teal: "bg-teal", orange: "bg-emergency", red: "bg-critical", navy: "bg-navy" };
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
      <div className={cn("h-full rounded-full", tones[tone])} style={{ width: `${percent}%` }} />
    </div>
  );
}

export function Avatar({ name, tone = "navy", size = "md" }: { name: string; tone?: "navy" | "teal" | "orange"; size?: "sm" | "md" | "lg" }) {
  const initials = name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
  const tones = { navy: "bg-navy text-white", teal: "bg-teal/15 text-teal", orange: "bg-orange-50 text-emergency" };
  const sizes = { sm: "h-7 w-7 text-[0.6rem]", md: "h-9 w-9 text-xs", lg: "h-12 w-12 text-sm" };
  return <span className={cn("grid shrink-0 place-items-center rounded-full font-semibold", tones[tone], sizes[size])}>{initials}</span>;
}

export function KeyValue({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="label-xs">{label}</dt>
      <dd className="mt-1 text-sm font-medium text-navy">{children}</dd>
    </div>
  );
}

export function SimulatedTag({ children }: { children?: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-md border border-dashed border-slateblue/25 bg-canvas px-1.5 py-0.5 text-[0.6rem] font-semibold uppercase tracking-wider text-slateblue/70">
      {children ?? "Simulated / demo data"}
    </span>
  );
}
