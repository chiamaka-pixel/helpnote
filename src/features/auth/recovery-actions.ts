"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { isWorkspaceOwner } from "@/lib/supabase/config";
import { serverSupabase } from "@/lib/supabase/server";
import { recoveryCookie } from "./recovery";

type RequestState = { message: string; sent: boolean };

export async function requestPasswordReset(_previous: RequestState, form: FormData): Promise<RequestState> {
  const email = form.get("email");
  if (typeof email !== "string" || !email.trim() || email.length > 254) {
    return { message: "Enter your email address.", sent: false };
  }
  // Next validates the action origin against the request host. Supabase also checks its redirect allowlist.
  const origin = (await headers()).get("origin");
  if (!origin) return { message: "Reload this page and try again.", sent: false };
  const supabase = await serverSupabase(true);
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
    redirectTo: new URL("/auth/recover", origin).toString(),
  });
  if (error?.status === 429) return { message: "Too many attempts. Wait a moment and try again.", sent: false };
  if (error && (!error.status || error.status >= 500)) {
    return { message: "Could not request a reset link. Try again.", sent: false };
  }
  return { message: "If the account exists, a reset link will arrive by email. Open it in this browser.", sent: true };
}

export async function resetPassword(_previous: string, form: FormData): Promise<string> {
  const password = form.get("password");
  if (typeof password !== "string" || password.length < 8 || password.length > 1024 || password !== form.get("confirmation")) {
    return "Enter matching passwords with at least eight characters.";
  }
  const jar = await cookies();
  const supabase = await serverSupabase(true);
  const { data } = await supabase.auth.getUser();
  if (!data.user || !isWorkspaceOwner(data.user) || jar.get(recoveryCookie)?.value !== data.user.id) {
    return "This reset session has expired. Request a new link.";
  }
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return error.code === "weak_password"
    ? "Choose a stronger password and try again."
    : "Could not set that password. Try a different password or request a new reset link.";

  jar.delete(recoveryCookie);
  await supabase.auth.signOut({ scope: "local" });
  redirect("/login");
}
