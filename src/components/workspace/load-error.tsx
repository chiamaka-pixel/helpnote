"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/feedback";
import { LogoutForm } from "@/features/auth/auth-forms";

export function WorkspaceLoadError() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <main className="ws-page ws-auth">
      <Alert tone="error" announce="assertive" title="Could not open your workspace">Check your connection and try again.</Alert>
      <Button loading={pending} onClick={() => startTransition(() => router.refresh())}>Try again</Button>
      <LogoutForm hasPendingWork={false} />
    </main>
  );
}
