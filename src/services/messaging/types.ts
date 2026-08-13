import type { SendMessageInput, SendMessageResult } from "@/types";

export interface MessagingProvider {
  readonly channel: string;
  readonly name: string;
  sendMessage(input: SendMessageInput): Promise<SendMessageResult>;
}
