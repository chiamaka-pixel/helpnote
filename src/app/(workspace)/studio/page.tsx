import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Folder, Plus } from "lucide-react";
import { SectionHeading, WorkspaceEmpty, WorkspaceLoading } from "@/components/workspace/shared";
import { projectSummary } from "@/features/projects/project-data";
import { IntegrationCards } from "@/features/integration/integration-cards";

export const metadata: Metadata = { title: "Business & Software Studio · HelpNote" };

async function StudioOverview() {
  const projects = await projectSummary().catch(() => null);
  return (
    <div className="ws-page">
      <header className="ws-page-intro">
        <div><h1>Business &amp; Software Studio</h1><p>Manage software projects, clients, engagements, and invoices.</p></div>
        <Link className="hn-button" href="/projects/new"><Plus aria-hidden="true" />New project</Link>
      </header>
      <Suspense fallback={<WorkspaceLoading />}><IntegrationCards area="studio" /></Suspense>
      <div className="ws-overview">
        <section>
          <SectionHeading title="Active projects" href="/projects" linkLabel="All projects" count={projects?.count} />
          {projects === null ? <p className="ws-inline-hint">Could not load active projects. Open Projects to retry.</p>
            : projects.items.length ? <ul className="ws-rows">{projects.items.map((project) => (
              <li key={project.id}><Link href={`/projects/${project.id}`}><Folder size={17} aria-hidden="true" />{project.title}</Link></li>
            ))}</ul>
            : <WorkspaceEmpty icon={Folder} title="No active projects">Create a project to start tracking work.</WorkspaceEmpty>}
        </section>
      </div>
    </div>
  );
}

export default function StudioPage() {
  return <Suspense fallback={<WorkspaceLoading />}><StudioOverview /></Suspense>;
}
