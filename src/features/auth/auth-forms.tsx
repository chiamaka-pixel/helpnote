"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/feedback";
import { FormLabel, TextInput } from "@/components/ui/fields";
import { signIn, signOut } from "./actions";

export function LoginForm() {
  const [error, action, pending] = useActionState(signIn, "");
  return (
    <form action={action} className="ws-form">
      <div className="ws-field"><FormLabel htmlFor="email">Email</FormLabel><TextInput id="email" name="email" type="email" autoComplete="username" maxLength={254} required /></div>
      <div className="ws-field"><FormLabel htmlFor="password">Password</FormLabel><TextInput id="password" name="password" type="password" autoComplete="current-password" maxLength={1024} required /></div>
      {error && <Alert tone="error" announce="assertive" title={error} />}
      <Button type="submit" loading={pending} disabled={pending}>{pending ? "Signing in…" : "Sign in"}</Button>
    </form>
  );
}

export function LogoutForm({ hasPendingWork }: { hasPendingWork: boolean }) {
  const [error, action, pending] = useActionState(signOut, "");
  return (
    <form action={action}>
      <Button type="submit" variant="outline" loading={pending} disabled={hasPendingWork || pending}>{pending ? "Signing out…" : "Sign out"}</Button>
      {hasPendingWork && <p className="ws-inline-hint">Finish or discard unsaved changes to sign out.</p>}
      {error && <Alert tone="error" announce="assertive" title={error} />}
    </form>
  );
}
