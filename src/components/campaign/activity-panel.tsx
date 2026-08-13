import { getUserWorkspace } from "@/lib/auth";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusBadge } from "@/components/ui/status-badge";

export async function ActivityPanel({ campaignId }: { campaignId: string }) {
  const { supabase, workspaceId } = await getUserWorkspace();

  const { data: messageIds } = await supabase
    .from("messages")
    .select("id")
    .eq("campaign_id", campaignId);

  const ids = (messageIds ?? []).map((m) => m.id);
  const { data: events } = ids.length
    ? await supabase
        .from("message_events")
        .select("*")
        .eq("workspace_id", workspaceId)
        .in("message_id", ids)
        .order("created_at", { ascending: false })
        .limit(50)
    : { data: [] };

  const { data: runs } = await supabase
    .from("discovery_runs")
    .select("*")
    .eq("campaign_id", campaignId)
    .order("created_at", { ascending: false });

  if (!events?.length && !runs?.length) {
    return (
      <EmptyState
        title="No activity yet"
        description="Discovery runs and delivery events will appear here."
      />
    );
  }

  return (
    <div className="space-y-6">
      <section>
        <h3 className="text-sm font-semibold uppercase tracking-wide text-stone-500">
          Discovery
        </h3>
        <div className="mt-3 space-y-2">
          {(runs ?? []).map((run) => (
            <div
              key={run.id}
              className="flex items-center justify-between rounded-md border border-stone-200 bg-white px-3 py-2 text-sm"
            >
              <span>
                {run.provider} · {run.result_count} results
              </span>
              <StatusBadge status={run.status} />
            </div>
          ))}
        </div>
      </section>
      <section>
        <h3 className="text-sm font-semibold uppercase tracking-wide text-stone-500">
          Message events
        </h3>
        <div className="mt-3 space-y-2">
          {(events ?? []).length === 0 ? (
            <p className="text-sm text-stone-500">No delivery events yet.</p>
          ) : (
            (events ?? []).map((event) => (
              <div
                key={event.id}
                className="rounded-md border border-stone-200 bg-white px-3 py-2 text-sm"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium">{event.event_type}</span>
                  <span className="text-xs text-stone-500">
                    {new Date(event.created_at).toLocaleString()}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
