"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/feedback";

export function ProjectLoadError({ title = "Could not load projects." }: { title?: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return <div className="ws-page">
    <Alert tone="error" announce="assertive" title={title} />
    <Button variant="outline" loading={pending} onClick={() => startTransition(() => router.refresh())}>Try again</Button>
  </div>;
}
