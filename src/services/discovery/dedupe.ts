import { createServiceClient } from "@/lib/supabase/admin";
import { contactNormalizedValue, normalizeDiscoveryResult } from "@/services/discovery/normalize";
import type { DiscoveryResult } from "@/types";

export async function upsertDiscoveryResults(params: {
  workspaceId: string;
  campaignId: string;
  discoveryRunId: string;
  results: DiscoveryResult[];
}) {
  const admin = createServiceClient();
  const { workspaceId, campaignId, discoveryRunId, results } = params;
  let upserted = 0;

  for (const raw of results) {
    const result = normalizeDiscoveryResult(raw);
    if (!result.displayName && result.contacts.length === 0) continue;

    const prospectId = await findOrCreateProspect({
      workspaceId,
      result,
    });

    for (const contact of result.contacts) {
      const normalized = contactNormalizedValue(contact);
      await admin.from("prospect_contacts").upsert(
        {
          workspace_id: workspaceId,
          prospect_id: prospectId,
          type: contact.type,
          value: contact.value,
          normalized_value: normalized,
          platform: contact.platform ?? null,
          url: contact.url ?? null,
          is_primary: Boolean(contact.isPrimary),
        },
        { onConflict: "workspace_id,type,normalized_value", ignoreDuplicates: false },
      );
    }

    await admin.from("prospect_sources").insert({
      workspace_id: workspaceId,
      prospect_id: prospectId,
      discovery_run_id: discoveryRunId,
      source: result.source,
      source_url: result.sourceUrl ?? null,
      source_data: result.sourceData,
    });

    await admin.from("campaign_prospects").upsert(
      {
        workspace_id: workspaceId,
        campaign_id: campaignId,
        prospect_id: prospectId,
        status: "discovered",
      },
      { onConflict: "campaign_id,prospect_id", ignoreDuplicates: true },
    );

    upserted += 1;
  }

  return upserted;
}

async function findOrCreateProspect(params: {
  workspaceId: string;
  result: DiscoveryResult;
}) {
  const admin = createServiceClient();
  const { workspaceId, result } = params;

  for (const contact of result.contacts) {
    const normalized = contactNormalizedValue(contact);
    const { data: existingContact } = await admin
      .from("prospect_contacts")
      .select("prospect_id")
      .eq("workspace_id", workspaceId)
      .eq("type", contact.type)
      .eq("normalized_value", normalized)
      .maybeSingle();

    if (existingContact?.prospect_id) {
      await admin
        .from("prospects")
        .update({
          display_name: result.displayName,
          summary: result.summary ?? undefined,
          location_guess: result.locationGuess ?? undefined,
        })
        .eq("id", existingContact.prospect_id);
      return existingContact.prospect_id as string;
    }
  }

  if (result.sourceUrl) {
    const { data: existingSource } = await admin
      .from("prospect_sources")
      .select("prospect_id")
      .eq("workspace_id", workspaceId)
      .eq("source_url", result.sourceUrl)
      .limit(1)
      .maybeSingle();
    if (existingSource?.prospect_id) {
      return existingSource.prospect_id as string;
    }
  }

  const { data: created, error } = await admin
    .from("prospects")
    .insert({
      workspace_id: workspaceId,
      display_name: result.displayName,
      summary: result.summary ?? null,
      location_guess: result.locationGuess ?? null,
    })
    .select("id")
    .single();

  if (error) throw error;
  return created.id as string;
}
