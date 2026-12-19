"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AlertTriangle,
  Bell,
  Box,
  ChartNoAxesColumn,
  CheckCheck,
  ChevronRight,
  FileText,
  Heart,
  Home,
  LifeBuoy,
  LogOut,
  Map,
  Menu,
  Radar,
  ScrollText,
  Search,
  Shield,
  ShieldCheck,
  Siren,
  Sparkles,
  Tent,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { signOut } from "@/app/actions/auth";
import { cn } from "@/lib/utils";
import type { NavGroup } from "@/lib/nav";

const ICONS: Record<string, LucideIcon> = {
  home: Home,
  sos: Siren,
  file: FileText,
  route: Map,
  tent: Tent,
  alert: AlertTriangle,
  shield: Shield,
  sparkles: Sparkles,
  bell: Bell,
  user: ShieldCheck,
  checklist: CheckCheck,
  box: Box,
  map: Map,
  chart: ChartNoAxesColumn,
  users: Users,
  heart: Heart,
  radar: Radar,
  scroll: ScrollText,
  lifebuoy: LifeBuoy,
};

const ROLE_META = {
  citizen: { label: "Citizen Portal", short: "Citizen", accent: "bg-teal" },
  official: { label: "Officials Portal", short: "Field Official", accent: "bg-emergency" },
  authority: { label: "Authorities Portal", short: "Authority", accent: "bg-critical" },
} as const;

export type ShellNotification = { id: number; title: string; body: string; createdAt: string; kind: string };

export function PortalShell({
  role,
  user,
  nav,
  counts,
  notifications,
  children,
}: {
  role: "citizen" | "official" | "authority";
  user: { fullName: string; email: string; designation: string | null; department: string | null; availability?: string | null };
  nav: NavGroup[];
  counts: Record<string, number>;
  notifications: ShellNotification[];
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const meta = ROLE_META[role];
  const initials = user.fullName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  useEffect(() => {
    setOpen(false);
    setBellOpen(false);
  }, [pathname]);

  const sidebar = (
    <div className="flex h-full flex-col bg-navy text-white">
      <div className="flex items-center justify-between gap-2 px-5 pb-5 pt-5">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-emergency text-navy">
            <ShieldCheck className="h-5 w-5" strokeWidth={2.4} />
          </span>
          <span>
            <span className="block text-[0.82rem] font-semibold leading-tight tracking-[0.02em]">DISASTERSHIELD</span>
            <span className="block text-[0.6rem] font-medium uppercase tracking-[0.14em] text-white/45">{meta.label}</span>
          </span>
        </Link>
        <button type="button" onClick={() => setOpen(false)} className="rounded-md p-1 text-white/60 hover:bg-white/10 lg:hidden" aria-label="Close navigation">
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="mx-4 mb-4 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2">
        <p className="text-[0.58rem] font-semibold uppercase tracking-[0.12em] text-white/40">Signed in as</p>
        <p className="mt-0.5 truncate text-xs font-semibold text-white">{user.fullName}</p>
        <p className="truncate text-[0.62rem] text-white/50">{user.designation ?? user.email}</p>
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-3 pb-6">
        {nav.map((group) => (
          <div key={group.title}>
            <p className="px-2 pb-1.5 text-[0.58rem] font-semibold uppercase tracking-[0.14em] text-white/35">{group.title}</p>
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = ICONS[item.icon] ?? ShieldCheck;
                const active = pathname === item.href || (item.href !== `/authority` && pathname.startsWith(`${item.href}/`)) || (item.href === "/authority" && pathname === "/authority");
                const badge = item.badgeKey ? counts[item.badgeKey] ?? 0 : 0;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className={cn(
                        "group flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[0.78rem] font-medium transition",
                        active ? "bg-white/[0.12] text-white shadow-inner" : "text-white/65 hover:bg-white/[0.07] hover:text-white",
                      )}
                    >
                      <Icon className={cn("h-4 w-4 shrink-0", active ? "text-emergency" : "text-white/45 group-hover:text-white/80")} />
                      <span className="flex-1 truncate">{item.label}</span>
                      {badge > 0 ? (
                        <span className="rounded-full bg-emergency px-1.5 py-0.5 text-[0.58rem] font-bold text-navy">{badge > 99 ? "99+" : badge}</span>
                      ) : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-white/10 p-3">
        <div className="rounded-lg bg-white/[0.04] px-3 py-2.5">
          <div className="flex items-center gap-1.5 text-[0.62rem] font-semibold text-teal">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-teal opacity-70" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-teal" />
            </span>
            Systems operational
          </div>
          <p className="mt-1 text-[0.6rem] leading-relaxed text-white/40">Prepared for disasters. Connected for response.</p>
        </div>
        <form action={signOut} className="mt-2">
          <button type="submit" className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-[0.75rem] font-medium text-white/60 transition hover:bg-white/10 hover:text-white">
            <LogOut className="h-4 w-4" /> Secure sign out
          </button>
        </form>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen lg:flex">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[248px] lg:block">{sidebar}</aside>
      {open ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-navy/50 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-[272px] shadow-2xl">{sidebar}</div>
        </div>
      ) : null}

      <div className="flex min-h-screen w-full flex-col lg:pl-[248px]">
        <header className="sticky top-0 z-30 border-b border-line bg-white/85 backdrop-blur">
          <div className="flex items-center gap-3 px-4 py-2.5 sm:px-6">
            <button type="button" onClick={() => setOpen(true)} className="rounded-md border border-line p-1.5 text-slateblue lg:hidden" aria-label="Open navigation">
              <Menu className="h-4 w-4" />
            </button>
            <div className="hidden min-w-0 flex-1 items-center gap-2 sm:flex">
              <span className={cn("rounded-md px-2 py-1 text-[0.6rem] font-bold uppercase tracking-wider text-white", meta.accent)}>{meta.short}</span>
              <form action={role === "authority" ? "/authority/incidents" : role === "official" ? "/official/incidents" : "/citizen/reports"} className="relative max-w-sm flex-1">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slateblue/40" />
                <input
                  name="q"
                  placeholder={role === "citizen" ? "Search my reports…" : "Search incidents, IDs, locations…"}
                  className="field !py-1.5 !pl-8 !text-xs"
                  aria-label="Search records"
                />
              </form>
            </div>
            <div className="ml-auto flex items-center gap-2">
              <span className="hidden items-center gap-1.5 rounded-full border border-teal/25 bg-teal/5 px-2.5 py-1 text-[0.62rem] font-semibold text-teal md:flex">
                <span className="h-1.5 w-1.5 rounded-full bg-teal" /> Live operations
              </span>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setBellOpen((value) => !value)}
                  className="relative rounded-md border border-line p-1.5 text-slateblue hover:bg-canvas"
                  aria-label="Notifications"
                >
                  <Bell className="h-4 w-4" />
                  {counts.notifications > 0 ? (
                    <span className="absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-critical px-1 text-[0.55rem] font-bold text-white">
                      {counts.notifications}
                    </span>
                  ) : null}
                </button>
                {bellOpen ? (
                  <div className="absolute right-0 top-11 z-40 w-[320px] overflow-hidden rounded-xl border border-line bg-white shadow-xl">
                    <div className="flex items-center justify-between border-b border-line px-3 py-2">
                      <p className="text-xs font-semibold text-navy">Notifications</p>
                      <Link href={`/${role}/notifications`} className="text-[0.65rem] font-semibold text-teal hover:underline">
                        View all
                      </Link>
                    </div>
                    <ul className="max-h-80 divide-y divide-line overflow-y-auto">
                      {notifications.length === 0 ? (
                        <li className="px-3 py-6 text-center text-xs text-slateblue/60">No notifications yet.</li>
                      ) : (
                        notifications.slice(0, 6).map((note) => (
                          <li key={note.id} className="px-3 py-2.5">
                            <p className="text-[0.72rem] font-semibold text-navy">{note.title}</p>
                            <p className="mt-0.5 line-clamp-2 text-[0.68rem] leading-snug text-slateblue/70">{note.body}</p>
                            <p className="mt-1 text-[0.6rem] text-slateblue/45">{new Date(note.createdAt).toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}</p>
                          </li>
                        ))
                      )}
                    </ul>
                  </div>
                ) : null}
              </div>
              <div className="flex items-center gap-2 rounded-lg border border-line px-2 py-1">
                <span className={cn("grid h-7 w-7 place-items-center rounded-full text-[0.65rem] font-bold text-white", meta.accent)}>{initials}</span>
                <span className="hidden leading-tight md:block">
                  <span className="block max-w-[140px] truncate text-[0.72rem] font-semibold text-navy">{user.fullName}</span>
                  <span className="block text-[0.58rem] uppercase tracking-wider text-slateblue/50">{user.availability ?? meta.short}</span>
                </span>
              </div>
            </div>
          </div>
        </header>
        <main className="flex-1 px-4 py-5 sm:px-6 sm:py-6">{children}</main>
        <footer className="border-t border-line px-4 py-3 text-[0.65rem] text-slateblue/50 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>DISASTERSHIELD · Prepared for Disasters. Connected for Response.</span>
            <span className="inline-flex items-center gap-1">
              <ChevronRight className="h-3 w-3" /> Records are live database entries · demonstration data is labelled
            </span>
          </div>
        </footer>
      </div>
    </div>
  );
}
