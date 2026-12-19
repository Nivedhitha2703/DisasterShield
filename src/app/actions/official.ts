"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { resourceRequests, resources, tasks, users, type ResourceLine } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { logAudit, notify } from "@/lib/data";

export type RequestState = { error?: string; success?: string };

function str(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

export async function requestResources(_prev: RequestState, formData: FormData): Promise<RequestState> {
  const user = await requireUser(["official"]);
  const incidentId = Number(formData.get("incidentId"));
  const note = str(formData, "note");
  let items: { resourceId: number; quantity: number }[] = [];
  try {
    items = JSON.parse(str(formData, "items") || "[]");
  } catch {
    return { error: "Select at least one resource to request." };
  }
  items = items.filter((item) => item.resourceId && item.quantity > 0);
  if (!incidentId) return { error: "Choose the incident this request supports." };
  if (!items.length) return { error: "Add at least one resource with a quantity above zero." };

  const inventory = await db.select().from(resources);
  const lines: ResourceLine[] = [];
  for (const item of items) {
    const resource = inventory.find((r) => r.id === item.resourceId);
    if (!resource) return { error: "One of the selected resources is no longer in the inventory." };
    const available = resource.quantity - resource.allocated;
    if (item.quantity > available) {
      return { error: `${resource.name}: only ${available} ${resource.unit} available. Reduce the quantity.` };
    }
    lines.push({ resourceId: resource.id, name: resource.name, quantity: item.quantity, unit: resource.unit });
  }

  await db.insert(resourceRequests).values({
    incidentId,
    requestedById: user.id,
    requestedByName: user.fullName,
    items: lines,
    status: "PENDING",
    note: note || "Requested by field team.",
  });
  await notify({
    audienceRole: "authority",
    title: "Resource request awaiting approval",
    body: `${user.fullName} requested ${lines.map((l) => `${l.quantity} ${l.unit} ${l.name}`).join(", ")}.`,
    kind: "warning",
    incidentId,
  });
  await logAudit({
    actorId: user.id,
    actorName: user.fullName,
    actorRole: user.role,
    action: "RESOURCE_REQUESTED",
    entityType: "resource_request",
    entityId: String(incidentId),
    details: lines.map((l) => `${l.quantity} ${l.unit} ${l.name}`).join(", "),
  });
  revalidatePath("/official/resources");
  revalidatePath("/authority/resources");
  return { success: "Request submitted to the district control room for approval." };
}

export async function updateTask(formData: FormData) {
  const user = await requireUser(["official"]);
  const taskId = Number(formData.get("taskId"));
  const status = str(formData, "status");
  const notes = str(formData, "notes");
  if (!["OPEN", "IN_PROGRESS", "DONE"].includes(status)) {
    redirect(`/official/tasks?error=${encodeURIComponent("Invalid task status.")}`);
  }
  const rows = await db.select().from(tasks).where(eq(tasks.id, taskId)).limit(1);
  const task = rows[0];
  if (!task) redirect(`/official/tasks?error=${encodeURIComponent("Task not found.")}`);
  if (task.assigneeId !== user.id && user.officialType !== "field_official") {
    redirect(`/official/tasks?error=${encodeURIComponent("Volunteers can only update their own tasks.")}`);
  }
  await db
    .update(tasks)
    .set({ status: status as "OPEN" | "IN_PROGRESS" | "DONE", notes: notes || task.notes, updatedAt: new Date() })
    .where(eq(tasks.id, taskId));
  await logAudit({
    actorId: user.id,
    actorName: user.fullName,
    actorRole: user.role,
    action: "TASK_UPDATED",
    entityType: "task",
    entityId: String(taskId),
    details: `${task.title} → ${status}${notes ? ` — ${notes}` : ""}`,
  });
  revalidatePath("/official/tasks");
  revalidatePath("/official/dashboard");
  redirect(`/official/tasks?msg=${encodeURIComponent("Task updated.")}`);
}

export async function setAvailability(formData: FormData) {
  const user = await requireUser(["official"]);
  const availability = str(formData, "availability");
  if (!["AVAILABLE", "ON_DUTY", "OFF_DUTY"].includes(availability)) {
    redirect(`/official/profile?error=${encodeURIComponent("Select a valid availability status.")}`);
  }
  await db
    .update(users)
    .set({ availability: availability as "AVAILABLE" | "ON_DUTY" | "OFF_DUTY", updatedAt: new Date() })
    .where(eq(users.id, user.id));
  await logAudit({
    actorId: user.id,
    actorName: user.fullName,
    actorRole: user.role,
    action: "AVAILABILITY_UPDATED",
    entityType: "user",
    entityId: String(user.id),
    details: `Availability set to ${availability}.`,
  });
  revalidatePath("/official/profile");
  redirect(`/official/profile?msg=${encodeURIComponent("Availability updated.")}`);
}

export async function updateVolunteerTaskByOfficial(formData: FormData) {
  const user = await requireUser(["official"]);
  const taskId = Number(formData.get("taskId"));
  const assigneeId = Number(formData.get("assigneeId"));
  const rows = await db.select().from(tasks).where(eq(tasks.id, taskId)).limit(1);
  const task = rows[0];
  if (!task) redirect(`/official/tasks?error=${encodeURIComponent("Task not found.")}`);
  const volunteer = await db.select().from(users).where(eq(users.id, assigneeId)).limit(1);
  await db
    .update(tasks)
    .set({ assigneeId, assigneeName: volunteer[0]?.fullName ?? task.assigneeName, updatedAt: new Date() })
    .where(eq(tasks.id, taskId));
  if (volunteer[0]) {
    await notify({
      userId: volunteer[0].id,
      title: "New task assigned",
      body: `${user.fullName} assigned you: ${task.title}`,
      kind: "info",
      incidentId: task.incidentId,
    });
  }
  await logAudit({
    actorId: user.id,
    actorName: user.fullName,
    actorRole: user.role,
    action: "TASK_REASSIGNED",
    entityType: "task",
    entityId: String(taskId),
    details: `${task.title} → ${volunteer[0]?.fullName ?? assigneeId}`,
  });
  revalidatePath("/official/tasks");
  redirect(`/official/tasks?msg=${encodeURIComponent("Task reassigned.")}`);
}
