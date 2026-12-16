"use client";

import { useActionState, useState, useId } from "react";
import type { Row } from "@/lib/supabase/database";
import { shiftFormValue } from "@/features/calendar/calendar-model";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/feedback";
import { FormLabel, TextInput } from "@/components/ui/fields";
import {
  setRecurrencePaused,
  setRecurrenceArchived,
  editRecurringTask,
  editShiftRotation,
  createRecurringTask,
  createShiftRotation,
  generateRecurringOccurrences,
  type RecurrenceState,
} from "./recurrence-actions";

function Feedback({ state }: { state: RecurrenceState }) {
  return <>
    {state.error && <Alert tone="error" title={state.error} />}
    {state.message && <Alert tone="success" title={state.message} />}
  </>;
}

export function RecurringTaskForm({
  today,
  rule,
}: {
  today: string;
  rule?: Row<"task_recurrence_rules">;
}) {
  const prefix = useId();
  const [state, action, pending] = useActionState(
    rule
      ? editRecurringTask.bind(null, rule.id, rule.updated_at)
      : createRecurringTask,
    {},
  );

  return <form action={action} className="ws-form">
    <fieldset disabled={pending} className="ws-form-grid">
      <legend>{rule ? "Edit recurring task" : "New recurring task"}</legend>

      <div className="ws-field">
        <FormLabel htmlFor={prefix + "-repeat-title"}>Task title</FormLabel>
        <TextInput id={prefix + "-repeat-title"} name="title" required maxLength={180}
          defaultValue={rule?.title ?? ""} placeholder="e.g. Practice TypeScript" />
      </div>

      <div className="ws-field">
        <FormLabel htmlFor={prefix + "-repeat-priority"}>Priority</FormLabel>
        <select id={prefix + "-repeat-priority"} name="priority" defaultValue={rule?.priority ?? "Normal"}>
          <option>Low</option>
          <option>Normal</option>
          <option>High</option>
        </select>
      </div>

      <div className="ws-field recurrence-wide">
        <FormLabel htmlFor={prefix + "-repeat-description"}>Description</FormLabel>
        <textarea id={prefix + "-repeat-description"} name="description"
          rows={3} defaultValue={rule?.description ?? ""} maxLength={10000} placeholder="Optional task details" />
      </div>

      <div className="ws-field">
        <FormLabel htmlFor={prefix + "-repeat-start"}>Start date</FormLabel>
        <TextInput id={prefix + "-repeat-start"} name="starts_on" type="date"
          defaultValue={rule?.starts_on ?? today} required />
      </div>

      <div className="ws-field">
        <FormLabel htmlFor={prefix + "-repeat-end"}>End date (optional)</FormLabel>
        <TextInput id={prefix + "-repeat-end"} name="ends_on" type="date" defaultValue={rule?.ends_on ?? ""} />
      </div>

      <div className="ws-field">
        <FormLabel htmlFor={prefix + "-repeat-frequency"}>Repeat frequency</FormLabel>
        <select id={prefix + "-repeat-frequency"} name="frequency" defaultValue={rule?.frequency ?? "daily"}>
          <option value="daily">Daily</option>
          <option value="weekly">Weekly</option>
          <option value="monthly">Monthly</option>
        </select>
      </div>

      <div className="ws-field">
        <FormLabel htmlFor={prefix + "-repeat-interval"}>Repeat every</FormLabel>
        <TextInput id={prefix + "-repeat-interval"} name="interval" type="number"
          min={1} max={365} defaultValue={rule?.repeat_interval ?? 1} required />
      </div>
    </fieldset>

    <p className="recurrence-muted">
      Repeat every 1 for each day, week or month.
      Use a larger number for custom intervals.
    </p>

    <Feedback state={state} />
    <Button type="submit" loading={pending}>{rule ? "Save changes" : "Save recurring task"}</Button>
  </form>;
}

export function RotationForm({
  today,
  zone,
  rule,
}: {
  today: string;
  zone: string;
  rule?: Row<"shift_rotation_rules">;
}) {
  const prefix = useId();
  const [state, action, pending] = useActionState(
    rule
      ? editShiftRotation.bind(null, rule.id, rule.updated_at)
      : createShiftRotation,
    {},
  );

  const [work, setWork] = useState(String(rule?.work_hours ?? 48));
  const [rest, setRest] = useState(String(rule?.rest_hours ?? 96));

  const initial = rule
    ? shiftFormValue(rule.starts_at, rule.time_zone)
    : { date: today, time: "08:00" };

  return <form action={action} className="ws-form">
    <fieldset disabled={pending} className="ws-form-grid">
      <legend>{rule ? "Edit work rotation" : "New work rotation"}</legend>

      <div className="recurrence-presets recurrence-wide">
        <Button type="button" variant="outline"
          onClick={() => { setWork("48"); setRest("48"); }}>
          48h / 48h
        </Button>
        <Button type="button" variant="outline"
          onClick={() => { setWork("48"); setRest("96"); }}>
          48h / 96h
        </Button>
        <Button type="button" variant="outline"
          onClick={() => { setWork("8"); setRest("16"); }}>
          8h / 16h
        </Button>
      </div>

      <div className="ws-field recurrence-wide">
        <FormLabel htmlFor={prefix + "-rotation-title"}>Schedule title</FormLabel>
        <TextInput id={prefix + "-rotation-title"} name="title" required maxLength={180}
          defaultValue={rule?.title ?? ""} placeholder="e.g. Hospital work rotation" />
      </div>

      <div className="ws-field">
        <FormLabel htmlFor={prefix + "-rotation-date"}>First shift date</FormLabel>
        <TextInput id={prefix + "-rotation-date"} name="starts_on" type="date"
          defaultValue={initial.date} required />
      </div>

      <div className="ws-field">
        <FormLabel htmlFor={prefix + "-rotation-time"}>Start time</FormLabel>
        <TextInput id={prefix + "-rotation-time"} name="start_time" type="time"
          defaultValue={initial.time} required />
      </div>

      <div className="ws-field">
        <FormLabel htmlFor={prefix + "-rotation-work"}>Working hours</FormLabel>
        <TextInput id={prefix + "-rotation-work"} name="work_hours" type="number"
          min={1} max={48} value={work} required
          onChange={(event) => setWork(event.target.value)} />
      </div>

      <div className="ws-field">
        <FormLabel htmlFor={prefix + "-rotation-rest"}>Rest hours</FormLabel>
        <TextInput id={prefix + "-rotation-rest"} name="rest_hours" type="number"
          min={1} max={720} value={rest} required
          onChange={(event) => setRest(event.target.value)} />
      </div>

      <div className="ws-field recurrence-wide">
        <FormLabel htmlFor={prefix + "-rotation-zone"}>Time zone</FormLabel>
        <TextInput id={prefix + "-rotation-zone"} name="time_zone"
          defaultValue={rule?.time_zone ?? zone} required maxLength={100} />
      </div>
    </fieldset>

    <p className="recurrence-muted">
      Each cycle starts with working hours, followed by rest hours.
      Overnight and multi-day shifts are supported.
    </p>

    <Feedback state={state} />
    <Button type="submit" loading={pending}>{rule ? "Save changes" : "Save work rotation"}</Button>
  </form>;
}

export function GenerateOccurrencesForm() {
  const [state, action, pending] = useActionState(
    generateRecurringOccurrences, {},
  );

  return <form action={action} className="ws-form">
    <p className="recurrence-muted">
      Generate scheduled tasks and shifts for today and the next 29 days.
      Existing occurrences and their completion states are preserved.
    </p>
    <Feedback state={state} />
    <Button type="submit" loading={pending}>Generate next 30 days</Button>
  </form>;
}

export function RecurrenceStatusForm({
  id,
  kind,
  paused,
}: {
  id: string;
  kind: "task" | "shift";
  paused: boolean;
}) {
  const [state, action, pending] = useActionState(
    setRecurrencePaused.bind(null, kind, id, !paused),
    {},
  );

  return (
    <form action={action} className="ws-form">
      <Feedback state={state} />
      <Button
        type="submit"
        variant="outline"
        loading={pending}
      >
        {paused ? "Resume schedule" : "Pause schedule"}
      </Button>
    </form>
  );
}

export function RecurrenceArchiveForm({
  id, kind, version, archived,
}: {
  id: string;
  kind: "task" | "shift";
  version: string;
  archived: boolean;
}) {
  const [state, action, pending] = useActionState(
    setRecurrenceArchived.bind(
      null, kind, id, version, !archived,
    ),
    {},
  );

  return <form action={action} className="ws-form">
    <Feedback state={state} />
    <Button type="submit" variant="outline" loading={pending}>
      {archived ? "Restore schedule" : "Archive schedule"}
    </Button>
  </form>;
}
