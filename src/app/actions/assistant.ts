"use server";

import { and, count, eq, ne, or } from "drizzle-orm";
import { db } from "@/db";
import { incidents, shelters } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { answerQuestion } from "@/lib/assistant";

export type AssistantResult = {
  answer: string;
  sources: string[];
  confidence: "curated" | "application-data" | "guardrail";
  followUps: string[];
};

export async function askAssistant(question: string, language: "en" | "ta"): Promise<AssistantResult> {
  const user = await getSessionUser();
  const [openShelters, openIncidents] = await Promise.all([
    db.select({ total: count() }).from(shelters).where(eq(shelters.status, "OPEN")),
    user
      ? db
          .select({ total: count() })
          .from(incidents)
          .where(
            and(
              eq(incidents.reporterId, user.id),
              ne(incidents.status, "RESOLVED"),
              ne(incidents.status, "REJECTED"),
            ),
          )
      : Promise.resolve([{ total: 0 }]),
  ]);

  return answerQuestion(question, language, {
    openIncidents: openIncidents[0]?.total ?? 0,
    sheltersOpen: openShelters[0]?.total ?? 0,
  });
}

export async function searchIncidentsForAssistant(term: string) {
  const user = await getSessionUser();
  if (!user) return [];
  const rows = await db
    .select({ incidentId: incidents.incidentId, status: incidents.status, locationName: incidents.locationName })
    .from(incidents)
    .where(or(eq(incidents.reporterId, user.id), eq(incidents.reporterId, -1)))
    .limit(5);
  return rows.filter((row) => row.incidentId.includes(term));
}
