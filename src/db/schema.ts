import {
  boolean,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

export type Role = "citizen" | "official" | "authority";
export type UserStatus = "active" | "pending" | "suspended" | "rejected";
export type OfficialType = "field_official" | "volunteer";
export type IncidentStatus =
  | "SUBMITTED"
  | "UNDER_VERIFICATION"
  | "VERIFIED"
  | "ASSIGNED"
  | "IN_PROGRESS"
  | "RESOLVED"
  | "REJECTED";
export type Priority = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
export type TeamStatus = "AVAILABLE" | "DEPLOYED" | "OFFLINE";
export type TaskStatus = "OPEN" | "IN_PROGRESS" | "DONE";
export type RequestStatus = "PENDING" | "APPROVED" | "PARTIALLY_APPROVED" | "REJECTED";
export type AlertSeverity = "ADVISORY" | "WATCH" | "WARNING" | "EMERGENCY";

export type ResourceLine = {
  resourceId: number;
  name: string;
  quantity: number;
  unit: string;
};

export const users = pgTable(
  "users",
  {
    id: serial("id").primaryKey(),
    role: text("role").$type<Role>().notNull(),
    fullName: text("full_name").notNull(),
    email: text("email").notNull().unique(),
    mobile: text("mobile").notNull(),
    passwordHash: text("password_hash").notNull(),
    location: text("location"),
    designation: text("designation"),
    department: text("department"),
    employeeId: text("employee_id"),
    officialType: text("official_type").$type<OfficialType>(),
    status: text("status").$type<UserStatus>().notNull().default("active"),
    availability: text("availability").$type<"AVAILABLE" | "ON_DUTY" | "OFF_DUTY">().default("AVAILABLE"),
    teamId: integer("team_id"),
    rejectionReason: text("rejection_reason"),
    approvedById: integer("approved_by_id"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("users_role_idx").on(t.role), index("users_status_idx").on(t.status)],
);

export const sessions = pgTable("sessions", {
  token: text("token").primaryKey(),
  userId: integer("user_id").notNull(),
  userAgent: text("user_agent"),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const incidents = pgTable(
  "incidents",
  {
    id: serial("id").primaryKey(),
    incidentId: text("incident_id").notNull().unique(),
    reporterId: integer("reporter_id").notNull(),
    reporterName: text("reporter_name").notNull(),
    reporterContact: text("reporter_contact").notNull(),
    category: text("category").notNull(),
    description: text("description").notNull(),
    locationName: text("location_name").notNull(),
    latitude: doublePrecision("latitude").notNull(),
    longitude: doublePrecision("longitude").notNull(),
    district: text("district").notNull().default("Cuddalore"),
    affectedPeople: integer("affected_people").notNull().default(1),
    assistance: text("assistance").notNull().default("Rescue"),
    severity: text("severity").$type<Priority>().notNull().default("MEDIUM"),
    status: text("status").$type<IncidentStatus>().notNull().default("SUBMITTED"),
    photoUrl: text("photo_url"),
    suggestedPriority: text("suggested_priority").$type<Priority>(),
    priorityScore: integer("priority_score"),
    priorityReason: text("priority_reason"),
    priorityApproved: boolean("priority_approved").notNull().default(false),
    duplicateOf: text("duplicate_of"),
    duplicateScore: integer("duplicate_score"),
    verifiedById: integer("verified_by_id"),
    verifiedAt: timestamp("verified_at", { withTimezone: true }),
    rejectionReason: text("rejection_reason"),
    assignedTeamId: integer("assigned_team_id"),
    assignedAt: timestamp("assigned_at", { withTimezone: true }),
    acknowledgedAt: timestamp("acknowledged_at", { withTimezone: true }),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
    resolutionNotes: text("resolution_notes"),
    isSimulated: boolean("is_simulated").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("incidents_status_idx").on(t.status),
    index("incidents_reporter_idx").on(t.reporterId),
    index("incidents_team_idx").on(t.assignedTeamId),
    index("incidents_created_idx").on(t.createdAt),
  ],
);

export const incidentUpdates = pgTable(
  "incident_updates",
  {
    id: serial("id").primaryKey(),
    incidentId: integer("incident_id").notNull(),
    status: text("status").$type<IncidentStatus>().notNull(),
    note: text("note").notNull(),
    actorId: integer("actor_id"),
    actorName: text("actor_name").notNull(),
    actorRole: text("actor_role").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("incident_updates_incident_idx").on(t.incidentId)],
);

export const teams = pgTable("teams", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  code: text("code").notNull().unique(),
  type: text("type").notNull(),
  status: text("status").$type<TeamStatus>().notNull().default("AVAILABLE"),
  leadName: text("lead_name").notNull(),
  memberCount: integer("member_count").notNull().default(4),
  baseLocation: text("base_location").notNull(),
  district: text("district").notNull().default("Cuddalore"),
  latitude: doublePrecision("latitude").notNull(),
  longitude: doublePrecision("longitude").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const tasks = pgTable("tasks", {
  id: serial("id").primaryKey(),
  incidentId: integer("incident_id").notNull(),
  title: text("title").notNull(),
  assigneeId: integer("assignee_id"),
  assigneeName: text("assignee_name"),
  status: text("status").$type<TaskStatus>().notNull().default("OPEN"),
  priority: text("priority").$type<Priority>().notNull().default("MEDIUM"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const resourceRequests = pgTable("resource_requests", {
  id: serial("id").primaryKey(),
  incidentId: integer("incident_id").notNull(),
  requestedById: integer("requested_by_id").notNull(),
  requestedByName: text("requested_by_name").notNull(),
  items: jsonb("items").$type<ResourceLine[]>().notNull(),
  status: text("status").$type<RequestStatus>().notNull().default("PENDING"),
  note: text("note"),
  decisionNote: text("decision_note"),
  decidedById: integer("decided_by_id"),
  decidedAt: timestamp("decided_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const resources = pgTable("resources", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  category: text("category").notNull(),
  unit: text("unit").notNull(),
  quantity: integer("quantity").notNull().default(0),
  allocated: integer("allocated").notNull().default(0),
  location: text("location").notNull(),
  lowStockThreshold: integer("low_stock_threshold").notNull().default(20),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const allocations = pgTable("allocations", {
  id: serial("id").primaryKey(),
  incidentId: integer("incident_id").notNull(),
  resourceId: integer("resource_id").notNull(),
  quantity: integer("quantity").notNull(),
  status: text("status").$type<RequestStatus>().notNull().default("APPROVED"),
  requestedById: integer("requested_by_id"),
  approvedById: integer("approved_by_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const shelters = pgTable("shelters", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  district: text("district").notNull(),
  address: text("address").notNull(),
  latitude: doublePrecision("latitude").notNull(),
  longitude: doublePrecision("longitude").notNull(),
  capacity: integer("capacity").notNull(),
  occupancy: integer("occupancy").notNull().default(0),
  status: text("status").$type<"OPEN" | "FULL" | "CLOSED" | "STANDBY">().notNull().default("OPEN"),
  facilities: text("facilities").notNull().default(""),
  contact: text("contact").notNull().default(""),
});

export const alerts = pgTable("alerts", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  summary: text("summary").notNull(),
  severity: text("severity").$type<AlertSeverity>().notNull(),
  category: text("category").notNull(),
  district: text("district").notNull(),
  source: text("source").notNull().default("District Emergency Operations Centre"),
  isActive: boolean("is_active").notNull().default(true),
  createdById: integer("created_by_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  expiresAt: timestamp("expires_at", { withTimezone: true }),
});

export const notifications = pgTable(
  "notifications",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id"),
    audienceRole: text("audience_role").$type<Role>(),
    title: text("title").notNull(),
    body: text("body").notNull(),
    kind: text("kind").notNull().default("info"),
    incidentId: integer("incident_id"),
    isRead: boolean("is_read").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("notifications_user_idx").on(t.userId), index("notifications_role_idx").on(t.audienceRole)],
);

export const riskAssessments = pgTable("risk_assessments", {
  id: serial("id").primaryKey(),
  hazard: text("hazard").notNull(),
  district: text("district").notNull(),
  location: text("location").notNull(),
  latitude: doublePrecision("latitude").notNull(),
  longitude: doublePrecision("longitude").notNull(),
  riskLevel: text("risk_level").$type<Priority>().notNull(),
  score: integer("score").notNull(),
  factors: jsonb("factors").$type<{ factor: string; weight: number; detail: string }[]>().notNull(),
  dataSource: text("data_source").notNull(),
  limitations: text("limitations").notNull(),
  model: text("model").notNull().default("Rule-based screening model v1.2"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: serial("id").primaryKey(),
    actorId: integer("actor_id"),
    actorName: text("actor_name").notNull(),
    actorRole: text("actor_role").notNull(),
    action: text("action").notNull(),
    entityType: text("entity_type").notNull(),
    entityId: text("entity_id"),
    details: text("details").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("audit_created_idx").on(t.createdAt)],
);

export const settings = pgTable("settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type User = typeof users.$inferSelect;
export type Incident = typeof incidents.$inferSelect;
export type IncidentUpdate = typeof incidentUpdates.$inferSelect;
export type Team = typeof teams.$inferSelect;
export type Task = typeof tasks.$inferSelect;
export type ResourceRequest = typeof resourceRequests.$inferSelect;
export type Resource = typeof resources.$inferSelect;
export type Shelter = typeof shelters.$inferSelect;
export type Alert = typeof alerts.$inferSelect;
export type Notification = typeof notifications.$inferSelect;
export type RiskAssessment = typeof riskAssessments.$inferSelect;
export type AuditLog = typeof auditLogs.$inferSelect;
