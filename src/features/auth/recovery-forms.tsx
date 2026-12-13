"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/feedback";
import { FormLabel, TextInput } from "@/components/ui/fields";
import { requestPasswordReset, resetPassword } from "./recovery-actions";

export function RequestResetForm() {
  const [state, action, pending] = useActionState(requestPasswordReset, { message: "", sent: false });
  return (
    <form action={action} className="ws-form">
      <div className="ws-field"><FormLabel htmlFor="recovery-email">Email</FormLabel><TextInput id="recovery-email" name="email" type="email" autoComplete="username" maxLength={254} required /></div>
      {state.message && <Alert tone={state.sent ? "information" : "error"} announce="polite" title={state.message} />}
      <Button type="submit" loading={pending} disabled={pending}>Send reset link</Button>
    </form>
  );
}

export function ResetPasswordForm() {
  const [error, action, pending] = useActionState(resetPassword, "");
  return (
    <form action={action} className="ws-form">
      <div className="ws-field"><FormLabel htmlFor="new-password">New password</FormLabel><TextInput id="new-password" name="password" type="password" autoComplete="new-password" minLength={8} maxLength={1024} required /></div>
      <div className="ws-field"><FormLabel htmlFor="confirm-password">Confirm password</FormLabel><TextInput id="confirm-password" name="confirmation" type="password" autoComplete="new-password" minLength={8} maxLength={1024} required /></div>
      {error && <Alert tone="error" announce="assertive" title={error} />}
      <Button type="submit" loading={pending} disabled={pending}>Set password</Button>
    </form>
  );
}
