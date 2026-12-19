import { eq } from "drizzle-orm";
import { Radio, ShieldCheck } from "lucide-react";
import { db } from "@/db";
import { tasks, teams } from "@/db/schema";
import { setAvailability } from "@/app/actions/official";
import { ChangePasswordForm, ProfileForm, ProfileHeader } from "@/components/profile-forms";
import { Badge, Card, CardHeader, Flash, PageHeader, SimulatedTag } from "@/components/ui";
import { SubmitButton } from "@/components/form";
import { requireUser } from "@/lib/auth";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function OfficialProfilePage({ searchParams }: { searchParams: Promise<{ msg?: string; error?: string }> }) {
  const user = await requireUser(["official"]);
  const params = await searchParams;
  const [teamRows, myTasks] = await Promise.all([
    user.teamId ? db.select().from(teams).where(eq(teams.id, user.teamId)).limit(1) : Promise.resolve([]),
    db.select().from(tasks).where(eq(tasks.assigneeId, user.id)),
  ]);
  const team = teamRows[0];

  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Profile & availability" title="Your operational profile" description="Update contact details, availability and password. Availability is visible to the district control room." />
      <Flash message={params.msg} error={params.error} />
      <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
        <div className="space-y-4">
          <Card>
            <CardHeader title="Contact details" subtitle="Used for dispatch coordination" />
            <div className="p-4">
              <ProfileForm fullName={user.fullName} mobile={user.mobile} location={user.location ?? ""} email={user.email} />
            </div>
          </Card>
          <Card>
            <CardHeader title="Security" subtitle="Change your account password" />
            <div className="p-4">
              <ChangePasswordForm />
            </div>
          </Card>
        </div>
        <div className="space-y-4">
          <Card className="p-4">
            <ProfileHeader name={user.fullName} email={user.email} role={`${user.designation ?? "Field official"} · ${user.officialType === "volunteer" ? "Volunteer" : "Official"}`} />
            <dl className="mt-3 grid grid-cols-2 gap-2.5 border-t border-line pt-3 text-[0.72rem]">
              <div>
                <dt className="label-xs">Department</dt>
                <dd className="mt-0.5 text-navy">{user.department ?? "—"}</dd>
              </div>
              <div>
                <dt className="label-xs">Employee ID</dt>
                <dd className="mt-0.5 font-mono text-navy">{user.employeeId ?? "—"}</dd>
              </div>
              <div>
                <dt className="label-xs">Account status</dt>
                <dd className="mt-0.5"><Badge tone="teal">{user.status}</Badge></dd>
              </div>
              <div>
                <dt className="label-xs">Approved on</dt>
                <dd className="mt-0.5 text-navy">{formatDate(user.createdAt)}</dd>
              </div>
              <div>
                <dt className="label-xs">Team</dt>
                <dd className="mt-0.5 text-navy">{team?.name ?? "Unassigned"}</dd>
              </div>
              <div>
                <dt className="label-xs">Tasks</dt>
                <dd className="mt-0.5 text-navy">{myTasks.length} assigned</dd>
              </div>
            </dl>
          </Card>

          <Card>
            <CardHeader title="Availability" subtitle="Visible to dispatchers" icon={<Radio className="h-4 w-4" />} />
            <form action={setAvailability} className="space-y-2 p-4">
              <select name="availability" defaultValue={user.availability ?? "AVAILABLE"} className="field" aria-label="Availability status">
                <option value="AVAILABLE">Available for deployment</option>
                <option value="ON_DUTY">On duty</option>
                <option value="OFF_DUTY">Off duty</option>
              </select>
              <SubmitButton pendingLabel="Updating…" className="btn btn-primary w-full !py-2 !text-xs">
                Update availability
              </SubmitButton>
              <p className="text-[0.66rem] leading-relaxed text-slateblue/55">Only approved officials can hold an availability status. Pending accounts cannot sign in at all.</p>
            </form>
          </Card>

          <Card className="p-4">
            <p className="flex items-center gap-1.5 text-sm font-semibold text-navy">
              <ShieldCheck className="h-4 w-4 text-teal" /> Access scope
            </p>
            <ul className="mt-2 space-y-1.5 text-[0.72rem] leading-relaxed text-slateblue/70">
              <li>• You can only view incidents assigned to {team?.name ?? "your team"}.</li>
              <li>• Citizens&apos; contact details are visible only while the incident is active.</li>
              <li>• Authority-only modules (verification, allocation approval, audit) are not available to this role.</li>
            </ul>
            <div className="mt-2">
              <SimulatedTag>Role-based access enforced server-side</SimulatedTag>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
