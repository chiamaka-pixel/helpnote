import { Suspense } from "react";
import { WorkspaceLoading } from "@/components/workspace/shared";
import { ScannerWorkspace } from "@/features/scanner/scanner-workspace";
import { projectOptions } from "@/features/projects/project-data";
import { ProjectLoadError } from "@/features/projects/project-error";
import "@/features/scanner/scanner.css";

export const metadata = { title: "Document Scanner · HelpNote" };

export default function ScannerPage() {
  return <Suspense fallback={<WorkspaceLoading />}><ScannerContent /></Suspense>;
}

async function ScannerContent() {
  const projects = await projectOptions().catch(() => null);
  return projects ? <ScannerWorkspace projects={projects} /> : <ProjectLoadError />;
}
