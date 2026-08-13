import { createServiceClient } from "@/lib/supabase/admin";
import { inngest } from "@/inngest/client";
import {
  buildQualificationHash,
  qualifyProspect,
} from "@/services/ai/qualify";

export const qualifyCampaign = inngest.createFunction(
  {
    id: "campaign-qualify",
    retries: 2,
    triggers: [{ event: "campaign/qualify" }],
  },
  async ({ event, step }) => {
    const campaignId = event.data.campaignId as string;
    const admin = createServiceClient();

    const campaign = await step.run("load-campaign", async () => {
      const { data, error } = await admin
        .from("campaigns")
        .select("*")
        .eq("id", campaignId)
        .single();
      if (error) throw error;
      return data;
    });

    const links = await step.run("load-prospects", async () => {
      const { data, error } = await admin
        .from("campaign_prospects")
        .select("id, prospect_id")
        .eq("campaign_id", campaignId);
      if (error) throw error;
      return data ?? [];
    });

    let qualified = 0;

    for (const link of links) {
      await step.run(`qualify-${link.prospect_id}`, async () => {
        const { data: prospect } = await admin
          .from("prospects")
          .select("*")
          .eq("id", link.prospect_id)
          .single();
        if (!prospect) return;

        const { data: contacts } = await admin
          .from("prospect_contacts")
          .select("type, value, platform, url")
          .eq("prospect_id", prospect.id);

        const { data: sources } = await admin
          .from("prospect_sources")
          .select("source, source_url, source_data")
          .eq("prospect_id", prospect.id);

        const hash = buildQualificationHash({
          target: campaign.target,
          location: campaign.location,
          displayName: prospect.display_name,
          summary: prospect.summary,
          sourceData: sources,
        });

        if (prospect.qualification_hash === hash && prospect.score != null) {
          await admin
            .from("campaign_prospects")
            .update({
              qualification_snapshot: {
                score: prospect.score,
                isRelevant: prospect.is_relevant,
              },
            })
            .eq("id", link.id);
          return;
        }

        const result = await qualifyProspect({
          target: campaign.target,
          location: campaign.location,
          displayName: prospect.display_name,
          summary: prospect.summary,
          locationGuess: prospect.location_guess,
          contacts: contacts ?? [],
          sources: (sources ?? []).map((s) => ({
            source: s.source,
            sourceUrl: s.source_url,
            sourceData: s.source_data,
          })),
        });

        await admin
          .from("prospects")
          .update({
            is_relevant: result.isRelevant,
            confidence: result.confidence,
            score: result.score,
            score_breakdown: result.scoreBreakdown,
            category: result.category,
            location_guess: result.location ?? prospect.location_guess,
            genres: result.genre,
            personalization_facts: result.personalizationFacts,
            summary: result.summary || prospect.summary,
            qualification_hash: hash,
            qualified_at: new Date().toISOString(),
          })
          .eq("id", prospect.id);

        await admin
          .from("campaign_prospects")
          .update({
            status: result.isRelevant ? "qualified" : "irrelevant",
            qualification_snapshot: result,
          })
          .eq("id", link.id);

        qualified += 1;
      });
    }

    return { campaignId, qualified, total: links.length };
  },
);
