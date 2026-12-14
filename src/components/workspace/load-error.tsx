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
    <main className="ws-auth" aria-labelledby="workspace-error-title">
      <div className="ws-auth-card">
        <div className="ws-auth-heading">
          <h1 id="workspace-error-title">Could not open your workspace</h1>
        </div>
        <Alert tone="error" announce="assertive" title="Check your connection and try again." />
        <div className="ws-inline-actions">
          <Button loading={pending} onClick={() => startTransition(() => router.refresh())}>Try again</Button>
          <LogoutForm hasPendingWork={false} />
        </div>
      </div>
    </main>
  );
}
