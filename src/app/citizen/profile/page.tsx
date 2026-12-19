import { Badge, Card, CardHeader, PageHeader } from "@/components/ui";
import { ChangePasswordForm, ProfileForm, ProfileHeader } from "@/components/profile-forms";
import { requireUser } from "@/lib/auth";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function CitizenProfilePage() {
  const user = await requireUser(["citizen"]);
  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Profile" title="Your account" description="Keep your contact details current so responders can reach you. Email addresses are fixed once registered." />
      <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
        <div className="space-y-4">
          <Card>
            <CardHeader title="Contact details" subtitle="Used for incident follow-up calls" />
            <div className="p-4">
              <ProfileForm fullName={user.fullName} mobile={user.mobile} location={user.location ?? ""} email={user.email} />
            </div>
          </Card>
          <Card>
            <CardHeader title="Security" subtitle="Passwords are stored as salted scrypt hashes" />
            <div className="p-4">
              <ChangePasswordForm />
            </div>
          </Card>
        </div>
        <div className="space-y-4">
          <Card className="p-4">
            <ProfileHeader name={user.fullName} email={user.email} role="Citizen account" />
            <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-line pt-3 text-[0.72rem]">
              <div>
                <dt className="label-xs">Status</dt>
                <dd className="mt-0.5">
                  <Badge tone="teal">{user.status}</Badge>
                </dd>
              </div>
              <div>
                <dt className="label-xs">Member since</dt>
                <dd className="mt-0.5 text-navy">{formatDate(user.createdAt)}</dd>
              </div>
              <div>
                <dt className="label-xs">Role</dt>
                <dd className="mt-0.5 capitalize text-navy">{user.role}</dd>
              </div>
              <div>
                <dt className="label-xs">Location</dt>
                <dd className="mt-0.5 text-navy">{user.location ?? "—"}</dd>
              </div>
            </dl>
          </Card>
          <Card className="p-4">
            <p className="text-sm font-semibold text-navy">Session security</p>
            <ul className="mt-2 space-y-1.5 text-[0.72rem] leading-relaxed text-slateblue/70">
              <li>• Sessions are HTTP-only cookies that expire after 14 days or on sign out.</li>
              <li>• Only the citizen dashboard is available to this role.</li>
              <li>• Sign out from the sidebar to invalidate the session server-side.</li>
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}
