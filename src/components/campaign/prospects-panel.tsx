import { getUserWorkspace } from "@/lib/auth";
import { EmptyState } from "@/components/ui/empty-state";
import { ProspectRow } from "@/components/campaign/prospect-row";
import { selectAllQualifiedAction } from "@/services/campaigns/actions";
import { Button } from "@/components/ui/button";

export async function ProspectsPanel({ campaignId }: { campaignId: string }) {
  const { supabase } = await getUserWorkspace();
  const { data: rows } = await supabase
    .from("campaign_prospects")
    .select(
      "id, selected, status, prospects(id, display_name, summary, score, category, location_guess, genres, personalization_facts, is_relevant, prospect_contacts(type, value, platform, url), prospect_sources(source, source_url))",
    )
    .eq("campaign_id", campaignId)
    .order("created_at", { ascending: false });

  if (!rows?.length) {
    return (
      <EmptyState
        title="No prospects yet"
        description="Run discovery to find YouTube and TikTok creators matching this campaign."
      />
    );
  }

  return (
    <div className="space-y-4">
      <form
        action={async () => {
          "use server";
          await selectAllQualifiedAction(campaignId);
        }}
      >
        <Button type="submit" variant="secondary" size="sm">
          Select all qualified
        </Button>
      </form>

      <div className="space-y-3">
        {rows.map((row) => {
          const prospect = Array.isArray(row.prospects)
            ? row.prospects[0]
            : row.prospects;
          if (!prospect) return null;
          return (
            <ProspectRow
              key={row.id}
              campaignProspectId={row.id}
              selected={row.selected}
              prospect={prospect as never}
            />
          );
        })}
      </div>
    </div>
  );
}
