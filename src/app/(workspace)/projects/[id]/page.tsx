import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { PageIntro, WorkspaceLoading } from "@/components/workspace/shared";
import { projectSession } from "@/features/projects/project-data";
import { ProjectDetail } from "@/features/projects/project-detail";
import { ProjectLoadError } from "@/features/projects/project-error";
import { ProjectForm } from "@/features/projects/project-form";
import { isProjectId, type ProjectParams } from "@/features/projects/project-model";
import "@/features/projects/projects.css";

export const metadata = { title: "Project · HelpNote" };
type Props = { params: Promise<{ id: string }>; searchParams: Promise<ProjectParams> };

async function ProjectContent({ params, searchParams }: Props) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  if (!isProjectId(id)) notFound();
  const session = await projectSession();
  if (!session) redirect("/login");

  const { data, error } = await session.client.from("projects").select("*").eq("id", id).eq("user_id", session.owner).maybeSingle();
  if (error) return <ProjectLoadError title="Could not open this project." />;
  if (!data) notFound();
  if (query.edit === "1") return <div className="ws-page">
    <PageIntro title="Edit project" description={data.title} />
    <ProjectForm id={id} version={data.updated_at} project={data} />
  </div>;
  return <ProjectDetail project={data} notice={typeof query.notice === "string" ? query.notice : ""} />;
}

export default function ProjectPage(props: Props) {
  return <Suspense fallback={<WorkspaceLoading />}><ProjectContent {...props} /></Suspense>;
}
