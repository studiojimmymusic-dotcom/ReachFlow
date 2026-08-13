import { createServiceClient } from "@/lib/supabase/admin";
import { inngest } from "@/inngest/client";
import {
  generateEmailMessage,
  validateEmailMessage,
} from "@/services/ai/messages";

export const generateMessages = inngest.createFunction(
  {
    id: "campaign-generate-messages",
    retries: 2,
    triggers: [{ event: "campaign/generate-messages" }],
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

    const selected = await step.run("load-selected", async () => {
      const { data, error } = await admin
        .from("campaign_prospects")
        .select("id, prospect_id")
        .eq("campaign_id", campaignId)
        .eq("selected", true);
      if (error) throw error;
      return data ?? [];
    });

    let generated = 0;

    for (const link of selected) {
      await step.run(`generate-${link.prospect_id}`, async () => {
        const { data: prospect } = await admin
          .from("prospects")
          .select("*")
          .eq("id", link.prospect_id)
          .single();
        if (!prospect) return;

        const { data: contacts } = await admin
          .from("prospect_contacts")
          .select("*")
          .eq("prospect_id", prospect.id);

        const hasEmail = (contacts ?? []).some((c) => c.type === "email");
        if (!hasEmail) return;

        const { data: existing } = await admin
          .from("messages")
          .select("id, status")
          .eq("campaign_id", campaignId)
          .eq("prospect_id", prospect.id)
          .eq("channel", "email")
          .neq("status", "REJECTED")
          .limit(1)
          .maybeSingle();

        if (
          existing &&
          ["APPROVED", "QUEUED", "SENDING", "SENT"].includes(existing.status)
        ) {
          return;
        }

        const { data: sources } = await admin
          .from("prospect_sources")
          .select("source, source_url, source_data")
          .eq("prospect_id", prospect.id);

        const messageId =
          existing?.id ??
          (
            await admin
              .from("messages")
              .insert({
                workspace_id: campaign.workspace_id,
                campaign_id: campaignId,
                prospect_id: prospect.id,
                campaign_prospect_id: link.id,
                channel: "email",
                status: "GENERATING",
              })
              .select("id")
              .single()
          ).data?.id;

        if (!messageId) return;

        await admin
          .from("messages")
          .update({ status: "GENERATING" })
          .eq("id", messageId);

        const facts = (prospect.personalization_facts as Array<{
          fact: string;
          sourceField?: string;
        }>) ?? [];

        const generatedMsg = await generateEmailMessage({
          target: campaign.target,
          pitch: campaign.pitch,
          cta: campaign.cta,
          tone: campaign.tone,
          prospectName: prospect.display_name,
          personalizationFacts: facts,
          contacts: contacts ?? [],
          sources: (sources ?? []).map((s) => ({
            source: s.source,
            sourceUrl: s.source_url,
          })),
        });

        const validation = await validateEmailMessage({
          subject: generatedMsg.subject,
          body: generatedMsg.body,
          tone: campaign.tone,
          cta: campaign.cta,
          personalizationFacts: generatedMsg.personalizationFacts,
          sourceSnippets: (sources ?? []).map((s) =>
            JSON.stringify(s.source_data).slice(0, 500),
          ),
        });

        await admin
          .from("messages")
          .update({
            subject: generatedMsg.subject,
            body: generatedMsg.body,
            personalization_facts: generatedMsg.personalizationFacts,
            validation_result: validation,
            status: validation.ok ? "PENDING_REVIEW" : "GENERATED",
          })
          .eq("id", messageId);

        generated += 1;
      });
    }

    return { campaignId, generated };
  },
);
