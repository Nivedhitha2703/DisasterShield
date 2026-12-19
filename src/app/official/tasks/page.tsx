import { desc, eq } from "drizzle-orm";
import { CheckCheck, ClipboardList, Clock, Users } from "lucide-react";
import { db } from "@/db";
import { tasks, users } from "@/db/schema";
import { updateTask, updateVolunteerTaskByOfficial } from "@/app/actions/official";
import { Badge, Card, CardHeader, EmptyState, Flash, PageHeader, SimulatedTag } from "@/components/ui";
import { SubmitButton } from "@/components/form";
import { requireUser } from "@/lib/auth";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function OfficialTasksPage({ searchParams }: { searchParams: Promise<{ msg?: string; error?: string }> }) {
  const user = await requireUser(["official"]);
  const params = await searchParams;
  const [myTasks, teamTasks, teamMembers] = await Promise.all([
    db.select().from(tasks).where(eq(tasks.assigneeId, user.id)).orderBy(desc(tasks.updatedAt)),
    user.teamId
      ? db
          .select()
          .from(tasks)
          .where(eq(tasks.assigneeId, user.id))
          .orderBy(desc(tasks.updatedAt))
      : Promise.resolve([]),
    db.select({ id: users.id, fullName: users.fullName, officialType: users.officialType }).from(users).where(eq(users.role, "official")),
  ]);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="My tasks"
        title="Task coordination"
        description="Update your own tasks as the operation progresses. Volunteers can only modify tasks assigned to them."
        actions={<SimulatedTag>Assignment-scoped permissions</SimulatedTag>}
      />
      <Flash message={params.msg} error={params.error} />

      <div className="grid gap-4 xl:grid-cols-[1.35fr_1fr]">
        <Card>
          <CardHeader title="Assigned to me" subtitle={`${myTasks.filter((task) => task.status !== "DONE").length} open`} icon={<ClipboardList className="h-4 w-4" />} />
          {myTasks.length === 0 ? (
            <EmptyState title="No tasks assigned" description="Task assignments from your team lead will appear here." icon={<CheckCheck className="h-5 w-5" />} />
          ) : (
            <div className="divide-y divide-line">
              {myTasks.map((task) => (
                <div key={task.id} className="px-4 py-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-[0.82rem] font-semibold text-navy">{task.title}</p>
                      <p className="mt-0.5 text-[0.66rem] text-slateblue/55">
                        Incident #{task.incidentId} · updated {formatDate(task.updatedAt)}
                      </p>
                    </div>
                    <Badge tone={task.status === "DONE" ? "teal" : task.status === "IN_PROGRESS" ? "orange" : "slate"}>{task.status.replace("_", " ")}</Badge>
                  </div>
                  {task.notes ? <p className="mt-1 text-[0.7rem] leading-relaxed text-slateblue/65">{task.notes}</p> : null}
                  <form action={updateTask} className="mt-2 flex flex-wrap items-end gap-2">
                    <input type="hidden" name="taskId" value={task.id} />
                    <select name="status" defaultValue={task.status} className="field !w-40 !py-1.5 !text-xs" aria-label={`Status for ${task.title}`}>
                      <option value="OPEN">Open</option>
                      <option value="IN_PROGRESS">In progress</option>
                      <option value="DONE">Done</option>
                    </select>
                    <input name="notes" placeholder="Progress note" className="field !flex-1 !py-1.5 !text-xs" defaultValue={task.notes ?? ""} aria-label={`Notes for ${task.title}`} />
                    <SubmitButton pendingLabel="Saving…" className="btn btn-primary !py-1.5 !text-[0.7rem]">
                      Update
                    </SubmitButton>
                  </form>
                </div>
              ))}
            </div>
          )}
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader title="Reassign a task" subtitle="Field officials can coordinate volunteers" icon={<Users className="h-4 w-4" />} />
            <div className="space-y-2 p-4">
              {teamTasks.length === 0 ? (
                <p className="text-[0.74rem] text-slateblue/60">No tasks available to reassign.</p>
              ) : (
                <form action={updateVolunteerTaskByOfficial} className="space-y-2">
                  <select name="taskId" className="field !py-1.5 !text-xs" aria-label="Select task">
                    {teamTasks.map((task) => (
                      <option key={task.id} value={task.id}>
                        {task.title}
                      </option>
                    ))}
                  </select>
                  <select name="assigneeId" className="field !py-1.5 !text-xs" aria-label="Select team member">
                    {teamMembers.map((member) => (
                      <option key={member.id} value={member.id}>
                        {member.fullName} ({member.officialType === "volunteer" ? "volunteer" : "official"})
                      </option>
                    ))}
                  </select>
                  <SubmitButton pendingLabel="Reassigning…" className="btn btn-ghost w-full !py-1.5 !text-[0.72rem]">
                    Reassign task
                  </SubmitButton>
                </form>
              )}
            </div>
          </Card>

          <Card className="p-4">
            <p className="flex items-center gap-1.5 text-sm font-semibold text-navy">
              <Clock className="h-4 w-4 text-teal" /> Permission model
            </p>
            <ul className="mt-2 space-y-1.5 text-[0.72rem] leading-relaxed text-slateblue/70">
              <li>• Volunteers may only update tasks where they are the assignee.</li>
              <li>• Field officials may reassign tasks within their team.</li>
              <li>• Every task change writes an audit entry with your identity.</li>
              <li>• Task notes are visible to the team lead and district authority.</li>
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}
