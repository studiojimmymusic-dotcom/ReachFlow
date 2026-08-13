import { Resend } from "resend";
import { createServiceClient } from "@/lib/supabase/admin";
import { getServerEnv } from "@/lib/env";
import { inngest } from "@/inngest/client";

export const processInboundEmail = inngest.createFunction(
  {
    id: "email-inbound-received",
    retries: 3,
    triggers: [{ event: "email/inbound.received" }],
  },
  async ({ event, step }) => {
    const emailId = event.data.emailId as string;
    const env = getServerEnv();
    const resend = new Resend(env.RESEND_API_KEY);
    const admin = createServiceClient();

    const received = await step.run("fetch-email", async () => {
      const { data, error } = await resend.emails.receiving.get(emailId);
      if (error || !data) {
        throw new Error(error?.message ?? "Failed to fetch received email");
      }
      return data;
    });

    const messageId = await step.run("match-message", async () => {
      const receivedFor = (received as { received_for?: string[] }).received_for;
      const recipients = [
        ...(Array.isArray(received.to) ? received.to : []),
        ...(Array.isArray(receivedFor) ? receivedFor : []),
      ];

      for (const to of recipients) {
        const match = String(to).match(/reply\+([0-9a-f-]{36})@/i);
        if (match?.[1]) return match[1];
      }

      const from = received.from;
      if (from) {
        const email = from.includes("<")
          ? from.match(/<([^>]+)>/)?.[1] ?? from
          : from;
        const { data: contact } = await admin
          .from("prospect_contacts")
          .select("prospect_id, workspace_id")
          .eq("type", "email")
          .eq("normalized_value", email.toLowerCase())
          .maybeSingle();
        if (contact) {
          const { data: lastMsg } = await admin
            .from("messages")
            .select("id")
            .eq("prospect_id", contact.prospect_id)
            .eq("status", "SENT")
            .order("sent_at", { ascending: false })
            .limit(1)
            .maybeSingle();
          return lastMsg?.id as string | undefined;
        }
      }
      return undefined;
    });

    if (!messageId) {
      return { matched: false };
    }

    await step.run("store-inbound", async () => {
      const { data: message } = await admin
        .from("messages")
        .select("*")
        .eq("id", messageId)
        .single();
      if (!message) return;

      let conversationId: string | null = null;
      const { data: existingConv } = await admin
        .from("conversations")
        .select("id")
        .eq("workspace_id", message.workspace_id)
        .eq("prospect_id", message.prospect_id)
        .eq("channel", "email")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (existingConv) {
        conversationId = existingConv.id;
      } else {
        const { data: created } = await admin
          .from("conversations")
          .insert({
            workspace_id: message.workspace_id,
            prospect_id: message.prospect_id,
            campaign_id: message.campaign_id,
            channel: "email",
            subject: received.subject ?? message.subject,
            last_message_at: new Date().toISOString(),
          })
          .select("id")
          .single();
        conversationId = created?.id ?? null;
      }

      if (!conversationId) return;

      const body =
        // Resend receiving body fields vary by SDK version
        (received as { text?: string; html?: string }).text ||
        (received as { text?: string; html?: string }).html ||
        "";

      await admin.from("conversation_messages").insert({
        workspace_id: message.workspace_id,
        conversation_id: conversationId,
        message_id: message.id,
        direction: "inbound",
        channel: "email",
        provider: "resend",
        provider_message_id: emailId,
        subject: received.subject ?? null,
        body,
        status: "received",
        metadata: { from: received.from, to: received.to },
      });

      await admin
        .from("conversations")
        .update({ last_message_at: new Date().toISOString() })
        .eq("id", conversationId);

      await admin.from("message_events").insert({
        workspace_id: message.workspace_id,
        message_id: message.id,
        provider: "resend",
        event_type: "email.received",
        provider_event_id: emailId,
        payload: { from: received.from, subject: received.subject },
      });
    });

    return { matched: true, messageId };
  },
);
