"use client";

import { useActionState, useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/feedback";
import { FormLabel, TextInput } from "@/components/ui/fields";
import { saveShift } from "./shift-actions";

export type ShiftFields = { title: string; starts_on: string; start_time: string; ends_on: string; end_time: string; time_zone: string };

const fields = [
  { name: "title", label: "Shift title", type: "text", max: 180 },
  { name: "starts_on", label: "Start date", type: "date" },
  { name: "start_time", label: "Start time", type: "time" },
  { name: "ends_on", label: "End date", type: "date" },
  { name: "end_time", label: "End time", type: "time" },
  { name: "time_zone", label: "Time zone", type: "text", max: 100 },
] as const;

export function ShiftForm({ id: originalId, version = null, initial }: { id: string; version?: string | null; initial: ShiftFields }) {
  const base = useId();
  const [id] = useState(originalId);
  const [values, setValues] = useState(initial);
  const [result, submit, pending] = useActionState(saveShift.bind(null, id, version), {});
  return <form className="ws-form" action={submit}>
    <fieldset className="ws-form-grid" disabled={pending}>
      <legend>{version ? "Edit shift" : "New shift"}</legend>
      {fields.map((field) => <div className="ws-field" key={field.name}>
        <FormLabel htmlFor={base + field.name}>{field.label}</FormLabel>
        <TextInput id={base + field.name} type={field.type} name={field.name} required
          maxLength={"max" in field ? field.max : undefined} value={values[field.name]} onChange={(event) => {
            const value = event.target.value;
            setValues((previous) => ({ ...previous, [field.name]: value }));
          }} />
      </div>)}
    </fieldset>
    {result.error && <Alert tone="error" title={result.error} announce="assertive" />}
    <Button type="submit" loading={pending}>{version ? "Save changes" : "Save shift"}</Button>
  </form>;
}
