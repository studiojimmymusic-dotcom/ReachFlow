import { getUserWorkspace } from "@/lib/auth";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusBadge } from "@/components/ui/status-badge";
import { LaunchOutboxButton } from "@/components/campaign/launch-outbox-button";

export async function OutboxPanel({ campaignId }: { campaignId: string }) {
  const { supabase } = await getUserWorkspace();
  const { data: messages } = await supabase
    .from("messages")
    .select("id, status, subject, prospects(display_name), channel")
    .eq("campaign_id", campaignId)
    .in("status", ["APPROVED", "QUEUED", "SENDING", "SENT", "FAILED", "BOUNCED"])
    .order("updated_at", { ascending: false });

  if (!messages?.length) {
    return (
      <EmptyState
        title="Outbox is empty"
        description="Approve messages in the Messages tab, then launch the batch from here."
      />
    );
  }

  const approvedCount = messages.filter((m) => m.status === "APPROVED").length;

  return (
    <div className="space-y-4">
      <LaunchOutboxButton campaignId={campaignId} approvedCount={approvedCount} />
      <div className="overflow-hidden rounded-lg border border-stone-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-stone-200 bg-stone-50 text-stone-500">
            <tr>
              <th className="px-4 py-3 font-medium">Prospect</th>
              <th className="px-4 py-3 font-medium">Channel</th>
              <th className="px-4 py-3 font-medium">Subject</th>
              <th className="px-4 py-3 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {messages.map((m) => {
              const prospect = Array.isArray(m.prospects)
                ? m.prospects[0]
                : m.prospects;
              return (
                <tr key={m.id} className="border-b border-stone-100 last:border-0">
                  <td className="px-4 py-3">
                    {(prospect as { display_name?: string } | null)?.display_name}
                  </td>
                  <td className="px-4 py-3 capitalize">{m.channel}</td>
                  <td className="px-4 py-3">{m.subject}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={m.status} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
