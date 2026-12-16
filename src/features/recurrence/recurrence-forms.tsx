"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/feedback";
import { FormLabel, TextInput } from "@/components/ui/fields";
import {
  setRecurrencePaused,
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

export function RecurringTaskForm({ today }: { today: string }) {
  const [state, action, pending] = useActionState(createRecurringTask, {});

  return <form action={action} className="ws-form">
    <fieldset disabled={pending} className="ws-form-grid">
      <legend>New recurring task</legend>

      <div className="ws-field">
        <FormLabel htmlFor="repeat-title">Task title</FormLabel>
        <TextInput id="repeat-title" name="title" required maxLength={180}
          placeholder="e.g. Practice TypeScript" />
      </div>

      <div className="ws-field">
        <FormLabel htmlFor="repeat-priority">Priority</FormLabel>
        <select id="repeat-priority" name="priority" defaultValue="Normal">
          <option>Low</option>
          <option>Normal</option>
          <option>High</option>
        </select>
      </div>

      <div className="ws-field recurrence-wide">
        <FormLabel htmlFor="repeat-description">Description</FormLabel>
        <textarea id="repeat-description" name="description"
          rows={3} maxLength={10000} placeholder="Optional task details" />
      </div>

      <div className="ws-field">
        <FormLabel htmlFor="repeat-start">Start date</FormLabel>
        <TextInput id="repeat-start" name="starts_on" type="date"
          defaultValue={today} required />
      </div>

      <div className="ws-field">
        <FormLabel htmlFor="repeat-end">End date (optional)</FormLabel>
        <TextInput id="repeat-end" name="ends_on" type="date" />
      </div>

      <div className="ws-field">
        <FormLabel htmlFor="repeat-frequency">Repeat frequency</FormLabel>
        <select id="repeat-frequency" name="frequency" defaultValue="daily">
          <option value="daily">Daily</option>
          <option value="weekly">Weekly</option>
          <option value="monthly">Monthly</option>
        </select>
      </div>

      <div className="ws-field">
        <FormLabel htmlFor="repeat-interval">Repeat every</FormLabel>
        <TextInput id="repeat-interval" name="interval" type="number"
          min={1} max={365} defaultValue={1} required />
      </div>
    </fieldset>

    <p className="recurrence-muted">
      Repeat every 1 for each day, week or month.
      Use a larger number for custom intervals.
    </p>

    <Feedback state={state} />
    <Button type="submit" loading={pending}>Save recurring task</Button>
  </form>;
}

export function RotationForm({
  today,
  zone,
}: {
  today: string;
  zone: string;
}) {
  const [state, action, pending] = useActionState(createShiftRotation, {});
  const [work, setWork] = useState("48");
  const [rest, setRest] = useState("96");

  return <form action={action} className="ws-form">
    <fieldset disabled={pending} className="ws-form-grid">
      <legend>New work rotation</legend>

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
        <FormLabel htmlFor="rotation-title">Schedule title</FormLabel>
        <TextInput id="rotation-title" name="title" required maxLength={180}
          placeholder="e.g. Hospital work rotation" />
      </div>

      <div className="ws-field">
        <FormLabel htmlFor="rotation-date">First shift date</FormLabel>
        <TextInput id="rotation-date" name="starts_on" type="date"
          defaultValue={today} required />
      </div>

      <div className="ws-field">
        <FormLabel htmlFor="rotation-time">Start time</FormLabel>
        <TextInput id="rotation-time" name="start_time" type="time"
          defaultValue="08:00" required />
      </div>

      <div className="ws-field">
        <FormLabel htmlFor="rotation-work">Working hours</FormLabel>
        <TextInput id="rotation-work" name="work_hours" type="number"
          min={1} max={48} value={work} required
          onChange={(event) => setWork(event.target.value)} />
      </div>

      <div className="ws-field">
        <FormLabel htmlFor="rotation-rest">Rest hours</FormLabel>
        <TextInput id="rotation-rest" name="rest_hours" type="number"
          min={1} max={720} value={rest} required
          onChange={(event) => setRest(event.target.value)} />
      </div>

      <div className="ws-field recurrence-wide">
        <FormLabel htmlFor="rotation-zone">Time zone</FormLabel>
        <TextInput id="rotation-zone" name="time_zone"
          defaultValue={zone} required maxLength={100} />
      </div>
    </fieldset>

    <p className="recurrence-muted">
      Each cycle starts with working hours, followed by rest hours.
      Overnight and multi-day shifts are supported.
    </p>

    <Feedback state={state} />
    <Button type="submit" loading={pending}>Save work rotation</Button>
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
