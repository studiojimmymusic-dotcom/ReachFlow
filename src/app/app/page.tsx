import Link from "next/link";
import { getUserWorkspace } from "@/lib/auth";
import { StatusBadge } from "@/components/ui/status-badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";

async function getDashboardStats(workspaceId: string) {
  const { createClient } = await import("@/lib/supabase/server");
  const supabase = await createClient();

  const [
    campaigns,
    prospects,
    messages,
    sent,
    deliveredEvents,
    bounced,
    replies,
  ] = await Promise.all([
    supabase
      .from("campaigns")
      .select("id, name, status, updated_at")
      .eq("workspace_id", workspaceId)
      .order("updated_at", { ascending: false })
      .limit(5),
    supabase
      .from("prospects")
      .select("*", { count: "exact", head: true })
      .eq("workspace_id", workspaceId),
    supabase
      .from("messages")
      .select("*", { count: "exact", head: true })
      .eq("workspace_id", workspaceId),
    supabase
      .from("messages")
      .select("*", { count: "exact", head: true })
      .eq("workspace_id", workspaceId)
      .eq("status", "SENT"),
    supabase
      .from("message_events")
      .select("*", { count: "exact", head: true })
      .eq("workspace_id", workspaceId)
      .eq("event_type", "email.delivered"),
    supabase
      .from("messages")
      .select("*", { count: "exact", head: true })
      .eq("workspace_id", workspaceId)
      .eq("status", "BOUNCED"),
    supabase
      .from("conversation_messages")
      .select("*", { count: "exact", head: true })
      .eq("workspace_id", workspaceId)
      .eq("direction", "inbound"),
  ]);

  return {
    recentCampaigns: campaigns.data ?? [],
    counts: {
      prospects: prospects.count ?? 0,
      messages: messages.count ?? 0,
      sent: sent.count ?? 0,
      delivered: deliveredEvents.count ?? 0,
      bounced: bounced.count ?? 0,
      replies: replies.count ?? 0,
    },
  };
}

export default async function DashboardPage() {
  const { workspaceId } = await getUserWorkspace();
  const { recentCampaigns, counts } = await getDashboardStats(workspaceId);

  const cards = [
    { label: "Prospects found", value: counts.prospects },
    { label: "Messages", value: counts.messages },
    { label: "Sent", value: counts.sent },
    { label: "Delivered", value: counts.delivered },
    { label: "Bounced", value: counts.bounced },
    { label: "Replies", value: counts.replies },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl text-stone-900">Dashboard</h1>
          <p className="mt-1 text-sm text-stone-600">
            Track discovery, approvals, delivery, and replies.
          </p>
        </div>
        <Link href="/app/campaigns/new">
          <Button>New campaign</Button>
        </Link>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card) => (
          <div
            key={card.label}
            className="rounded-lg border border-stone-200 bg-white px-4 py-4"
          >
            <p className="text-xs uppercase tracking-wide text-stone-500">
              {card.label}
            </p>
            <p className="mt-2 text-2xl font-semibold tabular-nums text-stone-900">
              {card.value}
            </p>
          </div>
        ))}
      </div>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-stone-500">
          Recent campaigns
        </h2>
        {recentCampaigns.length === 0 ? (
          <EmptyState
            title="No campaigns yet"
            description="Create a campaign to find prospects and start approved outreach."
            action={
              <Link href="/app/campaigns/new">
                <Button>Create campaign</Button>
              </Link>
            }
          />
        ) : (
          <div className="overflow-hidden rounded-lg border border-stone-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-stone-200 bg-stone-50 text-stone-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Campaign</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Updated</th>
                </tr>
              </thead>
              <tbody>
                {recentCampaigns.map((c) => (
                  <tr key={c.id} className="border-b border-stone-100 last:border-0">
                    <td className="px-4 py-3">
                      <Link
                        href={`/app/campaigns/${c.id}`}
                        className="font-medium text-stone-900 hover:underline"
                      >
                        {c.name}
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={c.status} />
                    </td>
                    <td className="px-4 py-3 text-stone-500">
                      {new Date(c.updated_at).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
