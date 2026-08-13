import { createServiceClient } from "@/lib/supabase/admin";

export async function assertWorkspaceAccess(
  workspaceId: string,
  userId: string,
) {
  const admin = createServiceClient();
  const { data, error } = await admin
    .from("workspace_members")
    .select("id")
    .eq("workspace_id", workspaceId)
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new Error("Forbidden");
}
