import { Button } from "@/components/ui/button";
import { FormLabel, Select } from "@/components/ui/fields";
import { exportSections, projectTemplates } from "./project-export-model";
import { applyTemplate } from "./project-template-actions";
import { WorkspaceForm } from "./workspace-form";

export function ProjectTools({ project, archived }: { project: string; archived: boolean }) {
  return <div className="ws-inline-actions">
    {!archived && <details className="hn-workspace-record"><summary>Apply a project template</summary>
      <p>Add optional milestone suggestions with no dates or completion claims.</p>
      <WorkspaceForm fields={[{ name: "template", label: "Template", options: projectTemplates, required: true }]}
        heading="Milestone template" submit="Apply template" action={applyTemplate.bind(null, project)} />
    </details>}
    <details className="hn-workspace-record"><summary>Export project</summary>
      <form method="get" action={`/api/projects/${project}/export`} className="ws-form">
        <fieldset><legend>Sections to include</legend>
          <div className="hn-project-facts">{Object.entries(exportSections).map(([key, label]) =>
            <label key={key}><input type="checkbox" name="section" value={key} defaultChecked={["overview", "milestones", "tasks"].includes(key)} /> {label}</label>)}</div>
        </fieldset>
        <FormLabel htmlFor="project-export-format">Export format</FormLabel>
        <Select id="project-export-format" name="format"><option value="markdown">Markdown</option><option value="json">JSON</option><option value="csv">CSV (structured sections)</option></Select>
        <Button type="submit">Download export</Button>
      </form>
    </details>
  </div>;
}
