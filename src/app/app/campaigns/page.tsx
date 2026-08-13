import Link from "next/link";
import { getUserWorkspace } from "@/lib/auth";
import { StatusBadge } from "@/components/ui/status-badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";

export default async function CampaignsPage() {
  const { supabase, workspaceId } = await getUserWorkspace();
  const { data: campaigns } = await supabase
    .from("campaigns")
    .select("*")
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: false });

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl text-stone-900">Campaigns</h1>
          <p className="mt-1 text-sm text-stone-600">
            One campaign = one outreach objective.
          </p>
        </div>
        <Link href="/app/campaigns/new">
          <Button>New campaign</Button>
        </Link>
      </div>

      {!campaigns?.length ? (
        <EmptyState
          title="No campaigns"
          description="Define a target audience, discover prospects, and run approved email outreach."
          action={
            <Link href="/app/campaigns/new">
              <Button>Create your first campaign</Button>
            </Link>
          }
        />
      ) : (
        <div className="overflow-hidden rounded-lg border border-stone-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-stone-200 bg-stone-50 text-stone-500">
              <tr>
                <th className="px-4 py-3 font-medium">Name</th>
                <th className="px-4 py-3 font-medium">Target</th>
                <th className="px-4 py-3 font-medium">Sources</th>
                <th className="px-4 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {campaigns.map((c) => (
                <tr key={c.id} className="border-b border-stone-100 last:border-0">
                  <td className="px-4 py-3">
                    <Link
                      href={`/app/campaigns/${c.id}`}
                      className="font-medium hover:underline"
                    >
                      {c.name}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-stone-600">{c.target}</td>
                  <td className="px-4 py-3 text-stone-600">
                    {(c.sources ?? []).join(", ")}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={c.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
