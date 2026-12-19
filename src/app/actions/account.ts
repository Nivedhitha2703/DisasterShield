"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq, isNull, or } from "drizzle-orm";
import { db } from "@/db";
import { notifications, users } from "@/db/schema";
import { requireUser, verifyPassword } from "@/lib/auth";
import { hashPassword } from "@/lib/auth";
import { logAudit } from "@/lib/data";
import { passwordIssues } from "@/lib/utils";

export type AccountState = { error?: string; success?: string; fieldErrors?: Record<string, string> };

export async function updateProfile(_prev: AccountState, formData: FormData): Promise<AccountState> {
  const user = await requireUser();
  const fullName = String(formData.get("fullName") ?? "").trim();
  const mobile = String(formData.get("mobile") ?? "").trim().replace(/[^0-9]/g, "").slice(-10);
  const location = String(formData.get("location") ?? "").trim();
  const fieldErrors: Record<string, string> = {};
  if (fullName.length < 3) fieldErrors.fullName = "Enter your full name.";
  if (!/^[6-9]\d{9}$/.test(mobile)) fieldErrors.mobile = "Enter a valid 10-digit Indian mobile number.";
  if (!location) fieldErrors.location = "Enter your town or locality.";
  if (Object.keys(fieldErrors).length) return { error: "Please correct the highlighted fields.", fieldErrors };
  await db.update(users).set({ fullName, mobile, location, updatedAt: new Date() }).where(eq(users.id, user.id));
  await logAudit({
    actorId: user.id,
    actorName: fullName,
    actorRole: user.role,
    action: "PROFILE_UPDATED",
    entityType: "user",
    entityId: String(user.id),
    details: "Contact details updated by the account owner.",
  });
  revalidatePath(`/${user.role === "authority" ? "authority" : user.role}/profile`);
  return { success: "Profile updated." };
}

export async function changePassword(_prev: AccountState, formData: FormData): Promise<AccountState> {
  const user = await requireUser();
  const current = String(formData.get("current") ?? "");
  const next = String(formData.get("next") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  const rows = await db.select({ passwordHash: users.passwordHash }).from(users).where(eq(users.id, user.id)).limit(1);
  if (!rows[0] || !verifyPassword(current, rows[0].passwordHash)) {
    return { error: "Your current password is incorrect." };
  }
  const issues = passwordIssues(next);
  if (issues.length) return { error: `New password needs ${issues.join(", ")}.` };
  if (next !== confirm) return { error: "New password and confirmation do not match." };
  if (next === current) return { error: "Choose a password different from your current one." };
  await db.update(users).set({ passwordHash: hashPassword(next), updatedAt: new Date() }).where(eq(users.id, user.id));
  await logAudit({
    actorId: user.id,
    actorName: user.fullName,
    actorRole: user.role,
    action: "PASSWORD_CHANGED",
    entityType: "user",
    entityId: String(user.id),
    details: "Account owner changed their password.",
  });
  return { success: "Password changed. Use the new password next time you sign in." };
}

export async function markNotificationsRead() {
  const user = await requireUser();
  await db
    .update(notifications)
    .set({ isRead: true })
    .where(or(eq(notifications.userId, user.id), and(isNull(notifications.userId), eq(notifications.audienceRole, user.role))));
  revalidatePath(`/${user.role}/notifications`);
  revalidatePath(`/${user.role}/dashboard`);
  if (user.role === "authority") revalidatePath("/authority");
  redirect(`/${user.role === "authority" ? "authority" : user.role}/notifications?msg=` + encodeURIComponent("All notifications marked as read."));
}
