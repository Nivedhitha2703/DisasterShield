import { and, count, desc, eq, isNull, ne, or, sql, sum } from "drizzle-orm";
import { db } from "@/db";
import {
  alerts,
  auditLogs,
  incidentUpdates,
  incidents,
  notifications,
  resourceRequests,
  shelters,
  tasks,
  teams,
  users,
  type IncidentStatus,
  type Role,
} from "@/db/schema";

export async function nextIncidentId() {
  const rows = await db.select({ id: incidents.incidentId }).from(incidents);
  let max = 100;
  for (const row of rows) {
    const match = row.id.match(/(\d+)$/);
    if (match) max = Math.max(max, Number(match[1]));
  }
  const year = new Date().getFullYear();
  return `DS-${year}-${String(max + 1).padStart(4, "0")}`;
}

export async function logAudit(input: {
  actorId?: number | null;
  actorName: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId?: string | null;
  details?: string;
}) {
  await db.insert(auditLogs).values({
    actorId: input.actorId ?? null,
    actorName: input.actorName,
    actorRole: input.actorRole,
    action: input.action,
    entityType: input.entityType,
    entityId: input.entityId ?? null,
    details: input.details ?? "",
  });
}

export async function notify(input: {
  userId?: number | null;
  audienceRole?: Role | null;
  title: string;
  body: string;
  kind?: string;
  incidentId?: number | null;
}) {
  await db.insert(notifications).values({
    userId: input.userId ?? null,
    audienceRole: input.audienceRole ?? null,
    title: input.title,
    body: input.body,
    kind: input.kind ?? "info",
    incidentId: input.incidentId ?? null,
  });
}

export async function addIncidentUpdate(input: {
  incidentId: number;
  status: IncidentStatus;
  note: string;
  actorId?: number | null;
  actorName: string;
  actorRole: string;
}) {
  await db.insert(incidentUpdates).values({
    incidentId: input.incidentId,
    status: input.status,
    note: input.note,
    actorId: input.actorId ?? null,
    actorName: input.actorName,
    actorRole: input.actorRole,
  });
}

export async function authorityStats() {
  const [incidentRows, teamRows, shelterRows, userRows] = await Promise.all([
    db
      .select({
        status: incidents.status,
        severity: incidents.severity,
        total: count(),
      })
      .from(incidents)
      .groupBy(incidents.status, incidents.severity),
    db.select({ status: teams.status, total: count() }).from(teams).groupBy(teams.status),
    db.select({ occupancy: shelters.occupancy, capacity: shelters.capacity, status: shelters.status }).from(shelters),
    db
      .select({ role: users.role, status: users.status, officialType: users.officialType, total: count() })
      .from(users)
      .groupBy(users.role, users.status, users.officialType),
  ]);

  const totalIncidents = incidentRows.reduce((acc, row) => acc + row.total, 0);
  const sum = (status: IncidentStatus) =>
    incidentRows.filter((row) => row.status === status).reduce((acc, row) => acc + row.total, 0);
  const critical = incidentRows
    .filter((row) => row.severity === "CRITICAL" && row.status !== "RESOLVED" && row.status !== "REJECTED")
    .reduce((acc, row) => acc + row.total, 0);

  return {
    totalIncidents,
    submitted: sum("SUBMITTED"),
    underVerification: sum("UNDER_VERIFICATION"),
    verified: sum("VERIFIED"),
    assigned: sum("ASSIGNED"),
    inProgress: sum("IN_PROGRESS"),
    resolved: sum("RESOLVED"),
    rejected: sum("REJECTED"),
    critical,
    availableTeams: teamRows.filter((t) => t.status === "AVAILABLE").reduce((a, t) => a + t.total, 0),
    deployedTeams: teamRows.filter((t) => t.status === "DEPLOYED").reduce((a, t) => a + t.total, 0),
    totalTeams: teamRows.reduce((a, t) => a + t.total, 0),
    registeredVolunteers: userRows
      .filter((u) => u.role === "official" && u.officialType === "volunteer" && u.status === "active")
      .reduce((a, u) => a + u.total, 0),
    activeOfficials: userRows
      .filter((u) => u.role === "official" && u.status === "active")
      .reduce((a, u) => a + u.total, 0),
    pendingApprovals: userRows.filter((u) => u.status === "pending").reduce((a, u) => a + u.total, 0),
    registeredCitizens: userRows.filter((u) => u.role === "citizen").reduce((a, u) => a + u.total, 0),
    openShelters: shelterRows.filter((s) => s.status === "OPEN").length,
    shelterCapacity: shelterRows.reduce((a, s) => a + s.capacity, 0),
    shelterOccupancy: shelterRows.reduce((a, s) => a + s.occupancy, 0),
  };
}

export async function navCounts(user: { id: number; role: Role; teamId: number | null }) {
  const roleFilter = user.role;
  const [pendingIncidents, pendingRequests, pendingUsers, unread, myTasks, assignedIncidents] = await Promise.all([
    db
      .select({ total: count() })
      .from(incidents)
      .where(or(eq(incidents.status, "SUBMITTED"), eq(incidents.status, "UNDER_VERIFICATION"))),
    db
      .select({ total: count() })
      .from(resourceRequests)
      .where(eq(resourceRequests.status, "PENDING")),
    db.select({ total: count() }).from(users).where(eq(users.status, "pending")),
    db
      .select({ total: count() })
      .from(notifications)
      .where(
        and(
          eq(notifications.isRead, false),
          or(
            eq(notifications.userId, user.id),
            and(isNull(notifications.userId), eq(notifications.audienceRole, roleFilter)),
          ),
        ),
      ),
    db
      .select({ total: count() })
      .from(tasks)
      .where(and(eq(tasks.assigneeId, user.id), ne(tasks.status, "DONE"))),
    db
      .select({ total: count() })
      .from(incidents)
      .where(
        and(
          user.role === "official" && user.teamId ? eq(incidents.assignedTeamId, user.teamId) : sql`true`,
          ne(incidents.status, "RESOLVED"),
          ne(incidents.status, "REJECTED"),
        ),
      ),
  ]);

  return {
    incidents: pendingIncidents[0]?.total ?? 0,
    requests: pendingRequests[0]?.total ?? 0,
    users: pendingUsers[0]?.total ?? 0,
    notifications: unread[0]?.total ?? 0,
    tasks: myTasks[0]?.total ?? 0,
    approvals: (pendingIncidents[0]?.total ?? 0) + (pendingUsers[0]?.total ?? 0),
    assigned: assignedIncidents[0]?.total ?? 0,
  };
}

export async function citizenStats(userId: number) {
  const rows = await db.select({ status: incidents.status, total: count() }).from(incidents).where(eq(incidents.reporterId, userId)).groupBy(incidents.status);
  const get = (status: IncidentStatus) => rows.find((r) => r.status === status)?.total ?? 0;
  return {
    total: rows.reduce((a, r) => a + r.total, 0),
    pending: get("SUBMITTED") + get("UNDER_VERIFICATION"),
    active: get("VERIFIED") + get("ASSIGNED") + get("IN_PROGRESS"),
    resolved: get("RESOLVED"),
    rejected: get("REJECTED"),
  };
}

export async function officialStats(user: { id: number; teamId: number | null }) {
  const teamFilter = user.teamId ? eq(incidents.assignedTeamId, user.teamId) : sql`false`;
  const [incidentRows, taskRows, requestRows] = await Promise.all([
    db.select({ status: incidents.status, total: count() }).from(incidents).where(teamFilter).groupBy(incidents.status),
    db.select({ status: tasks.status, total: count() }).from(tasks).where(eq(tasks.assigneeId, user.id)).groupBy(tasks.status),
    db.select({ total: count() }).from(resourceRequests).where(eq(resourceRequests.requestedById, user.id)),
  ]);
  const get = (status: IncidentStatus) => incidentRows.find((r) => r.status === status)?.total ?? 0;
  return {
    assigned: incidentRows.reduce((a, r) => a + r.total, 0),
    activeOperations: get("ASSIGNED") + get("IN_PROGRESS"),
    completed: get("RESOLVED"),
    acknowledged: get("ASSIGNED"),
    tasksOpen: taskRows.find((r) => r.status === "OPEN")?.total ?? 0,
    tasksActive: taskRows.find((r) => r.status === "IN_PROGRESS")?.total ?? 0,
    tasksDone: taskRows.find((r) => r.status === "DONE")?.total ?? 0,
    requests: requestRows[0]?.total ?? 0,
  };
}

export async function notificationsFor(userId: number, role: Role, limit = 6) {
  return db
    .select()
    .from(notifications)
    .where(or(eq(notifications.userId, userId), and(isNull(notifications.userId), eq(notifications.audienceRole, role))))
    .orderBy(desc(notifications.createdAt))
    .limit(limit);
}

export async function recentAudit(limit = 8) {
  return db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(limit);
}

export async function latestAlerts(limit = 4) {
  return db
    .select()
    .from(alerts)
    .where(eq(alerts.isActive, true))
    .orderBy(desc(alerts.createdAt))
    .limit(limit);
}

export async function shelterSummary() {
  const rows = await db
    .select({ total: count(), capacity: sum(shelters.capacity), occupancy: sum(shelters.occupancy) })
    .from(shelters);
  return {
    count: rows[0]?.total ?? 0,
    capacity: Number(rows[0]?.capacity ?? 0),
    occupancy: Number(rows[0]?.occupancy ?? 0),
  };
}
