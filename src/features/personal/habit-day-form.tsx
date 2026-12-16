"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/feedback";
import { setHabitDay } from "./personal-actions";

export function HabitDayForm({ id, day, label, selected }: {
  id: string; day: string; label: string; selected?: "done" | "skipped";
}) {
  const [state, action, pending] = useActionState(async (_previous: { error?: string }, form: FormData) => {
    const outcome = form.get("outcome");
    if (outcome !== "done" && outcome !== "skipped" && outcome !== "clear") return { error: "Choose a habit outcome." };
    return setHabitDay(id, day, outcome);
  }, {});
  return <form action={action} aria-label={`Record habit for ${label}`}>
    <div className="ws-inline-actions">
      <Button type="submit" name="outcome" value="done" variant={selected === "done" ? "primary" : "outline"} disabled={pending}>Done</Button>
      <Button type="submit" name="outcome" value="skipped" variant={selected === "skipped" ? "primary" : "outline"} disabled={pending}>Skip</Button>
      {selected && <Button type="submit" name="outcome" value="clear" variant="ghost" disabled={pending}>Clear</Button>}
    </div>
    {state.error && <Alert tone="error" title={state.error} announce="assertive" />}
  </form>;
}
