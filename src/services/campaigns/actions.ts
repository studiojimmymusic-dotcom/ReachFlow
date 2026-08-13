"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getUserWorkspace } from "@/lib/auth";
import {
  triggerCampaignDiscovery,
  triggerGenerateMessages,
  triggerLaunchOutbox,
} from "@/services/jobs";

const campaignSchema = z.object({
  name: z.string().min(2).max(120),
  target: z.string().min(2).max(240),
  location: z.string().min(1).max(120),
  pitch: z.string().min(10).max(2000),
  cta: z.string().min(2).max(240),
  tone: z.string().min(2).max(80),
  sources: z.array(z.enum(["youtube", "tiktok"])).min(1),
  targetCount: z.coerce.number().int().min(1).max(200).default(50),
  dailyLimit: z.coerce.number().int().min(1).max(100).default(30),
});

export async function createCampaignAction(formData: FormData) {
  const { supabase, workspaceId, user } = await getUserWorkspace();
  const parsed = campaignSchema.parse({
    name: formData.get("name"),
    target: formData.get("target"),
    location: formData.get("location"),
    pitch: formData.get("pitch"),
    cta: formData.get("cta"),
    tone: formData.get("tone") || "casual",
    sources: formData.getAll("sources"),
    targetCount: formData.get("targetCount") || 50,
    dailyLimit: formData.get("dailyLimit") || 30,
  });

  const { data, error } = await supabase
    .from("campaigns")
    .insert({
      workspace_id: workspaceId,
      name: parsed.name,
      target: parsed.target,
      location: parsed.location,
      pitch: parsed.pitch,
      cta: parsed.cta,
      tone: parsed.tone,
      sources: parsed.sources,
      target_count: parsed.targetCount,
      daily_limit: parsed.dailyLimit,
      status: "DRAFT",
      created_by: user.id,
    })
    .select("id")
    .single();

  if (error) throw new Error(error.message);
  revalidatePath("/app/campaigns");
  return { id: data.id as string };
}

export async function updateCampaignAction(
  campaignId: string,
  formData: FormData,
) {
  const { supabase, workspaceId } = await getUserWorkspace();
  const parsed = campaignSchema.parse({
    name: formData.get("name"),
    target: formData.get("target"),
    location: formData.get("location"),
    pitch: formData.get("pitch"),
    cta: formData.get("cta"),
    tone: formData.get("tone") || "casual",
    sources: formData.getAll("sources"),
    targetCount: formData.get("targetCount") || 50,
    dailyLimit: formData.get("dailyLimit") || 30,
  });

  const { error } = await supabase
    .from("campaigns")
    .update({
      name: parsed.name,
      target: parsed.target,
      location: parsed.location,
      pitch: parsed.pitch,
      cta: parsed.cta,
      tone: parsed.tone,
      sources: parsed.sources,
      target_count: parsed.targetCount,
      daily_limit: parsed.dailyLimit,
    })
    .eq("id", campaignId)
    .eq("workspace_id", workspaceId);

  if (error) throw new Error(error.message);
  revalidatePath(`/app/campaigns/${campaignId}`);
}

export async function setCampaignStatusAction(
  campaignId: string,
  status: "PAUSED" | "ACTIVE" | "ARCHIVED" | "COMPLETED",
) {
  const { supabase, workspaceId } = await getUserWorkspace();
  const { error } = await supabase
    .from("campaigns")
    .update({ status })
    .eq("id", campaignId)
    .eq("workspace_id", workspaceId);
  if (error) throw new Error(error.message);
  revalidatePath(`/app/campaigns/${campaignId}`);
}

export async function startDiscoveryAction(campaignId: string) {
  const { supabase, workspaceId } = await getUserWorkspace();
  const { data, error } = await supabase
    .from("campaigns")
    .select("id, status")
    .eq("id", campaignId)
    .eq("workspace_id", workspaceId)
    .single();
  if (error || !data) throw new Error("Campaign not found");

  await supabase
    .from("campaigns")
    .update({ status: "DISCOVERING" })
    .eq("id", campaignId);

  await triggerCampaignDiscovery(campaignId);
  revalidatePath(`/app/campaigns/${campaignId}`);
}

export async function toggleProspectSelectionAction(
  campaignProspectId: string,
  selected: boolean,
) {
  const { supabase, workspaceId } = await getUserWorkspace();
  const { error } = await supabase
    .from("campaign_prospects")
    .update({ selected })
    .eq("id", campaignProspectId)
    .eq("workspace_id", workspaceId);
  if (error) throw new Error(error.message);
  revalidatePath("/app");
}

export async function selectAllQualifiedAction(campaignId: string) {
  const { supabase, workspaceId } = await getUserWorkspace();
  const { data: rows } = await supabase
    .from("campaign_prospects")
    .select("id, prospects(is_relevant, score)")
    .eq("campaign_id", campaignId)
    .eq("workspace_id", workspaceId);

  const ids = (rows ?? [])
    .filter((r) => {
      const p = Array.isArray(r.prospects) ? r.prospects[0] : r.prospects;
      return p && (p as { is_relevant?: boolean }).is_relevant !== false;
    })
    .map((r) => r.id);

  if (ids.length) {
    await supabase
      .from("campaign_prospects")
      .update({ selected: true })
      .in("id", ids);
  }
  revalidatePath(`/app/campaigns/${campaignId}`);
}

export async function generateMessagesAction(campaignId: string) {
  await getUserWorkspace();
  await triggerGenerateMessages(campaignId);
  revalidatePath(`/app/campaigns/${campaignId}`);
}

export async function updateMessageAction(
  messageId: string,
  formData: FormData,
) {
  const { supabase, workspaceId } = await getUserWorkspace();
  const subject = String(formData.get("subject") ?? "");
  const body = String(formData.get("body") ?? "");
  const { error } = await supabase
    .from("messages")
    .update({ subject, body, status: "EDITED" })
    .eq("id", messageId)
    .eq("workspace_id", workspaceId);
  if (error) throw new Error(error.message);
  revalidatePath("/app");
}

export async function setMessageStatusAction(
  messageId: string,
  status: "APPROVED" | "REJECTED" | "PENDING_REVIEW",
) {
  const { supabase, workspaceId } = await getUserWorkspace();
  const patch: Record<string, unknown> = { status };
  if (status === "APPROVED") patch.approved_at = new Date().toISOString();
  const { error } = await supabase
    .from("messages")
    .update(patch)
    .eq("id", messageId)
    .eq("workspace_id", workspaceId);
  if (error) throw new Error(error.message);
  revalidatePath("/app");
}

export async function regenerateMessageAction(messageId: string) {
  const { supabase, workspaceId } = await getUserWorkspace();
  const { data: message } = await supabase
    .from("messages")
    .select("campaign_id")
    .eq("id", messageId)
    .eq("workspace_id", workspaceId)
    .single();
  if (!message) throw new Error("Message not found");

  await supabase
    .from("messages")
    .update({ status: "GENERATING" })
    .eq("id", messageId);

  // Re-run generate for campaign; existing approved messages are skipped
  await triggerGenerateMessages(message.campaign_id);
  revalidatePath(`/app/campaigns/${message.campaign_id}`);
}

export async function launchOutboxAction(campaignId: string) {
  const { supabase, workspaceId } = await getUserWorkspace();
  const { count } = await supabase
    .from("messages")
    .select("*", { count: "exact", head: true })
    .eq("campaign_id", campaignId)
    .eq("workspace_id", workspaceId)
    .eq("status", "APPROVED");

  if (!count) throw new Error("No approved messages to send");
  await triggerLaunchOutbox(campaignId);
  revalidatePath(`/app/campaigns/${campaignId}`);
  return { count };
}

export async function updateProspectAction(
  prospectId: string,
  formData: FormData,
) {
  const { supabase, workspaceId } = await getUserWorkspace();
  const displayName = String(formData.get("displayName") ?? "");
  const locationGuess = String(formData.get("locationGuess") ?? "");
  const summary = String(formData.get("summary") ?? "");
  const { error } = await supabase
    .from("prospects")
    .update({
      display_name: displayName,
      location_guess: locationGuess || null,
      summary: summary || null,
    })
    .eq("id", prospectId)
    .eq("workspace_id", workspaceId);
  if (error) throw new Error(error.message);
  revalidatePath("/app");
}
