import Link from "next/link";
import { cookies } from "next/headers";
import { Suspense } from "react";
import { AuthFrame } from "@/features/auth/auth-frame";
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
    <AuthFrame title="Reset password">
      <Suspense fallback={<WorkspaceLoading />}><RecoverySession /></Suspense>
    </AuthFrame>
  );
}
