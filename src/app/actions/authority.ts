"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import {
  alerts,
  allocations,
  auditLogs,
  resourceRequests,
  resources,
  riskAssessments,
  shelters,
  teams,
  users,
  type Priority,
  type RequestStatus,
} from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { logAudit, notify } from "@/lib/data";
import { assessRisk } from "@/lib/intelligence";
import { resetDemoData } from "@/lib/seed";
import { DISTRICTS, isValidEmail, isValidMobile, passwordIssues } from "@/lib/utils";

function str(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}
function num(formData: FormData, key: string, fallback = 0) {
  const value = Number(formData.get(key));
  return Number.isFinite(value) ? value : fallback;
}

export type AuthorityState = { error?: string; success?: string; fieldErrors?: Record<string, string> };

export async function decideResourceRequest(formData: FormData) {
  const user = await requireUser(["authority"]);
  const requestId = num(formData, "requestId");
  const decision = str(formData, "decision");
  const note = str(formData, "note");
  const rows = await db.select().from(resourceRequests).where(eq(resourceRequests.id, requestId)).limit(1);
  const request = rows[0];
  if (!request) redirect("/authority/resources?error=" + encodeURIComponent("Request not found."));
  if (request.status !== "PENDING") {
    redirect("/authority/resources?error=" + encodeURIComponent("This request has already been decided."));
  }

  if (decision === "REJECT") {
    await db
      .update(resourceRequests)
      .set({ status: "REJECTED", decisionNote: note || "Rejected by authority.", decidedById: user.id, decidedAt: new Date() })
      .where(eq(resourceRequests.id, request.id));
    await notify({
      userId: request.requestedById,
      title: "Resource request declined",
      body: note || "The district control room declined the request.",
      kind: "error",
      incidentId: request.incidentId,
    });
    await logAudit({
      actorId: user.id,
      actorName: user.fullName,
      actorRole: user.role,
      action: "ALLOCATION_REJECTED",
      entityType: "resource_request",
      entityId: String(request.id),
      details: note || "Rejected by authority.",
    });
    revalidatePath("/authority/resources");
    redirect("/authority/resources?msg=" + encodeURIComponent("Request rejected and the requesting team has been notified."));
  }

  const inventory = await db.select().from(resources);
  let fullyFulfilled = true;
  const fulfilled: { resourceId: number; quantity: number; unit: string; name: string }[] = [];

  for (const line of request.items) {
    const resource = inventory.find((r) => r.id === line.resourceId);
    if (!resource) {
      fullyFulfilled = false;
      continue;
    }
    const available = Math.max(0, resource.quantity - resource.allocated);
    const issued = Math.min(available, line.quantity);
    if (issued < line.quantity) fullyFulfilled = false;
    if (issued <= 0) continue;
    await db.update(resources).set({ allocated: resource.allocated + issued, updatedAt: new Date() }).where(eq(resources.id, resource.id));
    await db.insert(allocations).values({
      incidentId: request.incidentId,
      resourceId: resource.id,
      quantity: issued,
      status: "APPROVED",
      requestedById: request.requestedById,
      approvedById: user.id,
    });
    fulfilled.push({ resourceId: resource.id, quantity: issued, unit: resource.unit, name: resource.name });
  }

  if (!fulfilled.length) {
    redirect("/authority/resources?error=" + encodeURIComponent("No stock available for the requested items. Restock inventory or reject the request."));
  }

  await db
    .update(resourceRequests)
    .set({
      status: fullyFulfilled ? "APPROVED" : "PARTIALLY_APPROVED",
      decisionNote:
        note ||
        (fullyFulfilled
          ? "Approved in full from district stock."
          : "Partially approved — limited by available stock. Remaining quantities must be re-raised after restock."),
      decidedById: user.id,
      decidedAt: new Date(),
    })
    .where(eq(resourceRequests.id, request.id));

  await notify({
    userId: request.requestedById,
    title: fullyFulfilled ? "Resource request approved" : "Resource request partially approved",
    body: `${fulfilled.map((f) => `${f.quantity} ${f.unit} ${f.name}`).join(", ")} released.${fullyFulfilled ? "" : " Some items were limited by stock."}`,
    kind: fullyFulfilled ? "success" : "warning",
    incidentId: request.incidentId,
  });
  await logAudit({
    actorId: user.id,
    actorName: user.fullName,
    actorRole: user.role,
    action: "ALLOCATION_APPROVED",
    entityType: "resource_request",
    entityId: String(request.id),
    details: fulfilled.map((f) => `${f.quantity} ${f.unit} ${f.name}`).join(", "),
  });
  revalidatePath("/authority/resources");
  revalidatePath("/official/resources");
  redirect(
    "/authority/resources?msg=" +
      encodeURIComponent(
        `Allocation ${fullyFulfilled ? "approved" : "partially approved"}: ${fulfilled.map((f) => `${f.quantity} ${f.unit} ${f.name}`).join(", ")}.`,
      ),
  );
}

export async function adjustResourceStock(formData: FormData) {
  const user = await requireUser(["authority"]);
  const resourceId = num(formData, "resourceId");
  const delta = num(formData, "delta");
  const rows = await db.select().from(resources).where(eq(resources.id, resourceId)).limit(1);
  const resource = rows[0];
  if (!resource) redirect("/authority/resources?error=" + encodeURIComponent("Resource not found."));
  const nextQuantity = resource.quantity + delta;
  if (nextQuantity < resource.allocated) {
    redirect("/authority/resources?error=" + encodeURIComponent(`${resource.name}: stock cannot fall below ${resource.allocated} already allocated units.`));
  }
  await db.update(resources).set({ quantity: nextQuantity, updatedAt: new Date() }).where(eq(resources.id, resourceId));
  await logAudit({
    actorId: user.id,
    actorName: user.fullName,
    actorRole: user.role,
    action: "STOCK_ADJUSTED",
    entityType: "resource",
    entityId: String(resourceId),
    details: `${resource.name}: ${resource.quantity} → ${nextQuantity} (${delta > 0 ? "+" : ""}${delta}).`,
  });
  revalidatePath("/authority/resources");
  redirect("/authority/resources?msg=" + encodeURIComponent(`${resource.name} stock updated to ${nextQuantity} ${resource.unit}.`));
}

export async function addResource(_prev: AuthorityState, formData: FormData): Promise<AuthorityState> {
  await requireUser(["authority"]);
  const name = str(formData, "name");
  const category = str(formData, "category") || "Equipment";
  const unit = str(formData, "unit") || "units";
  const quantity = num(formData, "quantity");
  const location = str(formData, "location");
  if (name.length < 3) return { error: "Enter a resource name." };
  if (quantity < 0) return { error: "Quantity cannot be negative." };
  if (!location) return { error: "Enter the storage location." };
  await db.insert(resources).values({ name, category, unit, quantity, allocated: 0, location, lowStockThreshold: Math.max(1, Math.round(quantity * 0.1)) });
  await logAudit({
    actorName: "Authority",
    actorRole: "authority",
    action: "RESOURCE_ADDED",
    entityType: "resource",
    entityId: null,
    details: `${name} — ${quantity} ${unit} at ${location}.`,
  });
  revalidatePath("/authority/resources");
  return { success: `${name} added to district inventory.` };
}

export async function saveShelter(formData: FormData) {
  const user = await requireUser(["authority"]);
  const id = num(formData, "shelterId");
  const payload = {
    name: str(formData, "name"),
    district: str(formData, "district") || DISTRICTS[0],
    address: str(formData, "address"),
    latitude: num(formData, "latitude", 11.748),
    longitude: num(formData, "longitude", 79.7714),
    capacity: Math.max(1, num(formData, "capacity", 100)),
    occupancy: Math.max(0, num(formData, "occupancy", 0)),
    status: (str(formData, "status") || "OPEN") as "OPEN" | "FULL" | "CLOSED" | "STANDBY",
    facilities: str(formData, "facilities"),
    contact: str(formData, "contact") || "1078 (DDMA control room)",
  };
  if (payload.name.length < 3 || payload.address.length < 5) {
    redirect("/authority/shelters?error=" + encodeURIComponent("Shelter name and address are required."));
  }
  if (payload.occupancy > payload.capacity) {
    redirect("/authority/shelters?error=" + encodeURIComponent("Occupancy cannot exceed capacity."));
  }
  if (id) {
    await db.update(shelters).set(payload).where(eq(shelters.id, id));
    await logAudit({
      actorId: user.id,
      actorName: user.fullName,
      actorRole: user.role,
      action: "SHELTER_UPDATED",
      entityType: "shelter",
      entityId: String(id),
      details: `${payload.name} — occupancy ${payload.occupancy}/${payload.capacity}, status ${payload.status}.`,
    });
  } else {
    const [row] = await db.insert(shelters).values(payload).returning({ id: shelters.id });
    await logAudit({
      actorId: user.id,
      actorName: user.fullName,
      actorRole: user.role,
      action: "SHELTER_CREATED",
      entityType: "shelter",
      entityId: String(row.id),
      details: `${payload.name} commissioned with capacity ${payload.capacity}.`,
    });
  }
  revalidatePath("/authority/shelters");
  revalidatePath("/citizen/shelters");
  redirect("/authority/shelters?msg=" + encodeURIComponent(`${payload.name} saved.`));
}

export async function publishAlert(_prev: AuthorityState, formData: FormData): Promise<AuthorityState> {
  const user = await requireUser(["authority"]);
  const title = str(formData, "title");
  const summary = str(formData, "summary");
  const severity = (str(formData, "severity") || "ADVISORY") as "ADVISORY" | "WATCH" | "WARNING" | "EMERGENCY";
  const category = str(formData, "category") || "Weather";
  const district = str(formData, "district") || DISTRICTS[0];
  if (title.length < 8) return { error: "Enter an alert headline (at least 8 characters)." };
  if (summary.length < 20) return { error: "Enter actionable alert guidance (at least 20 characters)." };
  const [row] = await db
    .insert(alerts)
    .values({
      title,
      summary,
      severity,
      category,
      district,
      source: "District Emergency Operations Centre",
      isActive: true,
      createdById: user.id,
    })
    .returning({ id: alerts.id });
  await notify({ audienceRole: "citizen", title: `New ${severity.toLowerCase()} — ${title}`, body: summary, kind: severity === "EMERGENCY" ? "error" : "warning" });
  await notify({ audienceRole: "official", title: `New ${severity.toLowerCase()} — ${title}`, body: summary, kind: "warning" });
  await logAudit({
    actorId: user.id,
    actorName: user.fullName,
    actorRole: user.role,
    action: "ALERT_PUBLISHED",
    entityType: "alert",
    entityId: String(row.id),
    details: `${severity} alert for ${district}: ${title}`,
  });
  revalidatePath("/authority/alerts");
  revalidatePath("/citizen/alerts");
  return { success: "Alert published to citizens and officials." };
}

export async function toggleAlert(formData: FormData) {
  const user = await requireUser(["authority"]);
  const alertId = num(formData, "alertId");
  const rows = await db.select().from(alerts).where(eq(alerts.id, alertId)).limit(1);
  const alert = rows[0];
  if (!alert) redirect("/authority/alerts?error=" + encodeURIComponent("Alert not found."));
  await db.update(alerts).set({ isActive: !alert.isActive }).where(eq(alerts.id, alertId));
  await logAudit({
    actorId: user.id,
    actorName: user.fullName,
    actorRole: user.role,
    action: alert.isActive ? "ALERT_WITHDRAWN" : "ALERT_REACTIVATED",
    entityType: "alert",
    entityId: String(alertId),
    details: alert.title,
  });
  revalidatePath("/authority/alerts");
  redirect("/authority/alerts?msg=" + encodeURIComponent(`Alert ${alert.isActive ? "withdrawn" : "re-activated"}.`));
}

export async function runRiskAssessment(_prev: AuthorityState, formData: FormData): Promise<AuthorityState> {
  const user = await requireUser(["authority"]);
  const hazard = str(formData, "hazard") || "Flood";
  const district = str(formData, "district") || DISTRICTS[0];
  const location = str(formData, "location");
  if (location.length < 4) return { error: "Enter the assessment location." };
  const inputs = {
    rainfallMm: num(formData, "rainfallMm", 0),
    riverLevelM: num(formData, "riverLevelM", 0),
    elevationM: num(formData, "elevationM", 10),
    distanceToRiverKm: num(formData, "distanceToRiverKm", 5),
    populationDensity: num(formData, "populationDensity", 1000),
    slopeDeg: num(formData, "slopeDeg", 0),
    soilSaturation: num(formData, "soilSaturation", 0),
    vegetationLossPct: num(formData, "vegetationLossPct", 0),
    windSpeedKph: num(formData, "windSpeedKph", 0),
    distanceToCoastKm: num(formData, "distanceToCoastKm", 10),
    stormSurgeM: num(formData, "stormSurgeM", 0),
    shelterReadinessPct: num(formData, "shelterReadinessPct", 50),
  };
  const result = assessRisk(hazard, inputs);
  await db.insert(riskAssessments).values({
    hazard: result.hazard,
    district,
    location,
    latitude: num(formData, "latitude", 11.748),
    longitude: num(formData, "longitude", 79.7714),
    riskLevel: result.riskLevel,
    score: result.score,
    factors: result.factors,
    dataSource: result.dataSource,
    limitations: result.limitations,
  });
  await logAudit({
    actorId: user.id,
    actorName: user.fullName,
    actorRole: user.role,
    action: "RISK_ASSESSED",
    entityType: "risk_assessment",
    entityId: `${result.hazard}-${district}`,
    details: `${result.hazard} screening for ${location} → ${result.riskLevel} (${result.score}/100).`,
  });
  revalidatePath("/authority/risk");
  return { success: `${result.hazard} screening completed: ${result.riskLevel} (${result.score}/100).` };
}

export async function reviewUser(formData: FormData) {
  const user = await requireUser(["authority"]);
  const userId = num(formData, "userId");
  const decision = str(formData, "decision");
  const reason = str(formData, "reason");
  const rows = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  const target = rows[0];
  if (!target) redirect("/authority/users?error=" + encodeURIComponent("User not found."));
  if (target.id === user.id) redirect("/authority/users?error=" + encodeURIComponent("You cannot change your own access."));
  if (target.role === "authority" && decision === "REJECT") {
    redirect("/authority/users?error=" + encodeURIComponent("Authority accounts cannot be rejected from this console."));
  }
  if (decision === "APPROVE") {
    const teamId = num(formData, "teamId");
    await db
      .update(users)
      .set({ status: "active", approvedById: user.id, rejectionReason: null, teamId: teamId || target.teamId, updatedAt: new Date() })
      .where(eq(users.id, userId));
    await notify({
      userId,
      title: "Access approved",
      body: `Your ${target.officialType === "volunteer" ? "volunteer" : "field official"} access has been approved by ${user.fullName}. You can now sign in.`,
      kind: "success",
    });
    await logAudit({
      actorId: user.id,
      actorName: user.fullName,
      actorRole: user.role,
      action: "USER_APPROVED",
      entityType: "user",
      entityId: String(userId),
      details: `${target.fullName} approved as ${target.officialType ?? target.role}.`,
    });
    revalidatePath("/authority/users");
    redirect("/authority/users?msg=" + encodeURIComponent(`${target.fullName} approved.`));
  }
  if (decision === "SUSPEND" || decision === "REACTIVATE") {
    const nextStatus = decision === "SUSPEND" ? "suspended" : "active";
    await db.update(users).set({ status: nextStatus, updatedAt: new Date() }).where(eq(users.id, userId));
    await logAudit({
      actorId: user.id,
      actorName: user.fullName,
      actorRole: user.role,
      action: decision === "SUSPEND" ? "USER_SUSPENDED" : "USER_REACTIVATED",
      entityType: "user",
      entityId: String(userId),
      details: reason || `${target.fullName} ${nextStatus}.`,
    });
    revalidatePath("/authority/users");
    redirect("/authority/users?msg=" + encodeURIComponent(`${target.fullName} ${nextStatus}.`));
  }
  if (reason.length < 10) redirect("/authority/users?error=" + encodeURIComponent("Add a rejection reason of at least 10 characters."));
  await db
    .update(users)
    .set({ status: "rejected", rejectionReason: reason, updatedAt: new Date() })
    .where(eq(users.id, userId));
  await notify({
    userId,
    title: "Access request declined",
    body: `Your access request was declined. Reason: ${reason}`,
    kind: "error",
  });
  await logAudit({
    actorId: user.id,
    actorName: user.fullName,
    actorRole: user.role,
    action: "USER_REJECTED",
    entityType: "user",
    entityId: String(userId),
    details: reason,
  });
  revalidatePath("/authority/users");
  redirect("/authority/users?msg=" + encodeURIComponent(`${target.fullName}'s request was declined.`));
}

export async function resetUserPassword(formData: FormData) {
  const actor = await requireUser(["authority"]);
  const userId = num(formData, "userId");
  const newPassword = str(formData, "newPassword");
  const issues = passwordIssues(newPassword);
  if (issues.length) {
    redirect("/authority/users?error=" + encodeURIComponent(`Temporary password needs ${issues.join(", ")}.`));
  }
  const { hashPassword } = await import("@/lib/auth");
  const rows = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (!rows[0]) redirect("/authority/users?error=" + encodeURIComponent("User not found."));
  await db.update(users).set({ passwordHash: hashPassword(newPassword), updatedAt: new Date() }).where(eq(users.id, userId));
  await notify({
    userId,
    title: "Password reset by administrator",
    body: `An administrator has set a temporary password for your account. Sign in and keep it confidential.`,
    kind: "warning",
  });
  await logAudit({
    actorId: actor.id,
    actorName: actor.fullName,
    actorRole: actor.role,
    action: "PASSWORD_RESET",
    entityType: "user",
    entityId: String(userId),
    details: `Temporary password issued for ${rows[0].fullName}.`,
  });
  revalidatePath("/authority/users");
  redirect("/authority/users?msg=" + encodeURIComponent("Temporary password set. Share it with the user through a verified channel."));
}

export async function createAuthorityAccount(_prev: AuthorityState, formData: FormData): Promise<AuthorityState> {
  const actor = await requireUser(["authority"]);
  const fullName = str(formData, "fullName");
  const email = str(formData, "email").toLowerCase();
  const mobile = str(formData, "mobile");
  const designation = str(formData, "designation");
  const department = str(formData, "department");
  const employeeId = str(formData, "employeeId");
  const password = String(formData.get("password") ?? "");
  const fieldErrors: Record<string, string> = {};
  if (fullName.length < 3) fieldErrors.fullName = "Enter the full name.";
  if (!isValidEmail(email)) fieldErrors.email = "Enter a valid official email.";
  if (!isValidMobile(mobile)) fieldErrors.mobile = "Enter a valid 10-digit mobile.";
  if (designation.length < 2) fieldErrors.designation = "Enter a designation.";
  if (department.length < 2) fieldErrors.department = "Enter a department.";
  if (employeeId.length < 4) fieldErrors.employeeId = "Enter an employee identification number.";
  const issues = passwordIssues(password);
  if (issues.length) fieldErrors.password = `Password needs ${issues.join(", ")}.`;
  if (Object.keys(fieldErrors).length) return { error: "Correct the highlighted fields.", fieldErrors };
  const existing = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
  if (existing.length) return { error: "An account with this email already exists." };

  const { hashPassword } = await import("@/lib/auth");
  const [row] = await db
    .insert(users)
    .values({
      role: "authority",
      fullName,
      email,
      mobile: mobile.replace(/[^0-9]/g, "").slice(-10),
      passwordHash: hashPassword(password),
      designation,
      department,
      employeeId,
      status: "active",
      availability: "ON_DUTY",
      approvedById: actor.id,
    })
    .returning({ id: users.id });
  await db.insert(auditLogs).values({
    actorId: actor.id,
    actorName: actor.fullName,
    actorRole: actor.role,
    action: "AUTHORITY_ACCOUNT_CREATED",
    entityType: "user",
    entityId: String(row.id),
    details: `Authority account created for ${fullName} (${employeeId}).`,
  });
  revalidatePath("/authority/users");
  return { success: `${fullName} now has authority access. Public registration for this role remains disabled.` };
}

export async function updateTeamStatus(formData: FormData) {
  const actor = await requireUser(["authority"]);
  const teamId = num(formData, "teamId");
  const status = str(formData, "status");
  if (!["AVAILABLE", "DEPLOYED", "OFFLINE"].includes(status)) {
    redirect("/authority/teams?error=" + encodeURIComponent("Invalid team status."));
  }
  const rows = await db.select().from(teams).where(eq(teams.id, teamId)).limit(1);
  if (!rows[0]) redirect("/authority/teams?error=" + encodeURIComponent("Team not found."));
  await db.update(teams).set({ status: status as "AVAILABLE" | "DEPLOYED" | "OFFLINE" }).where(eq(teams.id, teamId));
  await logAudit({
    actorId: actor.id,
    actorName: actor.fullName,
    actorRole: actor.role,
    action: "TEAM_STATUS_UPDATED",
    entityType: "team",
    entityId: String(teamId),
    details: `${rows[0].name} → ${status}.`,
  });
  revalidatePath("/authority/teams");
  redirect("/authority/teams?msg=" + encodeURIComponent(`${rows[0].name} is now ${status.toLowerCase()}.`));
}

export async function createTeam(formData: FormData) {
  const actor = await requireUser(["authority"]);
  const name = str(formData, "name");
  const type = str(formData, "type") || "Rescue & Evacuation";
  const leadName = str(formData, "leadName");
  const baseLocation = str(formData, "baseLocation");
  if (name.length < 3 || leadName.length < 3 || baseLocation.length < 3) {
    redirect("/authority/teams?error=" + encodeURIComponent("Team name, lead and base location are required."));
  }
  const code = `TN-${name.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 4)}-${Math.floor(Math.random() * 90 + 10)}`;
  const [row] = await db
    .insert(teams)
    .values({
      name,
      code,
      type,
      leadName,
      baseLocation,
      memberCount: num(formData, "memberCount", 4),
      status: "AVAILABLE",
      latitude: num(formData, "latitude", 11.748),
      longitude: num(formData, "longitude", 79.7714),
      district: str(formData, "district") || DISTRICTS[0],
    })
    .returning({ id: teams.id });
  await logAudit({
    actorId: actor.id,
    actorName: actor.fullName,
    actorRole: actor.role,
    action: "TEAM_CREATED",
    entityType: "team",
    entityId: String(row.id),
    details: `${name} (${code}) created with lead ${leadName}.`,
  });
  revalidatePath("/authority/teams");
  redirect("/authority/teams?msg=" + encodeURIComponent(`${name} commissioned.`));
}

export async function resetDemoDataAction() {
  const actor = await requireUser(["authority"]);
  await logAudit({
    actorId: actor.id,
    actorName: actor.fullName,
    actorRole: actor.role,
    action: "DEMO_DATA_RESET",
    entityType: "system",
    entityId: null,
    details: "Demonstration dataset restored to its initial state.",
  });
  await resetDemoData();
  redirect("/login?msg=" + encodeURIComponent("Demonstration data has been restored. Sign in with a demonstration account."));
}

export async function setIncidentPriorityBulk(formData: FormData) {
  const actor = await requireUser(["authority"]);
  const priority = (str(formData, "priority") || "HIGH") as Priority;
  const requestStatus = (str(formData, "status") || "PENDING") as RequestStatus;
  await db.insert(auditLogs).values({
    actorId: actor.id,
    actorName: actor.fullName,
    actorRole: actor.role,
    action: "FILTER_EXPORT",
    entityType: "system",
    entityId: null,
    details: `Exported ${requestStatus} queue at ${priority} priority.`,
  });
  redirect("/authority/analytics?msg=" + encodeURIComponent("Queue snapshot exported to the audit log."));
}
