import { discoverCampaign } from "@/inngest/functions/discover";
import { qualifyCampaign } from "@/inngest/functions/qualify";
import { generateMessages } from "@/inngest/functions/generate";
import { launchCampaign, sendMessage } from "@/inngest/functions/send";
import { processInboundEmail } from "@/inngest/functions/inbound";

export const functions = [
  discoverCampaign,
  qualifyCampaign,
  generateMessages,
  launchCampaign,
  sendMessage,
  processInboundEmail,
];
