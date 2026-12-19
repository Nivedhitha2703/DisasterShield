import { desc, eq, or, and, isNull } from "drizzle-orm";
import { Bell, CheckCheck, Info, TriangleAlert } from "lucide-react";
import { db } from "@/db";
import { notifications } from "@/db/schema";
import { markNotificationsRead } from "@/app/actions/account";
import { Badge, Card, EmptyState, Flash, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { timeAgo } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function CitizenNotificationsPage({ searchParams }: { searchParams: Promise<{ msg?: string; error?: string }> }) {
  const user = await requireUser(["citizen"]);
  const params = await searchParams;
  const rows = await db
    .select()
    .from(notifications)
    .where(or(eq(notifications.userId, user.id), and(isNull(notifications.userId), eq(notifications.audienceRole, "citizen"))))
    .orderBy(desc(notifications.createdAt));
  const unread = rows.filter((row) => !row.isRead).length;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Notifications"
        title="Your notification centre"
        description="Status changes on your reports and district-wide broadcasts."
        actions={
          <div className="flex items-center gap-2">
            <Badge tone={unread ? "orange" : "teal"}>{unread} unread</Badge>
            <form action={markNotificationsRead}>
              <button type="submit" className="btn btn-ghost">
                <CheckCheck className="h-3.5 w-3.5" /> Mark all read
              </button>
            </form>
          </div>
        }
      />
      <Flash message={params.msg} error={params.error} />

      <Card>
        {rows.length === 0 ? (
          <EmptyState title="No notifications" description="You will be notified whenever your incident status changes." icon={<Bell className="h-5 w-5" />} />
        ) : (
          <div className="divide-y divide-line">
            {rows.map((note) => (
              <div key={note.id} className={`flex gap-3 px-4 py-3 ${note.isRead ? "" : "bg-teal/[0.03]"}`}>
                <span
                  className={`mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg ${
                    note.kind === "success" ? "bg-teal/10 text-teal" : note.kind === "error" ? "bg-critical/10 text-critical" : note.kind === "warning" ? "bg-orange-50 text-emergency" : "bg-navy/[0.05] text-slateblue"
                  }`}
                >
                  {note.kind === "error" || note.kind === "warning" ? <TriangleAlert className="h-4 w-4" /> : <Info className="h-4 w-4" />}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-[0.82rem] font-semibold text-navy">{note.title}</p>
                    {note.isRead ? null : <span className="rounded-full bg-teal px-1.5 py-0.5 text-[0.55rem] font-bold uppercase tracking-wider text-white">New</span>}
                    <span className="ml-auto text-[0.62rem] text-slateblue/45">{timeAgo(note.createdAt)}</span>
                  </div>
                  <p className="mt-0.5 text-[0.76rem] leading-relaxed text-slateblue/75">{note.body}</p>
                  {note.incidentId ? (
                    <p className="mt-1 font-mono text-[0.62rem] text-slateblue/45">Linked incident record #{note.incidentId}</p>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
