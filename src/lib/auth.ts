import { createClient } from "@/lib/supabase/server";

export async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) {
    throw new Error("Unauthorized");
  }
  return { supabase, user };
}

export async function getUserWorkspace() {
  const { supabase, user } = await requireUser();
  const { data: membership, error } = await supabase
    .from("workspace_members")
    .select("workspace_id, role, workspaces(*)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  if (!membership?.workspaces) {
    throw new Error("No workspace found for user");
  }

  const workspace = Array.isArray(membership.workspaces)
    ? membership.workspaces[0]
    : membership.workspaces;

  return {
    supabase,
    user,
    workspaceId: membership.workspace_id as string,
    role: membership.role as string,
    workspace: workspace as {
      id: string;
      name: string;
      slug: string;
    },
  };
}
