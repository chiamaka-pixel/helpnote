import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { PageIntro, WorkspaceLoading } from "@/components/workspace/shared";
import { projectSession } from "@/features/projects/project-data";
import { ProjectDetail } from "@/features/projects/project-detail";
import { ProjectLoadError } from "@/features/projects/project-error";
import { ProjectForm } from "@/features/projects/project-form";
import { isProjectId, type ProjectParams } from "@/features/projects/project-model";
import { ProjectRoadmap } from "@/features/projects/project-roadmap";
import { ProjectBoard } from "@/features/projects/project-board";
import { ProjectEntries } from "@/features/projects/project-entries";
import { ProjectActivity } from "@/features/projects/project-activity";
import { ProjectSummary } from "@/features/projects/project-summary";
import { ProjectTools } from "@/features/projects/project-tools";
import type { EntryKind } from "@/features/projects/entry-model";
import { progressLabel } from "@/features/projects/workspace-model";
import { WorkspaceNavigation } from "@/features/projects/workspace-navigation";
import "@/features/projects/projects.css";

export const metadata = { title: "Project · HelpNote" };
type Props = { params: Promise<{ id: string }>; searchParams: Promise<ProjectParams> };
const entrySections = {
  research: ["research"], requirements: ["requirement"], engineering: ["engineering", "decision"], issues: ["issue"], journal: ["journal"],
  commercial: ["commercial"], resources: ["repository", "deployment", "resource"],
} satisfies Record<string, EntryKind[]>;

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
  if (query.section === "roadmap") return <div className="ws-page">
    <WorkspaceNavigation project={id} section="roadmap" />
    <ProjectRoadmap project={data} query={query} />
  </div>;
  if (query.section === "kanban") return <div className="ws-page">
    <WorkspaceNavigation project={id} section="kanban" />
    <ProjectBoard project={data} query={query} />
  </div>;
  if (typeof query.section === "string" && Object.hasOwn(entrySections, query.section)) {
    const section = query.section as keyof typeof entrySections;
    return <div className="ws-page">
      <WorkspaceNavigation project={id} section={section} />
      <ProjectEntries project={data} query={query} section={section} kinds={entrySections[section]} />
      {section === "journal" && <ProjectActivity project={id} />}
    </div>;
  }
  const progress = await session.client.rpc("project_milestone_progress", { p_project: id });
  const count = progress.data?.[0];
  return <>
    <div className="ws-page hn-project-nav-page"><WorkspaceNavigation project={id} section="overview" /></div>
    <ProjectDetail project={data} notice={typeof query.notice === "string" ? query.notice : ""}
      progress={count ? progressLabel(count.completed, count.total) : "Unavailable"} />
    <div className="ws-page">
      <ProjectTools project={id} archived={Boolean(data.archived_at)} />
      <ProjectSummary id={id} />
      <ProjectEntries project={data} query={query} section="overview" kinds={["overview"]} />
    </div>
  </>;
}

export default function ProjectPage(props: Props) {
  return <Suspense fallback={<WorkspaceLoading />}><ProjectContent {...props} /></Suspense>;
}
