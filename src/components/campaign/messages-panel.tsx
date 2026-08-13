import { getUserWorkspace } from "@/lib/auth";
import { EmptyState } from "@/components/ui/empty-state";
import { MessageReviewCard } from "@/components/campaign/message-review-card";

export async function MessagesPanel({ campaignId }: { campaignId: string }) {
  const { supabase } = await getUserWorkspace();
  const { data: messages } = await supabase
    .from("messages")
    .select(
      "*, prospects(display_name, prospect_contacts(type, value))",
    )
    .eq("campaign_id", campaignId)
    .order("created_at", { ascending: false });

  if (!messages?.length) {
    return (
      <EmptyState
        title="No messages yet"
        description="Select prospects with email contacts, then generate personalized emails for review."
      />
    );
  }

  return (
    <div className="space-y-4">
      {messages.map((message) => {
        const prospect = Array.isArray(message.prospects)
          ? message.prospects[0]
          : message.prospects;
        const contacts =
          (prospect as { prospect_contacts?: Array<{ type: string; value: string }> } | null)
            ?.prospect_contacts ?? [];
        const email = contacts.find((c) => c.type === "email")?.value;
        return (
          <MessageReviewCard
            key={message.id}
            message={{
              id: message.id,
              status: message.status,
              subject: message.subject,
              body: message.body,
              validation_result: message.validation_result,
            }}
            prospectName={
              (prospect as { display_name?: string } | null)?.display_name ??
              "Prospect"
            }
            email={email}
          />
        );
      })}
    </div>
  );
}
