import { NextResponse } from "next/server";
import { Webhook } from "svix";
import { createServiceClient } from "@/lib/supabase/admin";
import { getServerEnv } from "@/lib/env";
import { triggerProcessInbound } from "@/services/jobs";
import { normalizeEmail } from "@/lib/utils";

export async function POST(req: Request) {
  const env = getServerEnv();
  const payload = await req.text();
  const svixId = req.headers.get("svix-id");
  const svixTimestamp = req.headers.get("svix-timestamp");
  const svixSignature = req.headers.get("svix-signature");

  if (!svixId || !svixTimestamp || !svixSignature) {
    return NextResponse.json({ error: "Missing svix headers" }, { status: 400 });
  }

  const wh = new Webhook(env.RESEND_WEBHOOK_SECRET);
  let event: {
    type: string;
    data: Record<string, unknown>;
  };

  try {
    event = wh.verify(payload, {
      "svix-id": svixId,
      "svix-timestamp": svixTimestamp,
      "svix-signature": svixSignature,
    }) as typeof event;
  } catch {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  const admin = createServiceClient();
  const providerEventId = svixId;
  const emailId = String(event.data.email_id ?? event.data.id ?? "");

  if (event.type === "email.received") {
    await triggerProcessInbound(emailId);
    return NextResponse.json({ ok: true });
  }

  const { data: message } = emailId
    ? await admin
        .from("messages")
        .select("*")
        .eq("provider_message_id", emailId)
        .maybeSingle()
    : { data: null };

  if (message) {
    const { data: existingEvent } = await admin
      .from("message_events")
      .select("id")
      .eq("provider", "resend")
      .eq("provider_event_id", providerEventId)
      .maybeSingle();

    if (!existingEvent) {
      await admin.from("message_events").insert({
        workspace_id: message.workspace_id,
        message_id: message.id,
        provider: "resend",
        event_type: event.type,
        provider_event_id: providerEventId,
        payload: event.data,
      });
    }

    if (event.type === "email.delivered") {
      // keep SENT; delivery tracked in events
    } else if (event.type === "email.bounced") {
      await admin
        .from("messages")
        .update({ status: "BOUNCED" })
        .eq("id", message.id);

      const to = Array.isArray(event.data.to)
        ? String(event.data.to[0])
        : String(event.data.to ?? "");
      if (to) {
        await admin.from("suppression_list").upsert(
          {
            workspace_id: message.workspace_id,
            channel: "email",
            value: to,
            normalized_value: normalizeEmail(to),
            reason: "bounce",
          },
          { onConflict: "workspace_id,channel,normalized_value" },
        );
      }
    } else if (event.type === "email.complained") {
      const to = Array.isArray(event.data.to)
        ? String(event.data.to[0])
        : String(event.data.to ?? "");
      if (to) {
        await admin.from("suppression_list").upsert(
          {
            workspace_id: message.workspace_id,
            channel: "email",
            value: to,
            normalized_value: normalizeEmail(to),
            reason: "complaint",
          },
          { onConflict: "workspace_id,channel,normalized_value" },
        );
      }
    } else if (event.type === "email.failed") {
      await admin
        .from("messages")
        .update({
          status: "FAILED",
          error_message: String(event.data.error ?? "Provider failed"),
        })
        .eq("id", message.id);
    }
  }

  return NextResponse.json({ ok: true });
}
