"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/feedback";
import { WorkspaceForm, type FormField, type WorkspaceActionState } from "@/features/projects/workspace-form";
import { saveCalendarEntry } from "./calendar-actions";

export function CreateCalendarEntry({ draftId, day, fields }: { draftId: string; day: string; fields: FormField[] }) {
  const [id] = useState(draftId);
  return <WorkspaceForm action={saveCalendarEntry.bind(null, id, null)} fields={fields}
    initial={{ event_date: day }} submit="Save entry" heading="All-day entry" />;
}

export function CalendarControl({ action, children, label }: {
  action: () => Promise<WorkspaceActionState>;
  children: string;
  label?: string;
}) {
  const [state, submit, pending] = useActionState(action, {});
  return <form action={submit}>
    <Button type="submit" variant="outline" aria-label={label} loading={pending}>{children}</Button>
    {state.error && <Alert tone="error" title={state.error} announce="assertive" />}
  </form>;
}

export function CalendarRefresh() {
  const router = useRouter();
  useEffect(() => {
    const refreshVisible = () => {
      if (document.visibilityState === "visible") router.refresh();
    };
    const timer = window.setInterval(refreshVisible, 60_000);
    document.addEventListener("visibilitychange", refreshVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refreshVisible);
    };
  }, [router]);
  return null;
}
