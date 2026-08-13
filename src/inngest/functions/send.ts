import { createServiceClient } from "@/lib/supabase/admin";
import { inngest } from "@/inngest/client";
import { getMessagingProvider } from "@/services/messaging";
import { buildReplyTo } from "@/services/messaging/resend";
import { normalizeEmail } from "@/lib/utils";

export const launchCampaign = inngest.createFunction(
  {
    id: "campaign-launch",
    retries: 1,
    triggers: [{ event: "campaign/launch" }],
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

    const approved = await step.run("load-approved", async () => {
      const { data, error } = await admin
        .from("messages")
        .select("*")
        .eq("campaign_id", campaignId)
        .eq("status", "APPROVED");
      if (error) throw error;
      return data ?? [];
    });

    await step.run("queue-jobs", async () => {
      const dailyLimit = campaign.daily_limit ?? 30;
      let delayMinutes = 0;
      for (let i = 0; i < approved.length; i++) {
        const message = approved[i];
        const scheduledFor = new Date(
          Date.now() + delayMinutes * 60_000,
        ).toISOString();
        await admin.from("outbound_jobs").upsert(
          {
            workspace_id: campaign.workspace_id,
            campaign_id: campaignId,
            message_id: message.id,
            status: "PENDING",
            scheduled_for: scheduledFor,
          },
          { onConflict: "message_id" },
        );
        await admin
          .from("messages")
          .update({ status: "QUEUED" })
          .eq("id", message.id);

        if ((i + 1) % dailyLimit === 0) {
          delayMinutes += 24 * 60;
        } else {
          delayMinutes += 2;
        }
      }

      await admin
        .from("campaigns")
        .update({ status: "ACTIVE" })
        .eq("id", campaignId);
    });

    for (const message of approved) {
      await step.sendEvent(`send-${message.id}`, {
        name: "message/send",
        data: { messageId: message.id },
      });
    }

    return { queued: approved.length };
  },
);

export const sendMessage = inngest.createFunction(
  {
    id: "message-send",
    retries: 3,
    concurrency: [{ limit: 3 }],
    triggers: [{ event: "message/send" }],
  },
  async ({ event, step }) => {
    const messageId = event.data.messageId as string;
    const admin = createServiceClient();

    const context = await step.run("load", async () => {
      const { data: message, error } = await admin
        .from("messages")
        .select("*")
        .eq("id", messageId)
        .single();
      if (error) throw error;

      const { data: job } = await admin
        .from("outbound_jobs")
        .select("*")
        .eq("message_id", messageId)
        .maybeSingle();

      const { data: contacts } = await admin
        .from("prospect_contacts")
        .select("*")
        .eq("prospect_id", message.prospect_id)
        .eq("type", "email");

      return {
        message,
        job,
        contacts: (contacts ?? []) as Array<{
          type: string;
          value: string;
        }>,
      };
    });

    if (!["QUEUED", "APPROVED", "FAILED"].includes(context.message.status)) {
      return { skipped: true };
    }

    const email = context.contacts.find((c) => c.type === "email");
    if (!email) {
      await step.run("fail-no-email", async () => {
        await admin
          .from("messages")
          .update({ status: "FAILED", error_message: "No email contact" })
          .eq("id", messageId);
      });
      return { failed: "no-email" };
    }

    const suppressed = await step.run("check-suppression", async () => {
      const { data } = await admin
        .from("suppression_list")
        .select("id")
        .eq("workspace_id", context.message.workspace_id)
        .eq("channel", "email")
        .eq("normalized_value", normalizeEmail(email.value))
        .maybeSingle();
      return Boolean(data);
    });

    if (suppressed) {
      await step.run("fail-suppressed", async () => {
        await admin
          .from("messages")
          .update({
            status: "FAILED",
            error_message: "Recipient is suppressed",
          })
          .eq("id", messageId);
      });
      return { failed: "suppressed" };
    }

    if (context.job?.scheduled_for) {
      const when = new Date(context.job.scheduled_for);
      if (when.getTime() > Date.now()) {
        await step.sleepUntil("wait-schedule", when);
      }
    }

    await step.run("mark-sending", async () => {
      await admin
        .from("messages")
        .update({ status: "SENDING" })
        .eq("id", messageId);
      if (context.job) {
        await admin
          .from("outbound_jobs")
          .update({
            status: "PROCESSING",
            attempts: (context.job.attempts ?? 0) + 1,
          })
          .eq("id", context.job.id);
      }
    });

    try {
      const result = await step.run("send-via-provider", async () => {
        const provider = getMessagingProvider("email");
        const idempotencyKey =
          context.message.idempotency_key ?? `reachflow/msg/${messageId}`;
        const replyTo = buildReplyTo(messageId);
        const sendResult = await provider.sendMessage({
          to: email.value,
          subject: context.message.subject ?? "Hello",
          body: context.message.body,
          replyTo,
          idempotencyKey,
          tags: {
            message_id: messageId,
            campaign_id: context.message.campaign_id,
          },
        });
        return { ...sendResult, replyTo, idempotencyKey };
      });

      await step.run("mark-sent", async () => {
        await admin
          .from("messages")
          .update({
            status: "SENT",
            provider: "resend",
            provider_message_id: result.providerMessageId,
            idempotency_key: result.idempotencyKey,
            reply_to: result.replyTo,
            sent_at: new Date().toISOString(),
            error_message: null,
          })
          .eq("id", messageId);

        if (context.job) {
          await admin
            .from("outbound_jobs")
            .update({ status: "COMPLETED" })
            .eq("id", context.job.id);
        }

        // Seed conversation with outbound
        const { data: conversation } = await admin
          .from("conversations")
          .insert({
            workspace_id: context.message.workspace_id,
            prospect_id: context.message.prospect_id,
            campaign_id: context.message.campaign_id,
            channel: "email",
            subject: context.message.subject,
            last_message_at: new Date().toISOString(),
          })
          .select("id")
          .single();

        if (conversation) {
          await admin.from("conversation_messages").insert({
            workspace_id: context.message.workspace_id,
            conversation_id: conversation.id,
            message_id: messageId,
            direction: "outbound",
            channel: "email",
            provider: "resend",
            provider_message_id: result.providerMessageId,
            subject: context.message.subject,
            body: context.message.body,
            status: "SENT",
          });
        }
      });

      return { sent: true, providerMessageId: result.providerMessageId };
    } catch (err) {
      const message = err instanceof Error ? err.message : "Send failed";
      await step.run("mark-failed", async () => {
        await admin
          .from("messages")
          .update({ status: "FAILED", error_message: message })
          .eq("id", messageId);
        if (context.job) {
          await admin
            .from("outbound_jobs")
            .update({ status: "FAILED", last_error: message })
            .eq("id", context.job.id);
        }
      });
      throw err;
    }
  },
);
