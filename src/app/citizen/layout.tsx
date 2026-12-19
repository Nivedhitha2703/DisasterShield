import type { ReactNode } from "react";
import { PortalShell } from "@/components/portal-shell";
import { requireUser } from "@/lib/auth";
import { navCounts, notificationsFor } from "@/lib/data";
import { NAV } from "@/lib/nav";

export const dynamic = "force-dynamic";

export default async function CitizenLayout({ children }: { children: ReactNode }) {
  const user = await requireUser(["citizen"]);
  const [counts, notes] = await Promise.all([navCounts(user), notificationsFor(user.id, "citizen", 6)]);
  return (
    <PortalShell
      role="citizen"
      user={{
        fullName: user.fullName,
        email: user.email,
        designation: user.location,
        department: user.department,
      }}
      nav={NAV.citizen}
      counts={counts}
      notifications={notes.map((note) => ({
        id: note.id,
        title: note.title,
        body: note.body,
        createdAt: note.createdAt.toISOString(),
        kind: note.kind,
      }))}
    >
      {children}
    </PortalShell>
  );
}
