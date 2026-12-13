import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AppearanceSelect } from "@/components/appearance-select";
import { BrandMark, Wordmark } from "@/components/brand";
import { WorkspaceLoading } from "@/components/workspace/shared";
import { LoginForm } from "@/features/auth/auth-forms";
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
    <main className="ws-page ws-auth">
      <div className="ws-brand"><BrandMark /><Wordmark /></div>
      <h1>Sign in</h1>
      <LoginForm />
      <Link className="hn-button" data-variant="ghost" href="/recover">Forgot password?</Link>
      <AppearanceSelect className="ws-sidebar-theme" />
    </main>
  );
}

export default function LoginPage() {
  return <Suspense fallback={<WorkspaceLoading />}><SignIn /></Suspense>;
}
