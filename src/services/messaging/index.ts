import { resendProvider } from "@/services/messaging/resend";
import { sentDmProvider, zernioProvider } from "@/services/messaging/stubs";
import type { MessagingProvider } from "@/services/messaging/types";
import type { MessageChannel } from "@/types";

const byChannel: Partial<Record<MessageChannel, MessagingProvider>> = {
  email: resendProvider,
  whatsapp: sentDmProvider,
  instagram: zernioProvider,
  x: zernioProvider,
  facebook: zernioProvider,
  telegram: zernioProvider,
};

export function getMessagingProvider(channel: MessageChannel): MessagingProvider {
  const provider = byChannel[channel];
  if (!provider) {
    throw new Error(`No messaging provider for channel: ${channel}`);
  }
  return provider;
}
