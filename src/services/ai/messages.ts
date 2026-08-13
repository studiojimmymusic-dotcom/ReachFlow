import { completeJson } from "@/services/ai/client";
import type {
  GeneratedEmail,
  MessageValidationResult,
  PersonalizationFact,
} from "@/types";

export async function generateEmailMessage(input: {
  target: string;
  pitch: string;
  cta: string;
  tone: string;
  prospectName: string;
  personalizationFacts: PersonalizationFact[];
  contacts: Array<{ type: string; value: string }>;
  sources: Array<{ source: string; sourceUrl?: string | null }>;
}): Promise<GeneratedEmail> {
  const result = await completeJson<{
    subject: string;
    body: string;
    usedFacts: Array<{ fact: string; sourceField?: string }>;
  }>({
    system: `You write personalized cold outreach emails for ReachFlow.
Rules:
- ONLY use personalizationFacts provided. Never invent songs, collabs, metrics, or events.
- If facts are thin, use safe discovery phrasing (e.g. came across their page while researching the target niche).
- Match the requested tone. Keep concise. Include a clear CTA.
- Return ONLY JSON: { subject, body, usedFacts }`,
    user: JSON.stringify(input),
  });

  return {
    subject: result.subject?.trim() || "Quick intro",
    body: result.body?.trim() || "",
    personalizationFacts: result.usedFacts ?? input.personalizationFacts,
  };
}

export async function validateEmailMessage(input: {
  subject: string;
  body: string;
  tone: string;
  cta: string;
  personalizationFacts: PersonalizationFact[];
  sourceSnippets: string[];
}): Promise<MessageValidationResult> {
  const result = await completeJson<MessageValidationResult>({
    system: `Validate an outreach email. Return ONLY JSON with:
ok, accuracy, personalization, tone, length, spamminess, cta, safety (booleans),
and issues (string[]).
accuracy=false if any fabricated claim not supported by facts/snippets.
spamminess=false if it sounds mass-generated/spammy.
ok should be true only if all checks pass.`,
    user: JSON.stringify(input),
  });

  const checks = [
    result.accuracy,
    result.personalization,
    result.tone,
    result.length,
    result.spamminess,
    result.cta,
    result.safety,
  ];
  return {
    ...result,
    ok: Boolean(result.ok) && checks.every(Boolean),
    issues: result.issues ?? [],
  };
}
