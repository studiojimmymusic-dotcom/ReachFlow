import { inngest } from "@/inngest/client";

export async function triggerCampaignDiscovery(campaignId: string) {
  await inngest.send({
    name: "campaign/discover",
    data: { campaignId },
  });
}

export async function triggerQualifyCampaign(campaignId: string) {
  await inngest.send({
    name: "campaign/qualify",
    data: { campaignId },
  });
}

export async function triggerGenerateMessages(campaignId: string) {
  await inngest.send({
    name: "campaign/generate-messages",
    data: { campaignId },
  });
}

export async function triggerLaunchOutbox(campaignId: string) {
  await inngest.send({
    name: "campaign/launch",
    data: { campaignId },
  });
}

export async function triggerProcessInbound(emailId: string) {
  await inngest.send({
    name: "email/inbound.received",
    data: { emailId },
  });
}
