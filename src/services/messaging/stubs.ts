import type { MessagingProvider } from "@/services/messaging/types";
import type { SendMessageResult } from "@/types";

function stub(name: string, channel: string): MessagingProvider {
  return {
    name,
    channel,
    async sendMessage(): Promise<SendMessageResult> {
      throw new Error(`${name} is not enabled in MVP`);
    },
  };
}

export const sentDmProvider = stub("sent.dm", "whatsapp");
export const zernioProvider = stub("zernio", "instagram");
