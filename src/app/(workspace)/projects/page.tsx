import { Suspense } from "react";
import { redirect } from "next/navigation";
import { WorkspaceLoading } from "@/components/workspace/shared";
import { listProjects, projectSession } from "@/features/projects/project-data";
import { ProjectLoadError } from "@/features/projects/project-error";
import { ProjectIndex } from "@/features/projects/project-index";
import { isProjectId, readProjectFilters, type ProjectParams } from "@/features/projects/project-model";
import "@/features/projects/projects.css";

export const metadata = { title: "Projects · HelpNote" };

async function ProjectsContent({ searchParams }: { searchParams: Promise<ProjectParams> }) {
  const params = await searchParams;
  if (params.new === "1") redirect("/projects/new");
  if (typeof params.id === "string" && isProjectId(params.id)) redirect(`/projects/${params.id}`);
  const session = await projectSession();
  if (!session) redirect("/login");
  const filters = readProjectFilters(params);
  const result = await listProjects(session, filters).catch(() => null);
  return result ? <ProjectIndex filters={filters} result={result} /> : <ProjectLoadError />;
}

export default function ProjectsPage({ searchParams }: { searchParams: Promise<ProjectParams> }) {
  return <Suspense fallback={<WorkspaceLoading />}><ProjectsContent searchParams={searchParams} /></Suspense>;
}
