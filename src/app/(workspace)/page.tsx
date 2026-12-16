import { Suspense } from "react";
import { WorkspaceLoading } from "@/components/workspace/shared";
import { Dashboard } from "@/features/dashboard/dashboard";
import { projectSummary } from "@/features/projects/project-data";
import { loadPersonalDashboard } from "@/features/dashboard/dashboard-data";

async function DashboardContent() {
  const [projects, personal] = await Promise.all([
    projectSummary().catch(() => null),
    loadPersonalDashboard().catch(() => null),
  ]);

  return <Dashboard projects={projects} personal={personal} />;
}

export default function Home() {
  return (
    <Suspense fallback={<WorkspaceLoading />}>
      <DashboardContent />
    </Suspense>
  );
}