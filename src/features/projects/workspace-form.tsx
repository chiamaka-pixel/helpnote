"use client";

import { useActionState, useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/feedback";
import { FormLabel, Select, Textarea, TextInput } from "@/components/ui/fields";

export type FormField = {
  name: string; label: string; type?: "date" | "number" | "url" | "textarea";
  options?: Record<string, string>; required?: boolean; max?: number;
};
export type WorkspaceActionState = { error?: string };
type Action = (previous: WorkspaceActionState, form: FormData) => Promise<WorkspaceActionState>;

export function WorkspaceForm({ action, fields, initial, submit, heading }: {
  action: Action; fields: FormField[]; initial?: Record<string, string | number | null>; submit: string; heading: string;
}) {
  const [state, run, pending] = useActionState(action, {});
  const [values, setValues] = useState(initial ?? {});
  const base = useId();
  return <form className="ws-form" action={run}>
    {fields.length > 0 && <fieldset className="ws-form-grid" disabled={pending}>
      <legend>{heading}</legend>
      {fields.map(({ name, label, options, type, required, max }) => {
        const props = {
          id: base + name, name, required, value: values[name] ?? "",
          onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
            const value = event.target.value;
            setValues((current) => ({ ...current, [name]: value }));
          },
        };
        return <div key={name} className={type === "textarea" ? "ws-field ws-field-full" : "ws-field"}>
          <FormLabel htmlFor={props.id}>{label}</FormLabel>
          {options ? <Select {...props}><option value="">Choose {label.toLowerCase()}</option>
            {Object.entries(options).map(([key, value]) => <option key={key} value={key}>{value}</option>)}</Select>
            : type === "textarea" ? <Textarea {...props} rows={3} maxLength={max ?? 12000} />
              : <TextInput {...props} type={type ?? "text"} maxLength={max} min={type === "number" ? 0 : undefined}
                max={type === "number" ? 1_000_000 : undefined} />}
        </div>;
      })}
    </fieldset>}
    {state.error && <Alert tone="error" title={state.error} announce="assertive" />}
    <Button loading={pending} type="submit">{submit}</Button>
  </form>;
}
