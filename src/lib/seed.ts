import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  alerts,
  allocations,
  auditLogs,
  incidentUpdates,
  incidents,
  notifications,
  resourceRequests,
  resources,
  riskAssessments,
  sessions,
  settings,
  shelters,
  tasks,
  teams,
  users,
  type IncidentStatus,
  type Priority,
  type Role,
} from "@/db/schema";
import { hashPassword } from "@/lib/auth";

export const DEMO = {
  citizen: "priya.citizen@disastershield.demo",
  volunteer: "vani.volunteer@disastershield.demo",
  official: "karthik.subramanian@disastershield.demo",
  authority: "authority@disastershield.demo",
  password: "Demo@12345",
};

export const DEMO_LABEL = "Demonstration data — simulated for evaluation";

const SEED_VERSION = "disastershield-2026-v1";
const PASSWORD = hashPassword(DEMO.password);

type ActorKey = "authority" | "control" | "karthik" | "meena" | "arjun" | "vani" | "priya" | "ravi";

const minutesAgo = (mins: number) => new Date(Date.now() - mins * 60 * 1000);

let seedPromise: Promise<void> | null = null;

export function ensureSeeded() {
  if (!seedPromise) {
    seedPromise = runSeed().catch((error) => {
      seedPromise = null;
      console.error("[disastershield] seed failed", error);
    });
  }
  return seedPromise;
}

export async function resetDemoData() {
  await runSeed(true);
  seedPromise = Promise.resolve();
}

async function runSeed(force = false) {
  const existing = await db.select({ key: settings.key }).from(settings).where(eq(settings.key, "seed_version")).limit(1);
  const userCount = await db.select({ total: sql<number>`count(*)::int` }).from(users);
  if (!force && existing[0]?.key === SEED_VERSION && (userCount[0]?.total ?? 0) > 0) return;

  await db.execute(sql.raw(
    "truncate table audit_logs, incident_updates, incidents, notifications, resource_requests, allocations, tasks, resources, shelters, alerts, risk_assessments, teams, sessions, users, settings restart identity cascade",
  ));

  const people = [
    { key: "authority", role: "authority" as Role, fullName: "Aishwarya Menon", email: DEMO.authority, mobile: "9443000001", location: "Cuddalore", designation: "District Collector & DDMA Chairperson", department: "Cuddalore District Disaster Management Authority", employeeId: "DDMA-CUD-001", officialType: null, status: "active" as const, availability: "ON_DUTY" as const },
    { key: "control", role: "authority" as Role, fullName: "Sathish Kumar", email: "control.room@disastershield.demo", mobile: "9443000002", location: "Cuddalore", designation: "Control Room Officer", department: "District Emergency Operations Centre", employeeId: "DDMA-CUD-014", officialType: null, status: "active" as const, availability: "ON_DUTY" as const },
    { key: "karthik", role: "official" as Role, fullName: "Karthik Subramanian", email: DEMO.official, mobile: "9443000101", location: "Cuddalore", designation: "Rescue Team Lead — SDRF", department: "State Disaster Response Force, Cuddalore", employeeId: "SDRF-CUD-007", officialType: "field_official" as const, status: "active" as const, availability: "ON_DUTY" as const },
    { key: "meena", role: "official" as Role, fullName: "Meena Devi", email: "meena.devi@disastershield.demo", mobile: "9443000102", location: "Cuddalore", designation: "Medical Officer — Fire & Rescue", department: "Tamil Nadu Fire & Rescue Services", employeeId: "TNFRS-CUD-021", officialType: "field_official" as const, status: "active" as const, availability: "ON_DUTY" as const },
    { key: "vani", role: "official" as Role, fullName: "Vani Krishnan", email: DEMO.volunteer, mobile: "9443000103", location: "Cuddalore", designation: "Community Volunteer", department: "Cuddalore District Volunteer Corps", employeeId: "VOL-CUD-118", officialType: "volunteer" as const, status: "active" as const, availability: "ON_DUTY" as const },
    { key: "arjun", role: "official" as Role, fullName: "Arjun Raj", email: "arjun.raj@disastershield.demo", mobile: "9443000104", location: "Nellikuppam", designation: "Volunteer — Coastal Unit", department: "Cuddalore District Volunteer Corps", employeeId: "VOL-CUD-121", officialType: "volunteer" as const, status: "active" as const, availability: "AVAILABLE" as const },
    { key: "suresh", role: "official" as Role, fullName: "Suresh Babu", email: "suresh.babu@disastershield.demo", mobile: "9443000105", location: "Panruti", designation: "Volunteer Applicant", department: "Panruti Town Panchayat", employeeId: "VOL-PAN-204", officialType: "volunteer" as const, status: "pending" as const, availability: "AVAILABLE" as const },
    { key: "priya", role: "citizen" as Role, fullName: "Priya Selvam", email: DEMO.citizen, mobile: "9443000201", location: "Annamalai Nagar, Cuddalore", designation: null, department: null, employeeId: null, officialType: null, status: "active" as const, availability: "AVAILABLE" as const },
    { key: "ravi", role: "citizen" as Role, fullName: "Ravi Kumar", email: "ravi.kumar@disastershield.demo", mobile: "9443000202", location: "Panruti", designation: null, department: null, employeeId: null, officialType: null, status: "active" as const, availability: "AVAILABLE" as const },
  ];

  const actorIds = new Map<ActorKey, { id: number; name: string; role: Role }>();
  for (const person of people) {
    const [row] = await db
      .insert(users)
      .values({
        role: person.role,
        fullName: person.fullName,
        email: person.email,
        mobile: person.mobile,
        passwordHash: PASSWORD,
        location: person.location,
        designation: person.designation,
        department: person.department,
        employeeId: person.employeeId,
        officialType: person.officialType,
        status: person.status,
        availability: person.availability,
        createdAt: minutesAgo(60 * 24 * 30),
      })
      .returning({ id: users.id });
    actorIds.set(person.key as ActorKey, { id: row.id, name: person.fullName, role: person.role });
  }

  const teamRows = [
    { key: "alpha", name: "Alpha Rescue — SDRF", code: "TN-SDRF-ALPHA", type: "Rescue & Evacuation", status: "DEPLOYED" as const, leadName: "Karthik Subramanian", memberCount: 8, baseLocation: "Cuddalore Fire Station Campus", latitude: 11.748, longitude: 79.7714 },
    { key: "bravo", name: "Bravo Medical", code: "TN-FRS-BRAVO", type: "Medical Response", status: "DEPLOYED" as const, leadName: "Meena Devi", memberCount: 6, baseLocation: "Cuddalore Government Hospital", latitude: 11.7525, longitude: 79.7685 },
    { key: "charlie", name: "Charlie Search", code: "TN-VOL-CHARLIE", type: "Search & Rescue", status: "AVAILABLE" as const, leadName: "Praveen Kumar", memberCount: 5, baseLocation: "Nellikuppam Coastal Station", latitude: 11.7167, longitude: 79.7333 },
    { key: "delta", name: "Delta Relief", code: "TN-DD RELIEF", type: "Relief Distribution", status: "AVAILABLE" as const, leadName: "Lakshmi Narayanan", memberCount: 10, baseLocation: "Cuddalore District Control Room", latitude: 11.75, longitude: 79.76 },
  ];
  const teamIds = new Map<string, number>();
  for (const team of teamRows) {
    const [row] = await db.insert(teams).values({ ...team, district: "Cuddalore" }).returning({ id: teams.id });
    teamIds.set(team.key, row.id);
  }
  for (const [key, id] of teamIds) {
    if (key === "alpha" || key === "bravo") {
      await db.update(users).set({ teamId: id }).where(eq(users.email, key === "alpha" ? DEMO.official : "meena.devi@disastershield.demo"));
    }
  }

  const resourceRows = [
    { name: "Drinking water", category: "Water", unit: "litres", quantity: 4200, allocated: 800, location: "DDMA central godown, Cuddalore", lowStockThreshold: 1000 },
    { name: "Food packets", category: "Food", unit: "packets", quantity: 3100, allocated: 600, location: "DDMA central godown, Cuddalore", lowStockThreshold: 500 },
    { name: "Rescue boats", category: "Equipment", unit: "units", quantity: 6, allocated: 2, location: "Nellikuppam jetty", lowStockThreshold: 2 },
    { name: "Life jackets", category: "Equipment", unit: "units", quantity: 240, allocated: 45, location: "Alpha Rescue store", lowStockThreshold: 40 },
    { name: "Medical kits", category: "Medical", unit: "kits", quantity: 180, allocated: 30, location: "Cuddalore Government Hospital", lowStockThreshold: 30 },
    { name: "Tarpaulin sheets", category: "Shelter", unit: "units", quantity: 320, allocated: 60, location: "Delta Relief store", lowStockThreshold: 60 },
    { name: "Blankets", category: "Shelter", unit: "units", quantity: 560, allocated: 100, location: "Town Hall shelter store", lowStockThreshold: 100 },
    { name: "High-capacity pumps", category: "Equipment", unit: "units", quantity: 4, allocated: 1, location: "Cuddalore Municipality", lowStockThreshold: 2 },
    { name: "Baby food kits", category: "Food", unit: "kits", quantity: 90, allocated: 0, location: "DDMA central godown, Cuddalore", lowStockThreshold: 20 },
    { name: "Solar lamps", category: "Equipment", unit: "units", quantity: 140, allocated: 20, location: "District supply van", lowStockThreshold: 25 },
  ];
  const resourceIds = new Map<string, number>();
  for (const row of resourceRows) {
    const [inserted] = await db.insert(resources).values(row).returning({ id: resources.id });
    resourceIds.set(row.name, inserted.id);
  }

  await db.insert(shelters).values([
    { name: "Cuddalore Town Hall Shelter", district: "Cuddalore", address: "Town Hall Campus, Kachcheri Road, Cuddalore", latitude: 11.7508, longitude: 79.7714, capacity: 800, occupancy: 512, status: "OPEN", facilities: "Drinking water, toilets, medical desk, community kitchen, power backup", contact: "1078 (DDMA control room)" },
    { name: "Chidambaram Relief Camp", district: "Chidambaram", address: "Municipal Middle School, Chidambaram", latitude: 11.3994, longitude: 79.6922, capacity: 600, occupancy: 240, status: "OPEN", facilities: "Drinking water, toilets, crèche, medical desk", contact: "1078 (DDMA control room)" },
    { name: "Panruti Community Centre", district: "Panruti", address: "Community Centre, Main Road, Panruti", latitude: 11.7776, longitude: 79.5547, capacity: 450, occupancy: 388, status: "OPEN", facilities: "Drinking water, toilets, kitchen, phone charging", contact: "1078 (DDMA control room)" },
    { name: "Nellikuppam Fishermen's Hall", district: "Nellikuppam", address: "Fishermen's Hall, Nellikuppam", latitude: 11.7167, longitude: 79.7333, capacity: 350, occupancy: 120, status: "OPEN", facilities: "Drinking water, toilets, boat mooring assistance", contact: "1078 (DDMA control room)" },
    { name: "Virudhachalam Municipal Shelter", district: "Virudhachalam", address: "Municipal Office Annex, Virudhachalam", latitude: 11.5147, longitude: 79.3917, capacity: 500, occupancy: 96, status: "OPEN", facilities: "Drinking water, toilets, medical desk", contact: "1078 (DDMA control room)" },
    { name: "Nagapattinam Coastal Shelter", district: "Nagapattinam", address: "Coastal Community Hall, Nagapattinam", latitude: 10.7672, longitude: 79.8444, capacity: 700, occupancy: 640, status: "OPEN", facilities: "Drinking water, toilets, kitchen, medical desk", contact: "1078 (DDMA control room)" },
  ]);

  await db.insert(alerts).values([
    { title: "Heavy Rainfall Alert — Cuddalore & Nagapattinam", summary: "Orange bulletin: extremely heavy rainfall likely over the next 24 hours in north coastal Tamil Nadu. Residents of low-lying wards should keep emergency kits ready and monitor the district control room.", severity: "WARNING", category: "Weather", district: "Cuddalore", source: "District Emergency Operations Centre (demonstration data)", isActive: true, createdById: actorIds.get("authority")?.id ?? null, createdAt: minutesAgo(210) },
    { title: "Flood Watch — Pennaiyar Basin", summary: "River levels rising steadily. Two rescue boats pre-positioned at Annamalai Nagar and Nellikuppam. Avoid crossing the Pennaiyar causeway after dark.", severity: "WATCH", category: "Flood", district: "Cuddalore", source: "District Emergency Operations Centre (demonstration data)", isActive: true, createdById: actorIds.get("authority")?.id ?? null, createdAt: minutesAgo(520) },
    { title: "Shelter Readiness Review — Coastal Blocks", summary: "All six designated shelters inspected. Panruti Community Centre is nearing capacity; overflow arrangements are on standby.", severity: "ADVISORY", category: "Preparedness", district: "Panruti", source: "District Emergency Operations Centre (demonstration data)", isActive: true, createdById: actorIds.get("control")?.id ?? null, createdAt: minutesAgo(60 * 26) },
    { title: "Heat Advisory — Virudhachalam", summary: "Maximum temperature expected to rise. Avoid outdoor work between 12:00 and 15:30 and hydrate regularly.", severity: "ADVISORY", category: "Heatwave", district: "Virudhachalam", source: "District Emergency Operations Centre (demonstration data)", isActive: false, createdById: actorIds.get("control")?.id ?? null, createdAt: minutesAgo(60 * 74) },
  ]);

  const incidentSeeds: {
    key: string;
    incidentId: string;
    reporter: ActorKey;
    category: string;
    description: string;
    locationName: string;
    latitude: number;
    longitude: number;
    district: string;
    affected: number;
    assistance: string;
    severity: Priority;
    status: IncidentStatus;
    hoursAgo: number;
    score: number;
    priority: Priority;
    reasons: string;
    team?: string;
    duplicateOf?: string;
    duplicateScore?: number;
    rejectionReason?: string;
    resolutionNotes?: string;
  }[] = [
    {
      key: "flood1",
      incidentId: "DS-2026-0101",
      reporter: "priya",
      category: "Flood",
      description:
        "Flood water entering houses in Annamalai Nagar near the Pennaiyar distributary. About 12 families are stranded on the first floor and one elderly resident needs medical attention. The current is rising quickly and the approach road is submerged.",
      locationName: "Annamalai Nagar, Cuddalore (near Pennaiyar distributary)",
      latitude: 11.748,
      longitude: 79.7714,
      district: "Cuddalore",
      affected: 42,
      assistance: "Rescue",
      severity: "CRITICAL",
      status: "IN_PROGRESS",
      hoursAgo: 6,
      score: 88,
      priority: "CRITICAL",
      reasons: "Reporter severity CRITICAL (+48); 42 people affected (+13); Assistance type Rescue (+26); vulnerable group reported (+10); rule-based triage score 88/100 → suggested priority CRITICAL",
      team: "alpha",
    },
    {
      key: "flood2",
      incidentId: "DS-2026-0102",
      reporter: "ravi",
      category: "Flood",
      description:
        "Water level rising in the street behind Annamalai Nagar, near the same distributary. Several houses are affected and families are moving belongings upstairs.",
      locationName: "Annamalai Nagar 2nd Street, Cuddalore",
      latitude: 11.7491,
      longitude: 79.7728,
      district: "Cuddalore",
      affected: 18,
      assistance: "Evacuation",
      severity: "HIGH",
      status: "UNDER_VERIFICATION",
      hoursAgo: 4,
      score: 66,
      priority: "HIGH",
      reasons: "Reporter severity HIGH (+36); 18 people affected (+10); Assistance type Evacuation (+22); report not yet verified (−6); triage score 66/100 → suggested priority HIGH",
      duplicateOf: "DS-2026-0101",
      duplicateScore: 86,
    },
    {
      key: "fire1",
      incidentId: "DS-2026-0103",
      reporter: "ravi",
      category: "Fire",
      description:
        "Fire broke out in a thatched cluster of houses near the Chidambaram bus stand. Two houses are fully involved and there is a risk of spreading to adjacent shops.",
      locationName: "Bus Stand Back Street, Chidambaram",
      latitude: 11.3994,
      longitude: 79.6922,
      district: "Chidambaram",
      affected: 9,
      assistance: "Rescue",
      severity: "HIGH",
      status: "VERIFIED",
      hoursAgo: 3,
      score: 74,
      priority: "CRITICAL",
      reasons: "Reporter severity HIGH (+36); 9 people affected (+9); Assistance type Rescue (+26); triage score 74/100 → suggested priority CRITICAL",
    },
    {
      key: "cyclone1",
      incidentId: "DS-2026-0104",
      reporter: "priya",
      category: "Cyclone",
      description:
        "Several trees have fallen and a compound wall collapsed along the Panruti road after strong gusts. No injuries reported but the road is blocked.",
      locationName: "Panruti Main Road, near 4th Cross",
      latitude: 11.7776,
      longitude: 79.5547,
      district: "Panruti",
      affected: 6,
      assistance: "Clearing debris",
      severity: "MEDIUM",
      status: "SUBMITTED",
      hoursAgo: 1,
      score: 42,
      priority: "MEDIUM",
      reasons: "Reporter severity MEDIUM (+24); 6 people affected (+8); Assistance type Clearing debris (+8); report not yet verified (−6); triage score 42/100 → suggested priority MEDIUM",
    },
    {
      key: "rescue1",
      incidentId: "DS-2026-0105",
      reporter: "ravi",
      category: "Flood",
      description:
        "Two fishing families are stranded near the Nellikuppam backwater. Their boat engine failed and they are holding on to a jetty post. Requesting a rescue boat.",
      locationName: "Nellikuppam Backwater Jetty",
      latitude: 11.7167,
      longitude: 79.7333,
      district: "Nellikuppam",
      affected: 4,
      assistance: "Rescue",
      severity: "HIGH",
      status: "ASSIGNED",
      hoursAgo: 5,
      score: 68,
      priority: "HIGH",
      reasons: "Reporter severity HIGH (+36); 4 people affected (+6); Assistance type Rescue (+26); triage score 68/100 → suggested priority HIGH",
      team: "charlie",
    },
    {
      key: "medical1",
      incidentId: "DS-2026-0106",
      reporter: "priya",
      category: "Flood",
      description:
        "An elderly woman with breathing difficulty is stranded in a flooded house in Virudhachalam. Family is unable to move her through waist-deep water.",
      locationName: "Ward 7, Virudhachalam",
      latitude: 11.5147,
      longitude: 79.3917,
      district: "Virudhachalam",
      affected: 1,
      assistance: "Medical",
      severity: "HIGH",
      status: "IN_PROGRESS",
      hoursAgo: 9,
      score: 66,
      priority: "HIGH",
      reasons: "Reporter severity HIGH (+36); 1 person affected (+0); Assistance type Medical (+20); vulnerable group reported (+10); triage score 66/100 → suggested priority HIGH",
      team: "bravo",
    },
    {
      key: "tree1",
      incidentId: "DS-2026-0107",
      reporter: "ravi",
      category: "Other",
      description: "Tree branch blocking the pavement on Kachcheri Road after high winds. No injuries.",
      locationName: "Kachcheri Road, Cuddalore",
      latitude: 11.7508,
      longitude: 79.7685,
      district: "Cuddalore",
      affected: 0,
      assistance: "Clearing debris",
      severity: "LOW",
      status: "RESOLVED",
      hoursAgo: 52,
      score: 14,
      priority: "LOW",
      reasons: "Reporter severity LOW (+12); 0 people affected (+0); Assistance type Clearing debris (+8); triage score 14/100 → suggested priority LOW",
      team: "delta",
      resolutionNotes: "Municipal clearance crew removed the branch at 17:40. Road reopened to pedestrians.",
    },
    {
      key: "cyclone2",
      incidentId: "DS-2026-0108",
      reporter: "priya",
      category: "Cyclone",
      description: "Roof sheeting torn off two houses in a coastal hamlet. Families moved to the coastal shelter.",
      locationName: "Coastal Hamlet, Nagapattinam",
      latitude: 10.7672,
      longitude: 79.8444,
      district: "Nagapattinam",
      affected: 12,
      assistance: "Shelter",
      severity: "HIGH",
      status: "RESOLVED",
      hoursAgo: 74,
      score: 58,
      priority: "HIGH",
      reasons: "Reporter severity HIGH (+36); 12 people affected (+10); Assistance type Shelter (+12); triage score 58/100 → suggested priority HIGH",
      team: "delta",
      resolutionNotes: "Families accommodated at Nagapattinam Coastal Shelter; tarpaulin reinforcement completed.",
    },
    {
      key: "false1",
      incidentId: "DS-2026-0109",
      reporter: "ravi",
      category: "Fire",
      description: "Smoke reported from an empty plot — appears to be burning garden waste.",
      locationName: "Semmandalam, Cuddalore",
      latitude: 11.741,
      longitude: 79.789,
      district: "Cuddalore",
      affected: 0,
      assistance: "Other",
      severity: "LOW",
      status: "REJECTED",
      hoursAgo: 30,
      score: 6,
      priority: "LOW",
      reasons: "Reporter severity LOW (+12); 0 people affected (+0); Assistance type Other (+6); rejected by verifier",
      rejectionReason: "Field verification found garden waste being burned by the owner, no structures at risk. Closed with an advisory on open burning.",
    },
    {
      key: "landslide1",
      incidentId: "DS-2026-0110",
      reporter: "priya",
      category: "Landslide",
      description:
        "Mud and rocks have blocked the Kotagiri ghat road after continuous rain. Two vehicles are stranded and fresh cracks are visible on the slope above the road.",
      locationName: "Kotagiri Ghat Road, Nilgiris",
      latitude: 11.4102,
      longitude: 76.6939,
      district: "Nilgiris",
      affected: 7,
      assistance: "Rescue",
      severity: "CRITICAL",
      status: "UNDER_VERIFICATION",
      hoursAgo: 2,
      score: 84,
      priority: "CRITICAL",
      reasons: "Reporter severity CRITICAL (+48); 7 people affected (+8); Assistance type Rescue (+26); vulnerable group reported (+10); report not yet verified (−6); triage score 84/100 → suggested priority CRITICAL",
    },
  ];

  const incidentIds = new Map<string, number>();
  for (const seed of incidentSeeds) {
    const reporter = actorIds.get(seed.reporter)!;
    const createdAt = minutesAgo(seed.hoursAgo * 60);
    const [row] = await db
      .insert(incidents)
      .values({
        incidentId: seed.incidentId,
        reporterId: reporter.id,
        reporterName: reporter.name,
        reporterContact: people.find((p) => p.key === seed.reporter)?.mobile ?? "—",
        category: seed.category,
        description: seed.description,
        locationName: seed.locationName,
        latitude: seed.latitude,
        longitude: seed.longitude,
        district: seed.district,
        affectedPeople: seed.affected,
        assistance: seed.assistance,
        severity: seed.severity,
        status: seed.status,
        suggestedPriority: seed.priority,
        priorityScore: seed.score,
        priorityReason: seed.reasons,
        priorityApproved: seed.status !== "SUBMITTED" && seed.status !== "UNDER_VERIFICATION",
        duplicateOf: seed.duplicateOf ?? null,
        duplicateScore: seed.duplicateScore ?? null,
        assignedTeamId: seed.team ? teamIds.get(seed.team) ?? null : null,
        assignedAt: seed.team ? minutesAgo(seed.hoursAgo * 60 - 40) : null,
        verifiedAt: ["VERIFIED", "ASSIGNED", "IN_PROGRESS", "RESOLVED"].includes(seed.status) ? minutesAgo(seed.hoursAgo * 60 - 20) : null,
        resolvedAt: seed.status === "RESOLVED" ? minutesAgo(seed.hoursAgo * 60 - 600) : null,
        rejectionReason: seed.rejectionReason ?? null,
        resolutionNotes: seed.resolutionNotes ?? null,
        createdAt,
        updatedAt: createdAt,
      })
      .returning({ id: incidents.id });
    incidentIds.set(seed.key, row.id);
  }

  const update = (
    incidentKey: string,
    status: IncidentStatus,
    note: string,
    actor: ActorKey,
    mins: number,
  ) => {
    const actorInfo = actorIds.get(actor)!;
    return db.insert(incidentUpdates).values({
      incidentId: incidentIds.get(incidentKey)!,
      status,
      note,
      actorId: actorInfo.id,
      actorName: actorInfo.name,
      actorRole: actorInfo.role,
      createdAt: minutesAgo(mins),
    });
  };

  const t = (hours: number) => hours * 60;
  await Promise.all([
    update("flood1", "SUBMITTED", "Report received from citizen. Incident ID DS-2026-0101 generated by the platform.", "priya", t(6)),
    update("flood1", "UNDER_VERIFICATION", "Control room callback completed with the reporter. Location and affected population confirmed.", "control", t(5.6)),
    update("flood1", "VERIFIED", "Verified against field reports and duplicate screening. Priority CRITICAL approved by DDMA.", "authority", t(5.2)),
    update("flood1", "ASSIGNED", "Alpha Rescue — SDRF assigned. Two rescue boats dispatched from Cuddalore Fire Station.", "authority", t(4.8)),
    update("flood1", "IN_PROGRESS", "Team reached Annamalai Nagar. Evacuation of 12 families underway; medical triage started for the elderly resident.", "karthik", t(2.2)),
    update("flood2", "SUBMITTED", "Report received from citizen. Incident ID DS-2026-0102 generated.", "ravi", t(4)),
    update("flood2", "UNDER_VERIFICATION", "Flagged as a possible duplicate of DS-2026-0101 by the duplicate screening model. Awaiting verifier decision.", "control", t(3.4)),
    update("fire1", "SUBMITTED", "Report received from citizen. Incident ID DS-2026-0103 generated.", "ravi", t(3)),
    update("fire1", "UNDER_VERIFICATION", "Fire station intake confirmed smoke report from the bus stand area.", "control", t(2.7)),
    update("fire1", "VERIFIED", "Verified by district control room. Priority CRITICAL approved. Awaiting available fire tender.", "authority", t(2.2)),
    update("cyclone1", "SUBMITTED", "Report received from citizen. Incident ID DS-2026-0104 generated.", "priya", t(1)),
    update("rescue1", "SUBMITTED", "Report received from citizen. Incident ID DS-2026-0105 generated.", "ravi", t(5)),
    update("rescue1", "VERIFIED", "Coastal station confirmed two stranded families.", "authority", t(4.4)),
    update("rescue1", "ASSIGNED", "Charlie Search assigned with one rescue boat.", "authority", t(4.1)),
    update("medical1", "SUBMITTED", "Report received from citizen. Incident ID DS-2026-0106 generated.", "priya", t(9)),
    update("medical1", "VERIFIED", "Verified by district control room.", "authority", t(8.4)),
    update("medical1", "ASSIGNED", "Bravo Medical assigned with ambulance support.", "authority", t(8)),
    update("medical1", "IN_PROGRESS", "Medical team on site; patient stabilised and being moved to Government Hospital.", "meena", t(3.5)),
    update("tree1", "SUBMITTED", "Report received from citizen. Incident ID DS-2026-0107 generated.", "ravi", t(52)),
    update("tree1", "VERIFIED", "Verified by municipal control room.", "authority", t(51)),
    update("tree1", "ASSIGNED", "Delta Relief tasked with municipal clearance.", "authority", t(50)),
    update("tree1", "IN_PROGRESS", "Crew dispatched with cutters.", "vani", t(49)),
    update("tree1", "RESOLVED", "Branch cleared at 17:40. Road reopened to pedestrians.", "karthik", t(48)),
    update("cyclone2", "SUBMITTED", "Report received from citizen. Incident ID DS-2026-0108 generated.", "priya", t(74)),
    update("cyclone2", "RESOLVED", "Families accommodated at Nagapattinam Coastal Shelter; tarpaulin reinforcement completed.", "authority", t(62)),
    update("false1", "SUBMITTED", "Report received from citizen. Incident ID DS-2026-0109 generated.", "ravi", t(30)),
    update("false1", "REJECTED", "Field verification found garden waste being burned by the owner, no structures at risk. Closed with an advisory on open burning.", "authority", t(28)),
    update("landslide1", "SUBMITTED", "Report received from citizen. Incident ID DS-2026-0110 generated.", "priya", t(2)),
    update("landslide1", "UNDER_VERIFICATION", "Awaiting ghat road inspection team confirmation.", "control", t(1.5)),
  ]);

  await db.insert(tasks).values([
    { incidentId: incidentIds.get("flood1")!, title: "Evacuate 12 families from Annamalai Nagar", assigneeId: actorIds.get("vani")!.id, assigneeName: "Vani Krishnan", status: "IN_PROGRESS", priority: "CRITICAL", notes: "Use the rubber boat; assist elderly and children first. Report headcount when complete." },
    { incidentId: incidentIds.get("flood1")!, title: "Distribute drinking water to stranded households", assigneeId: actorIds.get("arjun")!.id, assigneeName: "Arjun Raj", status: "OPEN", priority: "HIGH", notes: "500 litres allocated pending authority approval." },
    { incidentId: incidentIds.get("flood1")!, title: "Medical triage for the elderly resident", assigneeId: actorIds.get("karthik")!.id, assigneeName: "Karthik Subramanian", status: "DONE", priority: "HIGH", notes: "Patient stabilised, oxygen administered, transport arranged." },
    { incidentId: incidentIds.get("medical1")!, title: "Shift patient to Government Hospital", assigneeId: actorIds.get("meena")!.id, assigneeName: "Meena Devi", status: "IN_PROGRESS", priority: "CRITICAL", notes: "Ambulance Bravo-2 en route, ETA 12 minutes." },
    { incidentId: incidentIds.get("rescue1")!, title: "Recover stranded fishing families", assigneeId: actorIds.get("arjun")!.id, assigneeName: "Arjun Raj", status: "OPEN", priority: "HIGH", notes: "Charlie Search on the jetty, awaiting boat crew." },
    { incidentId: incidentIds.get("tree1")!, title: "Clear fallen branch on Kachcheri Road", assigneeId: actorIds.get("vani")!.id, assigneeName: "Vani Krishnan", status: "DONE", priority: "LOW", notes: "Cleared and road reopened." },
  ]);

  await db.insert(resourceRequests).values([
    {
      incidentId: incidentIds.get("flood1")!,
      requestedById: actorIds.get("karthik")!.id,
      requestedByName: "Karthik Subramanian",
      items: [
        { resourceId: resourceIds.get("Drinking water")!, name: "Drinking water", quantity: 500, unit: "litres" },
        { resourceId: resourceIds.get("Food packets")!, name: "Food packets", quantity: 200, unit: "packets" },
        { resourceId: resourceIds.get("Life jackets")!, name: "Life jackets", quantity: 25, unit: "units" },
      ],
      status: "PENDING",
      note: "42 people affected in Annamalai Nagar. Evacuation underway; supplies needed at the shelter reception point.",
      createdAt: minutesAgo(120),
    },
    {
      incidentId: incidentIds.get("medical1")!,
      requestedById: actorIds.get("meena")!.id,
      requestedByName: "Meena Devi",
      items: [
        { resourceId: resourceIds.get("Medical kits")!, name: "Medical kits", quantity: 12, unit: "kits" },
        { resourceId: resourceIds.get("Blankets")!, name: "Blankets", quantity: 40, unit: "units" },
      ],
      status: "APPROVED",
      note: "Field medical post for Virudhachalam ward 7.",
      decisionNote: "Approved in full from district stock. Deliver with ambulance Bravo-2.",
      decidedById: actorIds.get("authority")!.id,
      decidedAt: minutesAgo(200),
      createdAt: minutesAgo(240),
    },
    {
      incidentId: incidentIds.get("rescue1")!,
      requestedById: actorIds.get("karthik")!.id,
      requestedByName: "Karthik Subramanian",
      items: [{ resourceId: resourceIds.get("Rescue boats")!, name: "Rescue boats", quantity: 3, unit: "units" }],
      status: "REJECTED",
      note: "Requested additional boats for the backwater.",
      decisionNote: "Only one additional boat is available; one boat is sufficient for four people. Re-raise if the operation expands.",
      decidedById: actorIds.get("authority")!.id,
      decidedAt: minutesAgo(300),
      createdAt: minutesAgo(330),
    },
  ]);

  await db.insert(allocations).values([
    { incidentId: incidentIds.get("medical1")!, resourceId: resourceIds.get("Medical kits")!, quantity: 12, status: "APPROVED", requestedById: actorIds.get("meena")!.id, approvedById: actorIds.get("authority")!.id, createdAt: minutesAgo(200) },
    { incidentId: incidentIds.get("medical1")!, resourceId: resourceIds.get("Blankets")!, quantity: 40, status: "APPROVED", requestedById: actorIds.get("meena")!.id, approvedById: actorIds.get("authority")!.id, createdAt: minutesAgo(200) },
    { incidentId: incidentIds.get("tree1")!, resourceId: resourceIds.get("Tarpaulin sheets")!, quantity: 6, status: "APPROVED", requestedById: actorIds.get("karthik")!.id, approvedById: actorIds.get("authority")!.id, createdAt: minutesAgo(2900) },
  ]);

  await db.insert(notifications).values([
    { userId: actorIds.get("priya")!.id, title: "Incident DS-2026-0101 received", body: "Your flood report from Annamalai Nagar has been registered. Track it from the citizen portal.", kind: "success", incidentId: incidentIds.get("flood1")!, createdAt: minutesAgo(360) },
    { userId: actorIds.get("priya")!.id, title: "Report verified", body: "DS-2026-0101 has been verified by the Cuddalore district control room and approved as CRITICAL priority.", kind: "success", incidentId: incidentIds.get("flood1")!, createdAt: minutesAgo(312) },
    { userId: actorIds.get("priya")!.id, title: "Rescue team assigned", body: "Alpha Rescue — SDRF is en route to Annamalai Nagar. Two rescue boats dispatched.", kind: "info", incidentId: incidentIds.get("flood1")!, createdAt: minutesAgo(288) },
    { userId: actorIds.get("priya")!.id, title: "Status updated: In progress", body: "Evacuation of 12 families is underway and medical triage has started.", kind: "info", incidentId: incidentIds.get("flood1")!, createdAt: minutesAgo(132) },
    { userId: null, audienceRole: "authority", title: "New incident awaiting verification", body: "DS-2026-0104 (Cyclone damage, Panruti) has been submitted and needs triage.", kind: "warning", incidentId: incidentIds.get("cyclone1")!, createdAt: minutesAgo(60) },
    { userId: null, audienceRole: "official", title: "New assignment — DS-2026-0101", body: "Alpha Rescue: flood evacuation in Annamalai Nagar. Acknowledge the assignment in your dashboard.", kind: "warning", incidentId: incidentIds.get("flood1")!, createdAt: minutesAgo(288) },
    { userId: actorIds.get("vani")!.id, title: "Task assigned", body: "Evacuate 12 families from Annamalai Nagar — priority CRITICAL.", kind: "info", incidentId: incidentIds.get("flood1")!, createdAt: minutesAgo(280) },
    { userId: actorIds.get("vani")!.id, title: "Resource request pending", body: "Drinking water (500 litres) for DS-2026-0101 is awaiting authority approval.", kind: "info", incidentId: incidentIds.get("flood1")!, createdAt: minutesAgo(120) },
    { userId: actorIds.get("karthik")!.id, title: "Resource request pending", body: "Your request for DS-2026-0101 is with the district control room.", kind: "info", incidentId: incidentIds.get("flood1")!, createdAt: minutesAgo(120) },
    { userId: actorIds.get("ravi")!.id, title: "Report under verification", body: "DS-2026-0102 is being checked against a nearby flood report (DS-2026-0101).", kind: "warning", incidentId: incidentIds.get("flood2")!, createdAt: minutesAgo(200) },
  ]);

  await db.insert(riskAssessments).values([
    {
      hazard: "Flood",
      district: "Cuddalore",
      location: "Annamalai Nagar & Pennaiyar basin low-lying wards, Cuddalore",
      latitude: 11.748,
      longitude: 79.7714,
      riskLevel: "HIGH",
      score: 68,
      // (flood screening record)
      factors: [
        { factor: "24-hour rainfall", weight: 30, detail: "186 mm recorded/forecast in the last 24 hours" },
        { factor: "River / drainage level", weight: 25, detail: "2.1 m above the danger mark reference" },
        { factor: "Low-lying elevation", weight: 20, detail: "Ground elevation 4 m — highly flood-prone" },
        { factor: "Distance to water body", weight: 15, detail: "0.4 km from the Pennaiyar distributary" },
        { factor: "Exposure", weight: 10, detail: "6,800 people per sq km in the assessment block" },
      ],
      dataSource: "Operator observations + documented terrain assumptions (screening model)",
      limitations: "Rule-based screening using operator-entered observations. Not an India Meteorological Department warning and not a substitute for field assessment.",
      createdAt: minutesAgo(90),
    },
    {
      hazard: "Landslide",
      district: "Nilgiris",
      location: "Kotagiri ghat road section 3",
      latitude: 11.4102,
      longitude: 76.6939,
      riskLevel: "HIGH",
      score: 71,
      factors: [
        { factor: "24-hour rainfall", weight: 35, detail: "128 mm in the last 24 hours" },
        { factor: "Slope gradient", weight: 30, detail: "42° slope angle" },
        { factor: "Soil saturation", weight: 20, detail: "78% saturation of topsoil" },
        { factor: "Vegetation cover loss", weight: 15, detail: "22% recent vegetation loss on the slope" },
      ],
      dataSource: "Operator observations + slope and rainfall thresholds (screening model)",
      limitations: "Rule-based screening using operator-entered observations. Not an official warning; field inspection required before closure decisions.",
      createdAt: minutesAgo(150),
    },
    {
      hazard: "Cyclone",
      district: "Nagapattinam",
      location: "Coastal hamlets of Nagapattinam block",
      latitude: 10.7672,
      longitude: 79.8444,
      riskLevel: "MEDIUM",
      score: 47,
      factors: [
        { factor: "Sustained wind speed", weight: 40, detail: "72 km/h sustained winds" },
        { factor: "Coastal proximity", weight: 25, detail: "1.2 km from the coastline" },
        { factor: "Forecast storm surge", weight: 20, detail: "0.6 m forecast surge height" },
        { factor: "Shelter readiness", weight: 15, detail: "80% of coastal shelters ready for occupancy" },
      ],
      dataSource: "Operator observations + documented wind and surge thresholds (screening model)",
      limitations: "Rule-based screening using operator-entered observations. Track the official IMD bulletin for warnings.",
      createdAt: minutesAgo(400),
    },
  ]);

  await db.insert(auditLogs).values([
    { actorId: actorIds.get("authority")!.id, actorName: "Aishwarya Menon", actorRole: "authority", action: "INCIDENT_VERIFIED", entityType: "incident", entityId: "DS-2026-0101", details: "Verified report and approved suggested CRITICAL priority (score 88).", createdAt: minutesAgo(312) },
    { actorId: actorIds.get("authority")!.id, actorName: "Aishwarya Menon", actorRole: "authority", action: "TEAM_ASSIGNED", entityType: "incident", entityId: "DS-2026-0101", details: "Assigned Alpha Rescue — SDRF (TN-SDRF-ALPHA).", createdAt: minutesAgo(288) },
    { actorId: actorIds.get("karthik")!.id, actorName: "Karthik Subramanian", actorRole: "official", action: "RESOURCE_REQUESTED", entityType: "resource_request", entityId: "DS-2026-0101", details: "Requested 500 L water, 200 food packets, 25 life jackets.", createdAt: minutesAgo(120) },
    { actorId: actorIds.get("authority")!.id, actorName: "Aishwarya Menon", actorRole: "authority", action: "ALLOCATION_APPROVED", entityType: "resource_request", entityId: "DS-2026-0106", details: "Approved 12 medical kits and 40 blankets from district stock.", createdAt: minutesAgo(200) },
    { actorId: actorIds.get("control")!.id, actorName: "Sathish Kumar", actorRole: "authority", action: "ALERT_PUBLISHED", entityType: "alert", entityId: null, details: "Published heavy rainfall alert for Cuddalore and Nagapattinam.", createdAt: minutesAgo(210) },
    { actorId: actorIds.get("control")!.id, actorName: "Sathish Kumar", actorRole: "authority", action: "DUPLICATE_FLAGGED", entityType: "incident", entityId: "DS-2026-0102", details: "Possible duplicate of DS-2026-0101 (similarity score 86) flagged for human review.", createdAt: minutesAgo(204) },
  ]);

  await db
    .insert(settings)
    .values({ key: "seed_version", value: SEED_VERSION })
    .onConflictDoUpdate({ target: settings.key, set: { value: SEED_VERSION, updatedAt: new Date() } });
  await db
    .insert(settings)
    .values({ key: "seeded_at", value: new Date().toISOString() })
    .onConflictDoUpdate({ target: settings.key, set: { value: new Date().toISOString(), updatedAt: new Date() } });
}
