"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/feedback";
import { FormLabel, Select, Textarea, TextInput } from "@/components/ui/fields";
import { Dialog, DialogClose } from "@/components/ui/overlays";
import { changeProjectArchive, saveProject } from "./project-actions";
import { commercialStatuses, developmentStatuses, projectPriorities, projectTypes, type ProjectFields } from "./project-model";

export function ProjectSelect({ name, label, options, empty, value, onChange }: {
  name: string; label: string; options: Record<string, string>; empty?: string;
  value: string; onChange?: (value: string) => void;
}) {
  const props = onChange ? { value, onChange: (event: React.ChangeEvent<HTMLSelectElement>) => onChange(event.target.value) } : { defaultValue: value };
  return <div className="ws-field">
    <FormLabel htmlFor={name}>{label}</FormLabel>
    <Select id={name} name={name} {...props}>
      {empty && <option value="">{empty}</option>}
      {Object.entries(options).map(([key, text]) => <option key={key} value={key}>{text}</option>)}
    </Select>
  </div>;
}

export function ProjectForm({ id, version, project }: { id: string; version: string | null; project?: ProjectFields }) {
  const [state, action, pending] = useActionState(saveProject.bind(null, id, version), { error: "" });
  const [draft, setDraft] = useState({
    title: project?.title ?? "", description: project?.description ?? "", working_name: project?.working_name ?? "",
    project_type: project?.project_type ?? "", industry: project?.industry ?? "", development_status: project?.development_status ?? "",
    commercial_status: project?.commercial_status ?? "", priority: project?.priority ?? "",
    start_date: project?.start_date ?? "", target_date: project?.target_date ?? "",
  });
  const [dirty, setDirty] = useState(false);
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = true; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  function change(key: keyof typeof draft, value: string) {
    setDirty(true);
    setDraft((current) => ({ ...current, [key]: value }));
  }
  return <form className="ws-form" action={action}>
    <fieldset className="ws-form-grid" disabled={pending}>
      <legend className="sr-only">Project information</legend>
      <div className="ws-field ws-field-wide"><FormLabel htmlFor="title">Project name</FormLabel>
        <TextInput id="title" name="title" required pattern={".*\\S.*"} maxLength={120} value={draft.title}
          onChange={(event) => change("title", event.target.value)} /></div>
      <div className="ws-field"><FormLabel htmlFor="working_name">Working product name</FormLabel>
        <TextInput id="working_name" name="working_name" maxLength={120} value={draft.working_name}
          onChange={(event) => change("working_name", event.target.value)} /></div>
      <ProjectSelect name="project_type" label="Project type" empty="Not set" options={projectTypes} value={draft.project_type} onChange={(value) => change("project_type", value)} />
      <div className="ws-field"><FormLabel htmlFor="industry">Industry or category</FormLabel>
        <TextInput id="industry" name="industry" maxLength={120} value={draft.industry} onChange={(event) => change("industry", event.target.value)} /></div>
      <ProjectSelect name="priority" label="Priority" empty="Not set" options={projectPriorities} value={draft.priority} onChange={(value) => change("priority", value)} />
      <ProjectSelect name="development_status" label="Development status" empty="Not set" options={developmentStatuses} value={draft.development_status} onChange={(value) => change("development_status", value)} />
      <ProjectSelect name="commercial_status" label="Commercial status" empty="Not assessed" options={commercialStatuses} value={draft.commercial_status} onChange={(value) => change("commercial_status", value)} />
      <div className="ws-field"><FormLabel htmlFor="start_date">Start date</FormLabel>
        <TextInput id="start_date" name="start_date" type="date" max={draft.target_date || undefined} value={draft.start_date}
          onChange={(event) => change("start_date", event.target.value)} /></div>
      <div className="ws-field"><FormLabel htmlFor="target_date">Target date</FormLabel>
        <TextInput id="target_date" name="target_date" type="date" min={draft.start_date || undefined} value={draft.target_date}
          onChange={(event) => change("target_date", event.target.value)} /></div>
      <div className="ws-field ws-field-full"><FormLabel htmlFor="description">Description</FormLabel>
        <Textarea id="description" name={version && draft.description === project?.description ? undefined : "description"} maxLength={16_000} rows={5} value={draft.description}
          onChange={(event) => change("description", event.target.value)} /></div>
    </fieldset>
    {state.error && <Alert tone="error" announce="assertive" title={state.error} />}
    <div className="ws-inline-actions">
      <Button type="submit" loading={pending}>{version ? "Save project" : "Create project"}</Button>
      <Link className="hn-button" data-variant="ghost" href={version ? `/projects/${id}` : "/projects"}
        onClick={(event) => {
          if (pending || (dirty && !window.confirm("Discard unsaved project changes?"))) event.preventDefault();
        }}>Cancel</Link>
    </div>
  </form>;
}

export function ProjectArchiveControl({ id, archived, version }: { id: string; archived: boolean; version: string }) {
  const [confirming, setConfirming] = useState(false);
  const [state, action, pending] = useActionState(changeProjectArchive.bind(null, id, !archived, version), { error: "" });
  const label = archived ? "Restore project" : "Archive project";
  return <Dialog open={confirming} onOpenChange={(open) => { if (!pending) setConfirming(open); }}
    trigger={<Button variant="outline">{label}</Button>} title={label}
    description={archived ? "Restore this project to the active list?" : "Move this project to the archive? Linked notes and tasks will remain available."}>
    <form action={action}>
      {state.error && <Alert tone="error" announce="assertive" title={state.error} />}
      <div className="hn-dialog-footer">
        <DialogClose asChild><Button variant="ghost" disabled={pending}>Cancel</Button></DialogClose>
        <Button type="submit" loading={pending}>{archived ? "Confirm restore" : "Confirm archive"}</Button>
      </div>
    </form>
  </Dialog>;
}
