import { desc, eq } from "drizzle-orm";
import { Plus, Radio, Users } from "lucide-react";
import { db } from "@/db";
import { incidents, teams } from "@/db/schema";
import { createTeam, updateTeamStatus } from "@/app/actions/authority";
import { Badge, Card, CardHeader, Flash, PageHeader, Progress, SimulatedTag } from "@/components/ui";
import { SubmitButton } from "@/components/form";
import { requireUser } from "@/lib/auth";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AuthorityTeamsPage({ searchParams }: { searchParams: Promise<{ msg?: string; error?: string }> }) {
  await requireUser(["authority"]);
  const params = await searchParams;
  const [teamRows, assignments] = await Promise.all([
    db.select().from(teams).orderBy(teams.name),
    db.select().from(incidents).where(eq(incidents.status, "IN_PROGRESS")),
  ]);
  const deployed = teamRows.filter((team) => team.status === "DEPLOYED").length;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Rescue team management"
        title="Response teams"
        description="Registered rescue teams, their bases and deployment status. Assignment to an incident is controlled from incident management."
        actions={<Badge tone="orange">{deployed} deployed of {teamRows.length}</Badge>}
      />
      <Flash message={params.msg} error={params.error} />

      <div className="grid gap-4 xl:grid-cols-[1.5fr_1fr]">
        <Card>
          <CardHeader title="Team roster" subtitle="Status changes are audited" icon={<Users className="h-4 w-4" />} />
          <div className="grid gap-3 p-4 md:grid-cols-2">
            {teamRows.map((team) => {
              const active = assignments.filter((incident) => incident.assignedTeamId === team.id);
              return (
                <div key={team.id} className="rounded-xl border border-line bg-white p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[0.82rem] font-semibold text-navy">{team.name}</p>
                      <p className="font-mono text-[0.62rem] text-slateblue/50">{team.code} · {team.type}</p>
                    </div>
                    <Badge tone={team.status === "DEPLOYED" ? "orange" : team.status === "AVAILABLE" ? "teal" : "slate"}>{team.status}</Badge>
                  </div>
                  <dl className="mt-2 space-y-1 text-[0.7rem]">
                    <div className="flex justify-between gap-2">
                      <dt className="text-slateblue/55">Lead</dt>
                      <dd className="font-medium text-navy">{team.leadName}</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-slateblue/55">Members</dt>
                      <dd className="font-medium text-navy">{team.memberCount}</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-slateblue/55">Base</dt>
                      <dd className="text-right font-medium text-navy">{team.baseLocation}</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-slateblue/55">Active ops</dt>
                      <dd className="font-medium text-navy">{active.length}</dd>
                    </div>
                  </dl>
                  {active.length ? (
                    <div className="mt-2 rounded-lg bg-orange-50/70 px-2 py-1.5">
                      {active.map((incident) => (
                        <p key={incident.id} className="text-[0.64rem] text-emergency">
                          {incident.incidentId} · {incident.locationName}
                        </p>
                      ))}
                    </div>
                  ) : null}
                  <form action={updateTeamStatus} className="mt-2 flex items-center gap-1.5">
                    <input type="hidden" name="teamId" value={team.id} />
                    <select name="status" defaultValue={team.status} className="field !py-1 !text-[0.68rem]" aria-label={`Status for ${team.name}`}>
                      <option value="AVAILABLE">Available</option>
                      <option value="DEPLOYED">Deployed</option>
                      <option value="OFFLINE">Offline</option>
                    </select>
                    <SubmitButton pendingLabel="…" className="btn btn-ghost !px-2 !py-1 !text-[0.66rem]">
                      Set
                    </SubmitButton>
                  </form>
                </div>
              );
            })}
          </div>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader title="Commission a team" subtitle="Registers a new response unit" icon={<Plus className="h-4 w-4" />} />
            <form action={createTeam} className="space-y-2 p-4">
              <input name="name" required placeholder="Team name (e.g. Echo Rescue)" className="field !py-1.5 !text-xs" />
              <input name="leadName" required placeholder="Team lead name" className="field !py-1.5 !text-xs" />
              <input name="baseLocation" required placeholder="Base location" className="field !py-1.5 !text-xs" />
              <div className="grid grid-cols-2 gap-2">
                <input name="type" placeholder="Rescue & Evacuation" defaultValue="Rescue & Evacuation" className="field !py-1.5 !text-xs" />
                <input name="memberCount" type="number" min={1} defaultValue={5} className="field !py-1.5 !text-xs" aria-label="Member count" />
              </div>
              <SubmitButton pendingLabel="Commissioning…" className="btn btn-primary w-full !py-1.5 !text-[0.72rem]">
                Commission team
              </SubmitButton>
            </form>
          </Card>

          <Card className="p-4">
            <p className="flex items-center gap-1.5 text-sm font-semibold text-navy">
              <Radio className="h-4 w-4 text-teal" /> Deployment rules
            </p>
            <ul className="mt-2 space-y-1.5 text-[0.72rem] leading-relaxed text-slateblue/70">
              <li>• Assigning a team from incident management marks it deployed.</li>
              <li>• Resolving the incident returns the team to available.</li>
              <li>• Team status can be overridden here for maintenance or rest periods.</li>
              <li>• Positions are registered bases — not live GPS.</li>
            </ul>
            <div className="mt-2">
              <SimulatedTag>District demonstration dataset</SimulatedTag>
            </div>
          </Card>

          <Card className="p-4">
            <p className="text-sm font-semibold text-navy">Readiness</p>
            <div className="mt-2">
              <div className="flex items-center justify-between text-[0.7rem] text-slateblue/65">
                <span>Teams available</span>
                <span className="font-semibold text-navy">{teamRows.filter((team) => team.status === "AVAILABLE").length}/{teamRows.length}</span>
              </div>
              <div className="mt-1">
                <Progress value={teamRows.filter((team) => team.status === "AVAILABLE").length} max={Math.max(1, teamRows.length)} />
              </div>
            </div>
            <p className="mt-2 text-[0.66rem] text-slateblue/50">Last updated {formatDate(new Date())}</p>
          </Card>
        </div>
      </div>
    </div>
  );
}
