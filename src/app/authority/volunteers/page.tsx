import { desc, eq } from "drizzle-orm";
import { Heart, ShieldCheck, Users } from "lucide-react";
import { db } from "@/db";
import { tasks, teams, users } from "@/db/schema";
import { reviewUser } from "@/app/actions/authority";
import { Badge, Card, CardHeader, Flash, PageHeader, SimulatedTag } from "@/components/ui";
import { SubmitButton } from "@/components/form";
import { requireUser } from "@/lib/auth";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AuthorityVolunteersPage({ searchParams }: { searchParams: Promise<{ msg?: string; error?: string }> }) {
  await requireUser(["authority"]);
  const params = await searchParams;
  const [staff, teamRows, allTasks] = await Promise.all([
    db.select().from(users).where(eq(users.role, "official")).orderBy(desc(users.createdAt)),
    db.select().from(teams),
    db.select().from(tasks),
  ]);
  const volunteers = staff.filter((member) => member.officialType === "volunteer");
  const pending = volunteers.filter((member) => member.status === "pending");
  const active = volunteers.filter((member) => member.status === "active");

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Volunteer management"
        title="Volunteer corps"
        description="Approved volunteers and pending access requests. Volunteers can only see and update the tasks assigned to them."
        actions={
          <div className="flex gap-2">
            <Badge tone="teal">{active.length} active</Badge>
            <Badge tone={pending.length ? "orange" : "slate"}>{pending.length} pending</Badge>
          </div>
        }
      />
      <Flash message={params.msg} error={params.error} />

      {pending.length ? (
        <Card className="border-orange-200">
          <CardHeader title="Pending access requests" subtitle="Approve only after verifying the volunteer ID" icon={<ShieldCheck className="h-4 w-4" />} />
          <div className="divide-y divide-line">
            {pending.map((member) => (
              <div key={member.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                <div>
                  <p className="text-[0.82rem] font-semibold text-navy">{member.fullName}</p>
                  <p className="text-[0.68rem] text-slateblue/60">
                    {member.department ?? "—"} · ID {member.employeeId ?? "—"} · {member.mobile}
                  </p>
                  <p className="text-[0.62rem] text-slateblue/45">Requested {formatDate(member.createdAt)}</p>
                </div>
                <form action={reviewUser} className="flex items-center gap-1.5">
                  <input type="hidden" name="userId" value={member.id} />
                  <input type="hidden" name="decision" value="APPROVE" />
                  <select name="teamId" defaultValue={teamRows[0]?.id} className="field !w-40 !py-1 !text-[0.68rem]" aria-label="Assign team">
                    {teamRows.map((team) => (
                      <option key={team.id} value={team.id}>
                        {team.name}
                      </option>
                    ))}
                  </select>
                  <SubmitButton pendingLabel="Approving…" className="btn btn-teal !py-1 !text-[0.68rem]">
                    Approve
                  </SubmitButton>
                </form>
              </div>
            ))}
          </div>
        </Card>
      ) : null}

      <Card>
        <CardHeader title="Volunteer roster" subtitle="Task load and availability" icon={<Heart className="h-4 w-4" />} />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left text-sm">
            <thead>
              <tr>
                {["Volunteer", "Team", "Availability", "Open tasks", "Completed", "Status", "Joined", "Actions"].map((heading) => (
                  <th key={heading} className="whitespace-nowrap border-b border-line bg-canvas/70 px-3 py-2 text-[0.62rem] font-semibold uppercase tracking-wider text-slateblue/70">
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {volunteers.map((member) => {
                const mine = allTasks.filter((task) => task.assigneeId === member.id);
                const open = mine.filter((task) => task.status !== "DONE").length;
                const done = mine.filter((task) => task.status === "DONE").length;
                const team = teamRows.find((row) => row.id === member.teamId);
                return (
                  <tr key={member.id} className="hover:bg-canvas/60">
                    <td className="border-b border-line/70 px-3 py-2">
                      <p className="text-[0.76rem] font-semibold text-navy">{member.fullName}</p>
                      <p className="text-[0.64rem] text-slateblue/50">{member.email}</p>
                    </td>
                    <td className="border-b border-line/70 px-3 py-2 text-[0.7rem]">{team?.name ?? "Unassigned"}</td>
                    <td className="border-b border-line/70 px-3 py-2">
                      <Badge tone={member.availability === "ON_DUTY" ? "teal" : member.availability === "OFF_DUTY" ? "slate" : "amber"}>{member.availability ?? "AVAILABLE"}</Badge>
                    </td>
                    <td className="border-b border-line/70 px-3 py-2 text-[0.72rem] font-medium text-navy">{open}</td>
                    <td className="border-b border-line/70 px-3 py-2 text-[0.72rem]">{done}</td>
                    <td className="border-b border-line/70 px-3 py-2"><Badge tone={member.status === "active" ? "teal" : member.status === "pending" ? "amber" : "red"}>{member.status}</Badge></td>
                    <td className="whitespace-nowrap border-b border-line/70 px-3 py-2 text-[0.66rem]">{formatDate(member.createdAt)}</td>
                    <td className="border-b border-line/70 px-3 py-2">
                      <form action={reviewUser} className="flex gap-1">
                        <input type="hidden" name="userId" value={member.id} />
                        <input type="hidden" name="decision" value={member.status === "suspended" ? "REACTIVATE" : "SUSPEND"} />
                        <SubmitButton pendingLabel="…" className="btn btn-ghost !px-2 !py-0.5 !text-[0.62rem]">
                          {member.status === "suspended" ? "Reactivate" : "Suspend"}
                        </SubmitButton>
                      </form>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <Card className="p-4">
        <p className="flex items-center gap-1.5 text-sm font-semibold text-navy">
          <Users className="h-4 w-4 text-teal" /> Volunteer permissions
        </p>
        <ul className="mt-1.5 space-y-1 text-[0.72rem] leading-relaxed text-slateblue/70">
          <li>• Volunteers sign in through the officials portal with a role of “volunteer”.</li>
          <li>• They may update only the tasks assigned to them and view their team&apos;s incidents.</li>
          <li>• They cannot verify reports, approve allocations, publish alerts or manage users.</li>
          <li>• Suspending a volunteer blocks sign-in immediately without deleting their history.</li>
        </ul>
        <div className="mt-2">
          <SimulatedTag>Demo volunteer accounts are labelled in the walkthrough</SimulatedTag>
        </div>
      </Card>
    </div>
  );
}
