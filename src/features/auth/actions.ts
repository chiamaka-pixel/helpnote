"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { isWorkspaceOwner } from "@/lib/supabase/config";
import { serverSupabase } from "@/lib/supabase/server";
import { recoveryCookie } from "./recovery";
import { logSignIn } from "./sign-in-diagnostics";

export async function signIn(_previous: string, form: FormData): Promise<string> {
  const email = form.get("email");
  const password = form.get("password");
  if (typeof email !== "string" || typeof password !== "string" || !email.trim() ||
    email.length > 254 || !password || password.length > 1024) {
    return "Enter your email and password.";
  }

  const supabase = await serverSupabase(true);
  const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
  if (error) {
    logSignIn("rejected", error);
    if (error.status === 429) return "Too many attempts. Wait a moment and try again.";
    if (!error.status || error.status === 404 || error.status >= 500 || error.message === "Invalid API key" ||
      error.code === "email_provider_disabled" || error.code === "provider_disabled" || error.code === "captcha_failed") {
      return "HelpNote sign-in is unavailable. Try again or contact the workspace administrator.";
    }
    return "Sign-in failed. Check your email and password and try again.";
  }
  (await cookies()).delete(recoveryCookie);
  if (!isWorkspaceOwner(data.user)) {
    logSignIn("owner_denied");
    await supabase.auth.signOut({ scope: "local" });
    return "This account does not have access to this workspace.";
  }
  logSignIn("session_created");
  redirect("/");
}

export async function signOut(): Promise<string> {
  const supabase = await serverSupabase(true);
  const { error } = await supabase.auth.signOut({ scope: "local" });
  if (error) return "Sign-out failed. Try again.";
  (await cookies()).delete(recoveryCookie);
  redirect("/login");
}
