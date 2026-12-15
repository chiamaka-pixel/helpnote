import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { WorkspaceLoading } from "@/components/workspace/shared";
import { LoginForm } from "@/features/auth/auth-forms";
import { AuthFrame } from "@/features/auth/auth-frame";
import { isWorkspaceOwner } from "@/lib/supabase/config";
import { serverSupabase } from "@/lib/supabase/server";
import "@/components/workspace/workspace.css";

export const metadata = { title: "Sign in · HelpNote" };

async function SignIn() {
  const supabase = await serverSupabase();
  const { data: claims } = await supabase.auth.getClaims();
  if (isWorkspaceOwner(claims?.claims ?? null)) {
    const { data } = await supabase.auth.getUser();
    if (isWorkspaceOwner(data.user)) redirect("/");
  }
  return (
    <AuthFrame title="Sign in" description="Sign in to your private workspace." footer={<Link href="/recover">Forgot password?</Link>}>
      <LoginForm />
    </AuthFrame>
  );
}

export default function LoginPage() {
  return <Suspense fallback={<WorkspaceLoading />}><SignIn /></Suspense>;
}
