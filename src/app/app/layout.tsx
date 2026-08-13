import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { createClient } from "@/lib/supabase/server";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: membership } = await supabase
    .from("workspace_members")
    .select("workspaces(name)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  const workspace = membership?.workspaces
    ? Array.isArray(membership.workspaces)
      ? membership.workspaces[0]
      : membership.workspaces
    : null;

  const workspaceName =
    (workspace as { name?: string } | null)?.name ?? "Workspace";

  return <AppShell workspaceName={workspaceName}>{children}</AppShell>;
}
