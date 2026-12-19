import type { IncidentStatus, Priority } from "@/db/schema";
import { PRIORITY_SCORE, haversineKm } from "@/lib/utils";

export type PriorityInput = {
  severity: Priority;
  affectedPeople: number;
  assistance: string;
  status: IncidentStatus;
  vulnerability?: string;
};

export type PriorityResult = {
  score: number;
  priority: Priority;
  reasons: string[];
};

const ASSISTANCE_WEIGHT: Record<string, number> = {
  Rescue: 26,
  Evacuation: 22,
  Medical: 20,
  "Search & missing person": 18,
  "Food & water": 12,
  Shelter: 12,
  "Clearing debris": 8,
  Other: 6,
};

/**
 * Transparent, rule-based triage scoring. Every point contribution is returned
 * so a human decision-maker can see exactly why a priority was suggested.
 * The score is advisory only and always requires authority approval.
 */
export function scoreIncidentPriority(input: PriorityInput): PriorityResult {
  const reasons: string[] = [];
  let score = PRIORITY_SCORE[input.severity] * 12;
  reasons.push(`Reporter severity ${input.severity} (+${PRIORITY_SCORE[input.severity] * 12})`);

  const affected = Math.min(input.affectedPeople, 500);
  const affectedPoints = Math.round(Math.min(24, Math.log2(Math.max(affected, 1)) * 3.2));
  score += affectedPoints;
  reasons.push(`${input.affectedPeople} people affected (+${affectedPoints})`);

  const assistancePoints = ASSISTANCE_WEIGHT[input.assistance] ?? 8;
  score += assistancePoints;
  reasons.push(`Assistance type "${input.assistance}" (+${assistancePoints})`);

  if (input.vulnerability) {
    score += 10;
    reasons.push(`Vulnerable group reported: ${input.vulnerability} (+10)`);
  }

  if (input.status === "UNDER_VERIFICATION") {
    score -= 6;
    reasons.push("Report not yet verified (−6)");
  }
  if (input.status === "REJECTED") {
    score = 0;
    reasons.push("Report rejected — excluded from response queue");
  }

  score = Math.max(0, Math.min(100, score));
  const priority: Priority =
    score >= 72 ? "CRITICAL" : score >= 52 ? "HIGH" : score >= 30 ? "MEDIUM" : "LOW";
  reasons.push(`Rule-based triage score ${score}/100 → suggested priority ${priority}`);
  return { score, priority, reasons };
}

export type DuplicateCandidate = {
  incidentId: string;
  category: string;
  description: string;
  latitude: number;
  longitude: number;
  createdAt: Date;
};

export type DuplicateResult = {
  match: DuplicateCandidate | null;
  score: number;
  reasons: string[];
};

function tokenize(text: string) {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((word) => word.length > 3),
  );
}

function similarity(a: string, b: string) {
  const setA = tokenize(a);
  const setB = tokenize(b);
  if (!setA.size || !setB.size) return 0;
  let shared = 0;
  for (const token of setA) if (setB.has(token)) shared++;
  return shared / Math.max(setA.size, setB.size);
}

export function detectDuplicate(
  candidate: { category: string; description: string; latitude: number; longitude: number },
  existing: DuplicateCandidate[],
): DuplicateResult {
  let best: DuplicateResult = { match: null, score: 0, reasons: [] };
  const now = Date.now();
  for (const item of existing) {
    const reasons: string[] = [];
    let score = 0;
    const distance = haversineKm(candidate.latitude, candidate.longitude, item.latitude, item.longitude);
    if (distance <= 0.5) {
      score += 45;
      reasons.push(`Same location cluster (${(distance * 1000).toFixed(0)} m apart)`);
    } else if (distance <= 2) {
      score += 30;
      reasons.push(`Nearby location (${distance.toFixed(2)} km apart)`);
    } else if (distance <= 5) {
      score += 12;
      reasons.push(`Within 5 km (${distance.toFixed(2)} km)`);
    } else {
      continue;
    }

    if (item.category.toLowerCase() === candidate.category.toLowerCase()) {
      score += 22;
      reasons.push(`Same disaster category (${item.category})`);
    }

    const hours = Math.abs(now - item.createdAt.getTime()) / 3_600_000;
    if (hours <= 2) {
      score += 18;
      reasons.push(`Reported within ${hours < 1 ? "1 hour" : `${Math.round(hours)} hours`}`);
    } else if (hours <= 12) {
      score += 10;
      reasons.push(`Reported ${Math.round(hours)} hours earlier`);
    }

    const sim = similarity(candidate.description, item.description);
    if (sim > 0.15) {
      const points = Math.round(sim * 25);
      score += points;
      reasons.push(`Description similarity ${Math.round(sim * 100)}% (+${points})`);
    }

    if (score > best.score) {
      best = { match: item, score: Math.min(99, score), reasons };
    }
  }
  return best;
}

export type RiskInput = Record<string, number>;
export type RiskFactor = { factor: string; weight: number; detail: string };
export type RiskResult = {
  hazard: string;
  score: number;
  riskLevel: Priority;
  factors: RiskFactor[];
  dataSource: string;
  limitations: string;
  headline: string;
};

function levelFromScore(score: number): Priority {
  return score >= 75 ? "CRITICAL" : score >= 55 ? "HIGH" : score >= 35 ? "MEDIUM" : "LOW";
}

export const RISK_LIMITATIONS =
  "Rule-based screening using operator-entered observations and documented assumptions. Not an official India Meteorological Department warning and not a substitute for field assessment.";

export function assessFloodRisk(input: RiskInput): RiskResult {
  const rainfall = input.rainfallMm ?? 0;
  const riverLevel = input.riverLevelM ?? 0;
  const elevation = input.elevationM ?? 10;
  const distanceToRiver = input.distanceToRiverKm ?? 5;
  const density = input.populationDensity ?? 1000;

  const factors: RiskFactor[] = [
    {
      factor: "24-hour rainfall",
      weight: 30,
      detail: `${rainfall} mm recorded/forecast in the last 24 hours`,
    },
    {
      factor: "River / drainage level",
      weight: 25,
      detail: `${riverLevel} m above the danger mark reference`,
    },
    {
      factor: "Low-lying elevation",
      weight: 20,
      detail: `Ground elevation ${elevation} m — ${elevation < 5 ? "highly flood-prone" : elevation < 10 ? "moderately exposed" : "above typical flood plain"}`,
    },
    {
      factor: "Distance to water body",
      weight: 15,
      detail: `${distanceToRiver} km from the nearest river or drain`,
    },
    {
      factor: "Exposure",
      weight: 10,
      detail: `${density.toLocaleString("en-IN")} people per sq km in the assessment block`,
    },
  ];

  let score = 0;
  score += Math.min(30, (rainfall / 200) * 30);
  score += Math.min(25, (riverLevel / 3) * 25);
  score += elevation < 3 ? 20 : elevation < 6 ? 14 : elevation < 10 ? 7 : 2;
  score += distanceToRiver < 1 ? 15 : distanceToRiver < 3 ? 10 : distanceToRiver < 6 ? 5 : 1;
  score += density > 5000 ? 10 : density > 2500 ? 7 : density > 1000 ? 4 : 2;

  const finalScore = Math.round(Math.min(100, score));
  return {
    hazard: "Flood",
    score: finalScore,
    riskLevel: levelFromScore(finalScore),
    factors,
    dataSource: "Operator observations + documented terrain assumptions (screening model)",
    limitations: RISK_LIMITATIONS,
    headline:
      finalScore >= 55
        ? "Elevated flood screening score — pre-position rescue boats and review low-lying wards."
        : "Screening score within manageable range — continue monitoring rainfall and river levels.",
  };
}

export function assessLandslideRisk(input: RiskInput): RiskResult {
  const rainfall = input.rainfallMm ?? 0;
  const slope = input.slopeDeg ?? 0;
  const saturation = input.soilSaturation ?? 0;
  const vegetationLoss = input.vegetationLossPct ?? 0;

  const factors: RiskFactor[] = [
    { factor: "24-hour rainfall", weight: 35, detail: `${rainfall} mm in the last 24 hours` },
    { factor: "Slope gradient", weight: 30, detail: `${slope}° slope angle` },
    { factor: "Soil saturation", weight: 20, detail: `${saturation}% saturation of topsoil` },
    { factor: "Vegetation cover loss", weight: 15, detail: `${vegetationLoss}% recent vegetation loss on the slope` },
  ];

  let score = 0;
  score += Math.min(35, (rainfall / 150) * 35);
  score += Math.min(30, (slope / 60) * 30);
  score += Math.min(20, (saturation / 100) * 20);
  score += Math.min(15, (vegetationLoss / 60) * 15);

  const finalScore = Math.round(Math.min(100, score));
  return {
    hazard: "Landslide",
    score: finalScore,
    riskLevel: levelFromScore(finalScore),
    factors,
    dataSource: "Operator observations + slope and rainfall thresholds (screening model)",
    limitations: RISK_LIMITATIONS,
    headline:
      finalScore >= 55
        ? "Elevated landslide screening score — advise restricting movement on vulnerable hill roads."
        : "Landslide screening score low; maintain routine hill-road observation.",
  };
}

export function assessCycloneRisk(input: RiskInput): RiskResult {
  const wind = input.windSpeedKph ?? 0;
  const distanceToCoast = input.distanceToCoastKm ?? 10;
  const surge = input.stormSurgeM ?? 0;
  const shelterReadiness = input.shelterReadinessPct ?? 50;

  const factors: RiskFactor[] = [
    { factor: "Sustained wind speed", weight: 40, detail: `${wind} km/h sustained winds` },
    { factor: "Coastal proximity", weight: 25, detail: `${distanceToCoast} km from the coastline` },
    { factor: "Forecast storm surge", weight: 20, detail: `${surge} m forecast surge height` },
    { factor: "Shelter readiness", weight: 15, detail: `${shelterReadiness}% of coastal shelters ready for occupancy` },
  ];

  let score = 0;
  score += Math.min(40, (wind / 180) * 40);
  score += distanceToCoast < 5 ? 25 : distanceToCoast < 15 ? 16 : distanceToCoast < 30 ? 8 : 3;
  score += Math.min(20, (surge / 3) * 20);
  score += Math.min(15, ((100 - shelterReadiness) / 100) * 15);

  const finalScore = Math.round(Math.min(100, score));
  return {
    hazard: "Cyclone",
    score: finalScore,
    riskLevel: levelFromScore(finalScore),
    factors,
    dataSource: "Operator observations + documented wind and surge thresholds (screening model)",
    limitations: RISK_LIMITATIONS,
    headline:
      finalScore >= 55
        ? "Elevated cyclone screening score — review coastal evacuation and shelter readiness."
        : "Cyclone screening score manageable — keep shelter readiness and coastal alerts current.",
  };
}

export function assessRisk(hazard: string, input: RiskInput): RiskResult {
  const normalized = hazard.toLowerCase();
  if (normalized.includes("land")) return assessLandslideRisk(input);
  if (normalized.includes("cyclone")) return assessCycloneRisk(input);
  return assessFloodRisk(input);
}
