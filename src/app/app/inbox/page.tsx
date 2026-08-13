import { getUserWorkspace } from "@/lib/auth";
import { EmptyState } from "@/components/ui/empty-state";

export default async function InboxPage() {
  const { supabase, workspaceId } = await getUserWorkspace();
  const { data: conversations } = await supabase
    .from("conversations")
    .select(
      "id, subject, channel, last_message_at, prospects(display_name), campaigns(name)",
    )
    .eq("workspace_id", workspaceId)
    .order("last_message_at", { ascending: false, nullsFirst: false });

  if (!conversations?.length) {
    return (
      <div className="space-y-4">
        <h1 className="font-display text-3xl text-stone-900">Inbox</h1>
        <EmptyState
          title="No conversations yet"
          description="Replies to outbound emails will thread here via Resend inbound."
        />
      </div>
    );
  }

  const withMessages = await Promise.all(
    conversations.map(async (conv) => {
      const { data: messages } = await supabase
        .from("conversation_messages")
        .select("*")
        .eq("conversation_id", conv.id)
        .order("occurred_at", { ascending: true });
      return { conv, messages: messages ?? [] };
    }),
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl text-stone-900">Inbox</h1>
        <p className="mt-1 text-sm text-stone-600">
          Unified conversation model (email live; more channels later).
        </p>
      </div>

      <div className="space-y-4">
        {withMessages.map(({ conv, messages }) => {
          const prospect = Array.isArray(conv.prospects)
            ? conv.prospects[0]
            : conv.prospects;
          const campaign = Array.isArray(conv.campaigns)
            ? conv.campaigns[0]
            : conv.campaigns;
          return (
            <div
              key={conv.id}
              className="rounded-lg border border-stone-200 bg-white p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-medium">
                    {(prospect as { display_name?: string } | null)
                      ?.display_name ?? "Unknown"}
                  </p>
                  <p className="text-xs text-stone-500">
                    {(campaign as { name?: string } | null)?.name} ·{" "}
                    {conv.channel}
                  </p>
                </div>
                <p className="text-xs text-stone-500">
                  {conv.last_message_at
                    ? new Date(conv.last_message_at).toLocaleString()
                    : ""}
                </p>
              </div>
              <div className="mt-4 space-y-2">
                {messages.map((m) => (
                  <div
                    key={m.id}
                    className={`rounded-md px-3 py-2 text-sm ${
                      m.direction === "inbound"
                        ? "bg-teal-50 text-teal-950"
                        : "bg-stone-50 text-stone-800"
                    }`}
                  >
                    <p className="text-xs uppercase tracking-wide opacity-70">
                      {m.direction}
                    </p>
                    {m.subject ? (
                      <p className="mt-1 font-medium">{m.subject}</p>
                    ) : null}
                    <p className="mt-1 whitespace-pre-wrap">{m.body}</p>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
