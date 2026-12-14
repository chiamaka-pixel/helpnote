import { Suspense, type ReactNode } from "react";
import { redirect } from "next/navigation";
import { WorkspaceLoadError } from "@/components/workspace/load-error";
import { WorkspaceShell } from "@/components/workspace/shell";
import { WorkspaceLoading } from "@/components/workspace/shared";
import { isWorkspaceOwner } from "@/lib/supabase/config";
import { serverSupabase } from "@/lib/supabase/server";
import { loadWorkspace } from "@/lib/supabase/workspace-data";
import "@/components/workspace/workspace.css";

async function PrivateWorkspace({ children }: { children: ReactNode }) {
  const supabase = await serverSupabase();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error?.status && error.status >= 500) return <WorkspaceLoadError />;
  if (!user || !isWorkspaceOwner(user)) redirect("/login");

  const data = await loadWorkspace(supabase, user).catch(() => null);
  if (!data) return <WorkspaceLoadError />;
  return <WorkspaceShell key={user.id} initial={data}>{children}</WorkspaceShell>;
}

export default function WorkspaceLayout({ children }: LayoutProps<"/">) {
  return (
    <Suspense fallback={<main><WorkspaceLoading /></main>}>
      <PrivateWorkspace>{children}</PrivateWorkspace>
    </Suspense>
  );
}
