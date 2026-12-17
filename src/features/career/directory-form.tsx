"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/feedback";
import { FormLabel, Select, Textarea, TextInput } from "@/components/ui/fields";
import { archiveDirectoryRecord, changeAffiliation, saveDirectoryRecord } from "./directory-actions";
import { directoryLimits, type DirectoryFields, type DirectoryKind } from "./directory-model";

const initial = { error: "" };

export function DirectoryForm({ kind, id, version, fields }: {
  kind: DirectoryKind; id: string; version: string | null; fields?: DirectoryFields;
}) {
  const [state, action, pending] = useActionState(saveDirectoryRecord.bind(null, kind, id, version), initial);
  const [draft, setDraft] = useState<DirectoryFields>(() => ({
    name: fields?.name ?? "", category: fields?.category ?? "", detail: fields?.detail ?? "",
    city: fields?.city ?? "", email: fields?.email ?? "", phone: fields?.phone ?? "",
    website: fields?.website ?? "", notes: fields?.notes ?? "",
  }));
  const labels: Record<keyof DirectoryFields, string> = {
    name: "Name", category: kind === "contacts" ? "Professional relationship" : "Organization type",
    detail: kind === "contacts" ? "Job title or role" : "Industry", city: "Location", email: "Email",
    phone: "Phone", website: "Professional website", notes: "Private notes",
  };
  const inputTypes = { email: "email", phone: "tel", website: "url" } as const;

  return <form className="ws-form ws-directory-form" action={action}>
    <fieldset className="ws-form-grid" disabled={pending}>
      <legend className="sr-only">Directory details</legend>
      {(Object.keys(labels) as (keyof DirectoryFields)[]).map((key) => {
        const props = {
          id: `directory-${key}`, name: key, value: draft[key], maxLength: directoryLimits[key],
          onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
            setDraft((current) => ({ ...current, [key]: event.target.value })),
        };
        return <div key={key} className={`ws-field${key === "notes" ? " ws-field-full" : ""}`}>
          <FormLabel htmlFor={props.id}>{labels[key]}</FormLabel>
          {key === "notes" ? <Textarea {...props} rows={5} /> : <TextInput {...props}
            {...(key in inputTypes && { type: inputTypes[key as keyof typeof inputTypes] })}
            required={key === "name"} />}
        </div>;
      })}
    </fieldset>
    {state.error && <Alert tone="error" announce="assertive" title={state.error} />}
    <Button type="submit" loading={pending}>{version ? "Save changes" : "Create record"}</Button>
  </form>;
}

export function DirectoryArchive({ kind, id, archived, version }: {
  kind: DirectoryKind; id: string; archived: boolean; version: string;
}) {
  const [state, action, pending] = useActionState(archiveDirectoryRecord.bind(null, kind, id, version, !archived), initial);
  return <form action={action}>
    <Button type="submit" variant="outline" loading={pending}>{archived ? "Restore record" : "Archive record"}</Button>
    {state.error && <Alert tone="error" announce="assertive" title={state.error} />}
  </form>;
}

export function AffiliationForm({ kind, id, choices, remove, relatedId, relatedLabel }: {
  kind: DirectoryKind; id: string; choices?: { id: string; name: string }[];
  remove?: boolean; relatedId?: string; relatedLabel?: string;
}) {
  const [state, action, pending] = useActionState(changeAffiliation.bind(null, kind, id, Boolean(remove)), initial);
  return <form action={action} className={remove ? "ws-directory-unlink" : "ws-directory-link-form"}>
    {remove ? <input type="hidden" name="related" value={relatedId} />
      : <div className="ws-field">
        <FormLabel htmlFor="affiliation">Record to link</FormLabel>
        <Select id="affiliation" name="related" required defaultValue="">
          <option value="">Choose a record</option>
          {choices?.map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}
        </Select>
      </div>}
    <Button type="submit" loading={pending} variant={remove ? "ghost" : "outline"}
      aria-label={remove ? `Unlink ${relatedLabel}` : undefined}>{remove ? "Unlink" : "Link record"}</Button>
    {state.error && <Alert tone="error" announce="assertive" title={state.error} />}
  </form>;
}
