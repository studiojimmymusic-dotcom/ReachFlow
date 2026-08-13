import Link from "next/link";
import { notFound } from "next/navigation";
import { getUserWorkspace } from "@/lib/auth";
import { StatusBadge } from "@/components/ui/status-badge";
import { CampaignActions } from "@/components/campaign/campaign-actions";
import { ProspectsPanel } from "@/components/campaign/prospects-panel";
import { MessagesPanel } from "@/components/campaign/messages-panel";
import { OutboxPanel } from "@/components/campaign/outbox-panel";
import { ActivityPanel } from "@/components/campaign/activity-panel";

export default async function CampaignDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const { id } = await params;
  const { tab = "overview" } = await searchParams;
  const { supabase, workspaceId } = await getUserWorkspace();

  const { data: campaign } = await supabase
    .from("campaigns")
    .select("*")
    .eq("id", id)
    .eq("workspace_id", workspaceId)
    .maybeSingle();

  if (!campaign) notFound();

  const { data: campaignConversations } = await supabase
    .from("conversations")
    .select("id")
    .eq("campaign_id", id);

  const conversationIds = (campaignConversations ?? []).map((c) => c.id);

  const [
    { count: prospectCount },
    { count: selectedCount },
    { count: messageCount },
    { count: approvedCount },
    { count: sentCount },
    repliesResult,
    { data: discoveryRuns },
  ] = await Promise.all([
    supabase
      .from("campaign_prospects")
      .select("*", { count: "exact", head: true })
      .eq("campaign_id", id),
    supabase
      .from("campaign_prospects")
      .select("*", { count: "exact", head: true })
      .eq("campaign_id", id)
      .eq("selected", true),
    supabase
      .from("messages")
      .select("*", { count: "exact", head: true })
      .eq("campaign_id", id),
    supabase
      .from("messages")
      .select("*", { count: "exact", head: true })
      .eq("campaign_id", id)
      .eq("status", "APPROVED"),
    supabase
      .from("messages")
      .select("*", { count: "exact", head: true })
      .eq("campaign_id", id)
      .eq("status", "SENT"),
    conversationIds.length
      ? supabase
          .from("conversation_messages")
          .select("*", { count: "exact", head: true })
          .eq("workspace_id", workspaceId)
          .eq("direction", "inbound")
          .in("conversation_id", conversationIds)
      : Promise.resolve({ count: 0 }),
    supabase
      .from("discovery_runs")
      .select("*")
      .eq("campaign_id", id)
      .order("created_at", { ascending: false }),
  ]);

  const replyCount = repliesResult.count ?? 0;

  const tabs = [
    { key: "overview", label: "Overview" },
    { key: "prospects", label: `Prospects (${prospectCount ?? 0})` },
    { key: "messages", label: `Messages (${messageCount ?? 0})` },
    { key: "outbox", label: `Outbox (${approvedCount ?? 0})` },
    { key: "activity", label: "Activity" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link href="/app/campaigns" className="text-sm text-stone-500 hover:underline">
            ← Campaigns
          </Link>
          <h1 className="mt-2 font-display text-3xl text-stone-900">
            {campaign.name}
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <StatusBadge status={campaign.status} />
            <span className="text-sm text-stone-500">
              {campaign.target} · {campaign.location}
            </span>
          </div>
        </div>
        <CampaignActions campaign={campaign} />
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {[
          ["Prospects", prospectCount ?? 0],
          ["Selected", selectedCount ?? 0],
          ["Approved", approvedCount ?? 0],
          ["Sent", sentCount ?? 0],
          ["Replies", replyCount ?? 0],
        ].map(([label, value]) => (
          <div
            key={String(label)}
            className="rounded-lg border border-stone-200 bg-white px-4 py-3"
          >
            <p className="text-xs uppercase tracking-wide text-stone-500">
              {label}
            </p>
            <p className="mt-1 text-xl font-semibold tabular-nums">{value}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-2 border-b border-stone-200 pb-2">
        {tabs.map((t) => (
          <Link
            key={t.key}
            href={`/app/campaigns/${id}?tab=${t.key}`}
            className={`rounded-md px-3 py-1.5 text-sm ${
              tab === t.key
                ? "bg-stone-900 text-white"
                : "text-stone-600 hover:bg-stone-100"
            }`}
          >
            {t.label}
          </Link>
        ))}
      </div>

      {tab === "overview" ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-lg border border-stone-200 bg-white p-5">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-stone-500">
              Brief
            </h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div>
                <dt className="text-stone-500">Pitch</dt>
                <dd className="mt-1 text-stone-800">{campaign.pitch}</dd>
              </div>
              <div>
                <dt className="text-stone-500">CTA</dt>
                <dd className="mt-1 text-stone-800">{campaign.cta}</dd>
              </div>
              <div>
                <dt className="text-stone-500">Tone</dt>
                <dd className="mt-1 text-stone-800">{campaign.tone}</dd>
              </div>
              <div>
                <dt className="text-stone-500">Sources</dt>
                <dd className="mt-1 text-stone-800">
                  {(campaign.sources ?? []).join(", ")}
                </dd>
              </div>
              <div>
                <dt className="text-stone-500">Daily limit</dt>
                <dd className="mt-1 text-stone-800">{campaign.daily_limit}</dd>
              </div>
            </dl>
          </div>
          <div className="rounded-lg border border-stone-200 bg-white p-5">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-stone-500">
              Discovery runs
            </h2>
            <div className="mt-4 space-y-2">
              {(discoveryRuns ?? []).length === 0 ? (
                <p className="text-sm text-stone-500">
                  No discovery runs yet. Click Find prospects to start.
                </p>
              ) : (
                (discoveryRuns ?? []).map((run) => (
                  <div
                    key={run.id}
                    className="flex items-center justify-between rounded-md border border-stone-100 px-3 py-2 text-sm"
                  >
                    <div>
                      <p className="font-medium">{run.provider}</p>
                      <p className="text-stone-500">{run.keyword}</p>
                      {run.error_message ? (
                        <p className="mt-1 text-xs text-red-600">{run.error_message}</p>
                      ) : null}
                    </div>
                    <div className="text-right">
                      <StatusBadge status={run.status} />
                      <p className="mt-1 text-xs text-stone-500">
                        {run.result_count} results
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      ) : null}

      {tab === "prospects" ? <ProspectsPanel campaignId={id} /> : null}
      {tab === "messages" ? <MessagesPanel campaignId={id} /> : null}
      {tab === "outbox" ? <OutboxPanel campaignId={id} /> : null}
      {tab === "activity" ? <ActivityPanel campaignId={id} /> : null}
    </div>
  );
}
