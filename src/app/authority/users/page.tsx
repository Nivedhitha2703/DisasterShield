import { desc, eq } from "drizzle-orm";
import { KeyRound, ShieldCheck, UserCog, Users } from "lucide-react";
import { db } from "@/db";
import { teams, users } from "@/db/schema";
import { resetUserPassword, reviewUser } from "@/app/actions/authority";
import { AuthorityAccountForm } from "@/components/authority-account-form";
import { Badge, Card, CardHeader, Flash, PageHeader, SimulatedTag } from "@/components/ui";
import { SubmitButton } from "@/components/form";
import { requireUser } from "@/lib/auth";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AuthorityUsersPage({ searchParams }: { searchParams: Promise<{ msg?: string; error?: string }> }) {
  const actor = await requireUser(["authority"]);
  const params = await searchParams;
  const [rows, teamRows] = await Promise.all([
    db.select().from(users).orderBy(desc(users.createdAt)),
    db.select().from(teams),
  ]);
  const pending = rows.filter((row) => row.status === "pending");
  const authorities = rows.filter((row) => row.role === "authority");
  const officials = rows.filter((row) => row.role === "official");
  const citizens = rows.filter((row) => row.role === "citizen");

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="User management"
        title="Accounts & access control"
        description="Approve official access requests, manage suspensions and provision authority accounts. Public administrator registration is disabled."
        actions={
          <div className="flex gap-2">
            <Badge tone={pending.length ? "orange" : "teal"}>{pending.length} pending</Badge>
            <Badge tone="navy">{rows.length} accounts</Badge>
          </div>
        }
      />
      <Flash message={params.msg} error={params.error} />

      {pending.length ? (
        <Card className="border-orange-200">
          <CardHeader title="Pending access requests" subtitle="Official and volunteer accounts awaiting approval" icon={<ShieldCheck className="h-4 w-4" />} />
          <div className="divide-y divide-line">
            {pending.map((user) => (
              <div key={user.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                <div>
                  <p className="text-[0.82rem] font-semibold text-navy">{user.fullName}</p>
                  <p className="text-[0.68rem] text-slateblue/60">
                    {user.officialType === "volunteer" ? "Volunteer" : "Field official"} · {user.department ?? "—"} · ID {user.employeeId ?? "—"}
                  </p>
                  <p className="text-[0.62rem] text-slateblue/45">{user.email} · {user.mobile} · requested {formatDate(user.createdAt)}</p>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <form action={reviewUser} className="flex items-center gap-1.5">
                    <input type="hidden" name="userId" value={user.id} />
                    <input type="hidden" name="decision" value="APPROVE" />
                    <select name="teamId" defaultValue={teamRows[0]?.id} className="field !w-40 !py-1 !text-[0.68rem]" aria-label="Assign team">
                      {teamRows.map((team) => (
                        <option key={team.id} value={team.id}>
                          {team.name}
                        </option>
                      ))}
                    </select>
                    <SubmitButton pendingLabel="Approving…" className="btn btn-teal !py-1 !text-[0.68rem]">
                      Approve access
                    </SubmitButton>
                  </form>
                  <form action={reviewUser} className="flex items-center gap-1">
                    <input type="hidden" name="userId" value={user.id} />
                    <input type="hidden" name="decision" value="REJECT" />
                    <input name="reason" placeholder="Rejection reason" className="field !w-36 !py-1 !text-[0.68rem]" aria-label="Rejection reason" />
                    <SubmitButton pendingLabel="…" className="btn btn-danger !py-1 !text-[0.66rem]">
                      Reject
                    </SubmitButton>
                  </form>
                </div>
              </div>
            ))}
          </div>
        </Card>
      ) : null}

      <div className="grid gap-4 xl:grid-cols-[1.55fr_1fr]">
        <div className="space-y-4">
          {[
            { title: "Authorities", data: authorities, icon: ShieldCheck },
            { title: "Officials & volunteers", data: officials, icon: Users },
            { title: "Citizens", data: citizens, icon: UserCog },
          ].map((group) => (
            <Card key={group.title}>
              <CardHeader title={group.title} subtitle={`${group.data.length} accounts`} icon={<group.icon className="h-4 w-4" />} />
              <div className="divide-y divide-line">
                {group.data.map((user) => (
                  <div key={user.id} className="px-4 py-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-[0.78rem] font-semibold text-navy">
                          {user.fullName}
                          {user.id === actor.id ? <span className="ml-1 text-[0.6rem] font-normal text-slateblue/45">(you)</span> : null}
                        </p>
                        <p className="text-[0.66rem] text-slateblue/55">
                          {user.email} · {user.designation ?? user.location ?? "—"} · joined {formatDate(user.createdAt)}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Badge tone={user.status === "active" ? "teal" : user.status === "pending" ? "amber" : user.status === "suspended" ? "slate" : "red"}>{user.status}</Badge>
                        {user.id !== actor.id && user.role !== "authority" ? (
                          <form action={reviewUser}>
                            <input type="hidden" name="userId" value={user.id} />
                            <input type="hidden" name="decision" value={user.status === "suspended" ? "REACTIVATE" : "SUSPEND"} />
                            <SubmitButton pendingLabel="…" className="btn btn-ghost !px-2 !py-0.5 !text-[0.62rem]">
                              {user.status === "suspended" ? "Reactivate" : "Suspend"}
                            </SubmitButton>
                          </form>
                        ) : null}
                      </div>
                    </div>
                    {user.role !== "authority" && user.id !== actor.id ? (
                      <form action={resetUserPassword} className="mt-1.5 flex items-center gap-1.5">
                        <input type="hidden" name="userId" value={user.id} />
                        <KeyRound className="h-3 w-3 text-slateblue/40" />
                        <input name="newPassword" placeholder="Issue temporary password" className="field !w-48 !py-0.5 !text-[0.66rem]" aria-label={`Temporary password for ${user.fullName}`} />
                        <SubmitButton pendingLabel="…" className="btn btn-ghost !px-2 !py-0.5 !text-[0.62rem]">
                          Reset
                        </SubmitButton>
                      </form>
                    ) : null}
                  </div>
                ))}
                {group.data.length === 0 ? <p className="px-4 py-4 text-[0.74rem] text-slateblue/55">No accounts in this group.</p> : null}
              </div>
            </Card>
          ))}
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader title="Provision authority access" subtitle="Internal, audited creation only" icon={<UserCog className="h-4 w-4" />} />
            <div className="p-4">
              <AuthorityAccountForm />
            </div>
          </Card>
          <Card className="p-4">
            <p className="text-sm font-semibold text-navy">Access policy</p>
            <ul className="mt-2 space-y-1.5 text-[0.72rem] leading-relaxed text-slateblue/70">
              <li>• Citizen registration is self-service and instant.</li>
              <li>• Official and volunteer registration creates a pending request.</li>
              <li>• Authority accounts are created only by an existing authority, with employee verification.</li>
              <li>• Suspension blocks sign-in immediately; records and audit history are retained.</li>
              <li>• Administrators cannot change their own access level.</li>
            </ul>
            <div className="mt-2">
              <SimulatedTag>Role-based access enforced server-side</SimulatedTag>
            </div>
          </Card>
          <Card className="p-4">
            <p className="text-sm font-semibold text-navy">Account mix</p>
            <div className="mt-2 grid grid-cols-3 gap-2 text-center">
              {[
                { label: "Citizens", value: citizens.length },
                { label: "Officials", value: officials.length },
                { label: "Authorities", value: authorities.length },
              ].map((item) => (
                <div key={item.label} className="rounded-lg bg-canvas px-2 py-2">
                  <p className="text-lg font-semibold text-navy">{item.value}</p>
                  <p className="text-[0.6rem] uppercase tracking-wider text-slateblue/50">{item.label}</p>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
