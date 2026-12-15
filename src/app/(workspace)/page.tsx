import { Suspense } from "react";
import { WorkspaceLoading } from "@/components/workspace/shared";
import { Dashboard } from "@/features/dashboard/dashboard";
import { projectSummary } from "@/features/projects/project-data";

async function DashboardContent() {
  return <Dashboard projects={await projectSummary().catch(() => null)} />;
}

export default function Home() {
  return <Suspense fallback={<WorkspaceLoading />}><DashboardContent /></Suspense>;
}
