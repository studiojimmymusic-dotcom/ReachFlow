import { createHash } from "crypto";
import { completeJson } from "@/services/ai/client";
import type { QualificationResult, ScoreBreakdown } from "@/types";

export function buildQualificationHash(input: {
  target: string;
  location: string;
  displayName: string;
  summary?: string | null;
  sourceData: unknown;
}): string {
  return createHash("sha256")
    .update(JSON.stringify(input))
    .digest("hex")
    .slice(0, 32);
}

function clamp(n: number, min = 0, max = 100) {
  return Math.max(min, Math.min(max, Math.round(n)));
}

export function computeScore(parts: {
  relevance: number;
  location: number;
  contacts: number;
  sourceQuality: number;
  confidence: number;
}): { score: number; scoreBreakdown: ScoreBreakdown } {
  const scoreBreakdown: ScoreBreakdown = {
    relevance: clamp(parts.relevance),
    location: clamp(parts.location),
    contacts: clamp(parts.contacts),
    sourceQuality: clamp(parts.sourceQuality),
    confidence: clamp(parts.confidence),
  };
  const score = clamp(
    scoreBreakdown.relevance * 0.4 +
      scoreBreakdown.location * 0.2 +
      scoreBreakdown.contacts * 0.2 +
      scoreBreakdown.sourceQuality * 0.1 +
      scoreBreakdown.confidence * 0.1,
  );
  return { score, scoreBreakdown };
}

export async function qualifyProspect(input: {
  target: string;
  location: string;
  displayName: string;
  summary?: string | null;
  locationGuess?: string | null;
  contacts: Array<{ type: string; value: string; platform?: string | null }>;
  sources: Array<{ source: string; sourceUrl?: string | null; sourceData: unknown }>;
}): Promise<QualificationResult> {
  const hasEmail = input.contacts.some((c) => c.type === "email");
  const sourceQuality = Math.min(
    100,
    40 + input.sources.length * 15 + (hasEmail ? 20 : 0),
  );

  const raw = await completeJson<{
    isRelevant: boolean;
    confidence: number;
    category: string;
    location: string | null;
    genre: string[];
    relevance: number;
    locationMatch: number;
    personalizationFacts: Array<{ fact: string; sourceField?: string }>;
    summary: string;
  }>({
    system: `You qualify outreach prospects. Return ONLY JSON.
Never invent facts not present in the source data.
personalizationFacts must be grounded in provided fields only.
confidence is 0-1. relevance and locationMatch are 0-100.`,
    user: JSON.stringify({
      campaignTarget: input.target,
      campaignLocation: input.location,
      prospect: {
        displayName: input.displayName,
        summary: input.summary,
        locationGuess: input.locationGuess,
        contacts: input.contacts,
        sources: input.sources.map((s) => ({
          source: s.source,
          sourceUrl: s.sourceUrl,
          sourceData: s.sourceData,
        })),
      },
    }),
  });

  const { score, scoreBreakdown } = computeScore({
    relevance: raw.relevance,
    location: raw.locationMatch,
    contacts: hasEmail ? 90 : 35,
    sourceQuality,
    confidence: (raw.confidence ?? 0) * 100,
  });

  return {
    isRelevant: Boolean(raw.isRelevant),
    confidence: Number(raw.confidence) || 0,
    score,
    scoreBreakdown,
    category: raw.category || "unknown",
    location: raw.location,
    genre: raw.genre ?? [],
    personalizationFacts: (raw.personalizationFacts ?? []).filter(
      (f) => f.fact && f.fact.trim().length > 0,
    ),
    summary: raw.summary || input.summary || "",
  };
}
