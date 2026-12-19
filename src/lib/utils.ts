import type { AlertSeverity, IncidentStatus, Priority } from "@/db/schema";

export function cn(...classes: (string | false | null | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

export const INCIDENT_FLOW: IncidentStatus[] = [
  "SUBMITTED",
  "UNDER_VERIFICATION",
  "VERIFIED",
  "ASSIGNED",
  "IN_PROGRESS",
  "RESOLVED",
];

export const STATUS_LABEL: Record<IncidentStatus, string> = {
  SUBMITTED: "Submitted",
  UNDER_VERIFICATION: "Under verification",
  VERIFIED: "Verified",
  ASSIGNED: "Assigned",
  IN_PROGRESS: "In progress",
  RESOLVED: "Resolved",
  REJECTED: "Rejected",
};

export const STATUS_TONE: Record<IncidentStatus, string> = {
  SUBMITTED: "bg-slate-100 text-slateblue ring-slate-200",
  UNDER_VERIFICATION: "bg-amber-50 text-amber-700 ring-amber-200",
  VERIFIED: "bg-teal/10 text-teal ring-teal/25",
  ASSIGNED: "bg-indigo-50 text-indigo-700 ring-indigo-200",
  IN_PROGRESS: "bg-orange-50 text-emergency ring-orange-200",
  RESOLVED: "bg-teal/10 text-teal ring-teal/25",
  REJECTED: "bg-critical/10 text-critical ring-critical/25",
};

export const PRIORITY_TONE: Record<Priority, string> = {
  LOW: "bg-slate-100 text-slateblue ring-slate-200",
  MEDIUM: "bg-sky-50 text-sky-700 ring-sky-200",
  HIGH: "bg-orange-50 text-emergency ring-orange-200",
  CRITICAL: "bg-critical/10 text-critical ring-critical/25",
};

export const PRIORITY_SCORE: Record<Priority, number> = { LOW: 1, MEDIUM: 2, HIGH: 3, CRITICAL: 4 };

export const SEVERITY_OPTIONS: Priority[] = ["LOW", "MEDIUM", "HIGH", "CRITICAL"];
export const CATEGORY_OPTIONS = [
  "Flood",
  "Cyclone",
  "Landslide",
  "Fire",
  "Earthquake",
  "Tsunami",
  "Heatwave",
  "Industrial accident",
  "Road accident",
  "Other",
];
export const ASSISTANCE_OPTIONS = [
  "Rescue",
  "Medical aid",
  "Evacuation",
  "Food & water",
  "Shelter",
  "Search & missing person",
  "Clearing debris",
  "Other",
];
export const DISTRICTS = [
  "Cuddalore",
  "Chidambaram",
  "Panruti",
  "Nellikuppam",
  "Virudhachalam",
  "Nagapattinam",
  "Nilgiris",
  "Chennai",
];

export const ALERT_TONE: Record<AlertSeverity, string> = {
  ADVISORY: "bg-sky-50 text-sky-700 ring-sky-200",
  WATCH: "bg-amber-50 text-amber-700 ring-amber-200",
  WARNING: "bg-orange-50 text-emergency ring-orange-200",
  EMERGENCY: "bg-critical/10 text-critical ring-critical/25",
};

export function formatDate(value: Date | string | null | undefined) {
  if (!value) return "—";
  const date = typeof value === "string" ? new Date(value) : value;
  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

export function formatDay(value: Date | string | null | undefined) {
  if (!value) return "—";
  const date = typeof value === "string" ? new Date(value) : value;
  return date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

export function timeAgo(value: Date | string | null | undefined) {
  if (!value) return "—";
  const date = typeof value === "string" ? new Date(value) : value;
  const diff = Date.now() - date.getTime();
  const mins = Math.round(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.round(hours / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
}

export function pct(value: number, total: number) {
  if (!total) return 0;
  return Math.round((value / total) * 100);
}

export function haversineKm(aLat: number, aLng: number, bLat: number, bLng: number) {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(bLat - aLat);
  const dLng = toRad(bLng - aLng);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(aLat)) * Math.cos(toRad(bLat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(email.trim());
}

export function isValidMobile(mobile: string) {
  return /^[6-9]\d{9}$/.test(mobile.replace(/[^0-9]/g, "").slice(-10));
}

export function passwordIssues(password: string) {
  const issues: string[] = [];
  if (password.length < 8) issues.push("at least 8 characters");
  if (!/[A-Z]/.test(password)) issues.push("one uppercase letter");
  if (!/[a-z]/.test(password)) issues.push("one lowercase letter");
  if (!/[0-9]/.test(password)) issues.push("one number");
  if (!/[^A-Za-z0-9]/.test(password)) issues.push("one special character");
  return issues;
}

export function passwordStrength(password: string) {
  let score = 0;
  if (password.length >= 8) score++;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;
  const labels = ["Too weak", "Weak", "Fair", "Good", "Strong"];
  return { score, label: labels[score] };
}

export function truncate(value: string, max = 140) {
  if (value.length <= max) return value;
  return `${value.slice(0, max - 1)}…`;
}

export function statusIndex(status: IncidentStatus) {
  if (status === "REJECTED") return -1;
  return INCIDENT_FLOW.indexOf(status);
}
