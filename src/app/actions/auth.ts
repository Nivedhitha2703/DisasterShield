"use server";

import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { auditLogs, notifications, users, type Role } from "@/db/schema";
import {
  DASHBOARD_BY_ROLE,
  createSession,
  destroySession,
  hashPassword,
  verifyPassword,
} from "@/lib/auth";
import { DEMO } from "@/lib/seed";
import { isValidEmail, isValidMobile, passwordIssues } from "@/lib/utils";

export type AuthState = {
  error?: string;
  fieldErrors?: Record<string, string>;
  success?: string;
  notice?: string;
};

const text = (formData: FormData, key: string) => String(formData.get(key) ?? "").trim();

export async function registerCitizen(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const fullName = text(formData, "fullName");
  const email = text(formData, "email").toLowerCase();
  const mobile = text(formData, "mobile");
  const location = text(formData, "location");
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  const fieldErrors: Record<string, string> = {};

  if (fullName.length < 3) fieldErrors.fullName = "Enter your full name (at least 3 characters).";
  if (!isValidEmail(email)) fieldErrors.email = "Enter a valid email address.";
  if (!isValidMobile(mobile)) fieldErrors.mobile = "Enter a valid 10-digit Indian mobile number.";
  if (!location) fieldErrors.location = "Enter your town or locality so responders can reach you.";
  const issues = passwordIssues(password);
  if (issues.length) fieldErrors.password = `Password needs ${issues.join(", ")}.`;
  if (password !== confirm) fieldErrors.confirm = "Passwords do not match.";
  if (Object.keys(fieldErrors).length) {
    return { error: "Please correct the highlighted fields.", fieldErrors };
  }

  const existing = await db.select({ id: users.id, role: users.role }).from(users).where(eq(users.email, email)).limit(1);
  if (existing.length) {
    return {
      error: "An account already exists with this email.",
      fieldErrors: { email: "This email is already registered. Sign in instead." },
    };
  }

  let userId: number;
  try {
    const [row] = await db
      .insert(users)
      .values({
        role: "citizen",
        fullName,
        email,
        mobile: mobile.replace(/[^0-9]/g, "").slice(-10),
        passwordHash: hashPassword(password),
        location,
        status: "active",
      })
      .returning({ id: users.id });
    userId = row.id;
  } catch {
    return { error: "We could not create your account because the email is already registered. Please sign in." };
  }

  await db.insert(auditLogs).values({
    actorId: userId,
    actorName: fullName,
    actorRole: "citizen",
    action: "CITIZEN_REGISTERED",
    entityType: "user",
    entityId: String(userId),
    details: `Citizen account created for ${email}.`,
  });
  await db.insert(notifications).values({
    userId,
    title: "Welcome to DISASTERSHIELD",
    body: "Your citizen account is active. Save 112 and 1078, and keep your emergency kit ready.",
    kind: "success",
  });

  await createSession(userId, false, null);
  redirect(`/citizen/dashboard?msg=${encodeURIComponent("Account created successfully. You are now signed in.")}`);
}

export async function requestOfficialAccess(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const fullName = text(formData, "fullName");
  const email = text(formData, "email").toLowerCase();
  const mobile = text(formData, "mobile");
  const designation = text(formData, "designation");
  const department = text(formData, "department");
  const employeeId = text(formData, "employeeId");
  const officialType = text(formData, "officialType") === "volunteer" ? "volunteer" : "field_official";
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  const fieldErrors: Record<string, string> = {};

  if (fullName.length < 3) fieldErrors.fullName = "Enter your full name.";
  if (!isValidEmail(email)) fieldErrors.email = "Enter a valid official email address.";
  if (!isValidMobile(mobile)) fieldErrors.mobile = "Enter a valid 10-digit mobile number.";
  if (designation.length < 2) fieldErrors.designation = "Enter your designation.";
  if (department.length < 2) fieldErrors.department = "Enter your department or organisation.";
  if (employeeId.length < 4) fieldErrors.employeeId = "Enter a valid employee / volunteer identification number.";
  const issues = passwordIssues(password);
  if (issues.length) fieldErrors.password = `Password needs ${issues.join(", ")}.`;
  if (password !== confirm) fieldErrors.confirm = "Passwords do not match.";
  if (Object.keys(fieldErrors).length) return { error: "Please correct the highlighted fields.", fieldErrors };

  const existing = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
  if (existing.length) {
    return { error: "An account already exists with this email.", fieldErrors: { email: "This email is already registered." } };
  }

  const [row] = await db
    .insert(users)
    .values({
      role: "official",
      fullName,
      email,
      mobile: mobile.replace(/[^0-9]/g, "").slice(-10),
      passwordHash: hashPassword(password),
      designation,
      department,
      employeeId,
      officialType,
      status: "pending",
      availability: "AVAILABLE",
    })
    .returning({ id: users.id });

  await db.insert(auditLogs).values({
    actorId: row.id,
    actorName: fullName,
    actorRole: "official",
    action: "OFFICIAL_ACCESS_REQUESTED",
    entityType: "user",
    entityId: String(row.id),
    details: `${officialType === "volunteer" ? "Volunteer" : "Field official"} access requested for ${department} (${employeeId}).`,
  });
  await db.insert(notifications).values({
    audienceRole: "authority",
    title: "New access request awaiting approval",
    body: `${fullName} (${officialType === "volunteer" ? "Volunteer" : "Field official"}) from ${department} has requested official access.`,
    kind: "warning",
  });

  redirect(`/pending-approval?name=${encodeURIComponent(fullName)}&kind=official`);
}

export async function signIn(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = text(formData, "email").toLowerCase();
  const password = String(formData.get("password") ?? "");
  const remember = formData.get("remember") === "on";
  if (!isValidEmail(email) || !password) {
    return { error: "Enter a valid email and password." };
  }
  const rows = await db.select().from(users).where(eq(users.email, email)).limit(1);
  const user = rows[0];
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return { error: "Incorrect email or password. Please try again." };
  }
  if (user.status === "pending") {
    await createSession(user.id, remember, null);
    redirect("/pending-approval");
  }
  if (user.status !== "active") {
    return { error: "This account is not active. Contact the district control room on 1078." };
  }
  await createSession(user.id, remember, null);
  await db.insert(auditLogs).values({
    actorId: user.id,
    actorName: user.fullName,
    actorRole: user.role,
    action: "SIGN_IN",
    entityType: "session",
    entityId: null,
    details: `${user.role} signed in.`,
  });
  redirect(DASHBOARD_BY_ROLE[user.role as Role]);
}

export async function signOut() {
  const { getSessionUser } = await import("@/lib/auth");
  const user = await getSessionUser();
  if (user) {
    await db.insert(auditLogs).values({
      actorId: user.id,
      actorName: user.fullName,
      actorRole: user.role,
      action: "SIGN_OUT",
      entityType: "session",
      entityId: null,
      details: "Secure logout.",
    });
  }
  await destroySession();
  redirect("/login?msg=" + encodeURIComponent("You have been signed out securely."));
}

export async function requestPasswordReset(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = text(formData, "email").toLowerCase();
  if (!isValidEmail(email)) return { error: "Enter a valid account email." };
  const rows = await db.select({ id: users.id, fullName: users.fullName }).from(users).where(eq(users.email, email)).limit(1);
  if (!rows.length) return { error: "No account found with that email." };
  await db.insert(notifications).values({
    audienceRole: "authority",
    title: "Password reset request",
    body: `${rows[0].fullName} (${email}) has requested a password reset through the sign-in page.`,
    kind: "warning",
  });
  await db.insert(auditLogs).values({
    actorId: null,
    actorName: email,
    actorRole: "citizen",
    action: "PASSWORD_RESET_REQUESTED",
    entityType: "user",
    entityId: String(rows[0].id),
    details: "Reset request logged for administrator action.",
  });
  return {
    success:
      "Reset request logged. This environment has no email service configured, so a district administrator will verify your identity and set a new temporary password from User Management. Call 1078 for urgent access.",
  };
}

export async function demoSignIn(formData: FormData) {
  const role = String(formData.get("role") ?? "");
  const email =
    role === "authority"
      ? DEMO.authority
      : role === "official"
        ? DEMO.official
        : role === "volunteer"
          ? DEMO.volunteer
          : DEMO.citizen;
  const rows = await db.select().from(users).where(eq(users.email, email)).limit(1);
  if (!rows.length) redirect("/login?error=" + encodeURIComponent("Demonstration accounts are not provisioned yet. Reload in a moment."));
  const user = rows[0];
  if (user.status === "pending") {
    await createSession(user.id, false, null);
    redirect("/pending-approval");
  }
  await createSession(user.id, false, "demo-sign-in");
  await db.insert(auditLogs).values({
    actorId: user.id,
    actorName: user.fullName,
    actorRole: user.role,
    action: "DEMO_SIGN_IN",
    entityType: "session",
    entityId: null,
    details: "Signed in through the labelled demonstration access panel.",
  });
  redirect(DASHBOARD_BY_ROLE[user.role as Role]);
}
