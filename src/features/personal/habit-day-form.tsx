"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/feedback";
import { setHabitDay } from "./personal-actions";

type Outcome = "done" | "skipped" | "clear";

export function HabitDayForm({ id, day, label, selected }: {
  id: string;
  day: string;
  label: string;
  selected?: "done" | "skipped";
}) {
  const router = useRouter();
  const [pending, setPending] = useState<Outcome | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function update(outcome: Outcome) {
    if (pending) return;

    setPending(outcome);
    setError(null);
    setMessage(null);

    try {
      const result = await setHabitDay(id, day, outcome);

      if (result.error) {
        setError(result.error);
        return;
      }

      setMessage(
        outcome === "done" ? "Marked as done." :
        outcome === "skipped" ? "Habit skipped." :
        "Completion cleared."
      );

      router.refresh();
    } catch {
      setError("Could not update this habit. Please try again.");
    } finally {
      setPending(null);
    }
  }

  return (
    <div role="group" aria-label={`Record habit for ${label}`}>
      <div className="ws-inline-actions">
        <Button
          type="button"
          variant={selected === "done" ? "primary" : "outline"}
          disabled={pending !== null}
          aria-pressed={selected === "done"}
          onClick={() => update("done")}
        >
          {pending === "done" ? "Saving..." : "Done"}
        </Button>

        <Button
          type="button"
          variant={selected === "skipped" ? "primary" : "outline"}
          disabled={pending !== null}
          aria-pressed={selected === "skipped"}
          onClick={() => update("skipped")}
        >
          {pending === "skipped" ? "Saving..." : "Skip"}
        </Button>

        <button
          type="button"
          className="hn-button hn-habit-reset"
          data-variant="outline"
          disabled={pending !== null || !selected}
          onClick={() => update("clear")}
        >
          {pending === "clear" ? "Resetting..." : "Reset"}
        </button>
      </div>

      {error && (
        <Alert tone="error" title={error} announce="assertive" />
      )}

      {message && (
        <p className="hn-habit-message" role="status">
          {message}
        </p>
      )}
    </div>
  );
}