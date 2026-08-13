import { Resend } from "resend";
import { getServerEnv } from "@/lib/env";
import type { MessagingProvider } from "@/services/messaging/types";
import type { SendMessageInput, SendMessageResult } from "@/types";

let resend: Resend | null = null;

function getResend() {
  if (!resend) {
    resend = new Resend(getServerEnv().RESEND_API_KEY);
  }
  return resend;
}

export const resendProvider: MessagingProvider = {
  channel: "email",
  name: "resend",
  async sendMessage(input: SendMessageInput): Promise<SendMessageResult> {
    const env = getServerEnv();
    const client = getResend();
    const html = input.body.includes("<")
      ? input.body
      : `<div style="font-family:Georgia,serif;font-size:15px;line-height:1.6;color:#1a1a1a;white-space:pre-wrap">${escapeHtml(input.body)}</div>`;

    const { data, error } = await client.emails.send(
      {
        from: `${env.RESEND_FROM_NAME} <${env.RESEND_FROM_EMAIL}>`,
        to: [input.to],
        subject: input.subject,
        html,
        text: stripHtml(input.body),
        replyTo: input.replyTo,
        headers: {
          "List-Unsubscribe": `<mailto:unsubscribe@${env.RESEND_INBOUND_DOMAIN}>`,
          ...(input.headers ?? {}),
        },
        tags: Object.entries(input.tags ?? {}).map(([name, value]) => ({
          name,
          value,
        })),
      },
      { idempotencyKey: input.idempotencyKey },
    );

    if (error || !data?.id) {
      throw new Error(error?.message ?? "Resend send failed");
    }

    return { providerMessageId: data.id, raw: data };
  },
};

function escapeHtml(text: string) {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function stripHtml(text: string) {
  return text.replace(/<[^>]+>/g, "");
}

export function buildReplyTo(messageId: string) {
  const env = getServerEnv();
  return `reply+${messageId}@${env.RESEND_INBOUND_DOMAIN}`;
}
