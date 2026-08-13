import { sourcesToProviders } from "@/lib/discovery/actors";
import { createServiceClient } from "@/lib/supabase/admin";
import { inngest } from "@/inngest/client";
import { getDiscoveryProvider } from "@/services/discovery";
import { upsertDiscoveryResults } from "@/services/discovery/dedupe";

export const discoverCampaign = inngest.createFunction(
  {
    id: "campaign-discover",
    retries: 2,
    triggers: [{ event: "campaign/discover" }],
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

    await step.run("mark-discovering", async () => {
      await admin
        .from("campaigns")
        .update({ status: "DISCOVERING" })
        .eq("id", campaignId);
    });

    const keyword = [campaign.target, campaign.location]
      .filter(Boolean)
      .join(" ")
      .trim();
    const providers = sourcesToProviders(campaign.sources ?? []);
    let total = 0;

    for (const providerKey of providers) {
      const runRow = await step.run(`create-run-${providerKey}`, async () => {
        const { data, error } = await admin
          .from("discovery_runs")
          .insert({
            workspace_id: campaign.workspace_id,
            campaign_id: campaignId,
            provider: providerKey,
            status: "RUNNING",
            keyword,
            started_at: new Date().toISOString(),
          })
          .select("*")
          .single();
        if (error) throw error;
        return data;
      });

      try {
        const results = await step.run(`search-${providerKey}`, async () => {
          const provider = getDiscoveryProvider(providerKey);
          return provider.search({
            keyword,
            location: campaign.location,
            maxResults: campaign.target_count ?? 50,
            countryHint: "NG",
          });
        });

        const count = await step.run(`upsert-${providerKey}`, async () => {
          return upsertDiscoveryResults({
            workspaceId: campaign.workspace_id,
            campaignId,
            discoveryRunId: runRow.id,
            results,
          });
        });

        total += count;

        await step.run(`complete-run-${providerKey}`, async () => {
          await admin
            .from("discovery_runs")
            .update({
              status: "COMPLETED",
              result_count: count,
              completed_at: new Date().toISOString(),
            })
            .eq("id", runRow.id);
        });
      } catch (err) {
        const message = err instanceof Error ? err.message : "Discovery failed";
        await step.run(`fail-run-${providerKey}`, async () => {
          await admin
            .from("discovery_runs")
            .update({
              status: "FAILED",
              error_message: message,
              completed_at: new Date().toISOString(),
            })
            .eq("id", runRow.id);
        });
      }
    }

    await step.run("mark-ready", async () => {
      await admin
        .from("campaigns")
        .update({ status: "READY_FOR_REVIEW" })
        .eq("id", campaignId);
    });

    await step.sendEvent("qualify-after-discover", {
      name: "campaign/qualify",
      data: { campaignId },
    });

    return { campaignId, total };
  },
);
