import Link from "next/link";
import { cookies } from "next/headers";
import { Suspense } from "react";
import { BrandMark, Wordmark } from "@/components/brand";
import { Alert } from "@/components/ui/feedback";
import { WorkspaceLoading } from "@/components/workspace/shared";
import { recoveryCookie } from "@/features/auth/recovery";
import { ResetPasswordForm } from "@/features/auth/recovery-forms";
import { isWorkspaceOwner } from "@/lib/supabase/config";
import { serverSupabase } from "@/lib/supabase/server";
import "@/components/workspace/workspace.css";

export const metadata = { title: "Reset password · HelpNote" };

async function RecoverySession() {
  const marker = (await cookies()).get(recoveryCookie)?.value;
  if (marker) {
    const supabase = await serverSupabase();
    const { data } = await supabase.auth.getUser();
    if (data.user?.id === marker && isWorkspaceOwner(data.user)) return <ResetPasswordForm />;
  }
  return <>
    <Alert tone="error" title="This reset link is unavailable or has expired." />
    <Link className="hn-button" data-variant="outline" href="/recover">Request a new reset link</Link>
  </>;
}

export default function ResetPasswordPage() {
  return (
    <main className="ws-page ws-auth">
      <div className="ws-brand"><BrandMark /><Wordmark /></div>
      <h1>Reset password</h1>
      <Suspense fallback={<WorkspaceLoading />}><RecoverySession /></Suspense>
    </main>
  );
}
