"use client";

import { useState, type FormEvent } from "react";
import { AppearanceSelect } from "@/components/appearance-select";
import { Button } from "@/components/ui/button";
import { FieldDescription, FormLabel, TextInput } from "@/components/ui/fields";
import { useWorkspace } from "@/components/workspace/session";
import { PageIntro } from "@/components/workspace/shared";
import { LogoutForm } from "@/features/auth/auth-forms";
import { DisplayNameSettings } from "./display-name-settings";

export function SettingsWorkspace() {
  const { email, preferences, updatePreferences, saves, hasPendingWork } = useWorkspace();
  const [timeZone, setTimeZone] = useState(preferences.timeZone);
  const [error, setError] = useState("");
  const status = saves.statuses.settings?.status;

  function saveTimeZone(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next = timeZone.trim();
    try {
      if (next) new Intl.DateTimeFormat(undefined, { timeZone: next });
      setError("");
      updatePreferences({ timeZone: next });
    } catch {
      setError("Enter a valid time zone, such as Africa/Lagos or UTC.");
    }
  }

  return (
    <div className="ws-page ws-settings-page">
      <PageIntro title="Settings" description="Manage your account and workspace preferences." />
      <div className="ws-settings-panel">
      <DisplayNameSettings />
      <section className="ws-settings-section" aria-labelledby="appearance-title">
        <div><h2 id="appearance-title">Appearance</h2><p>Choose a theme for your workspace.</p></div>
        <AppearanceSelect className="ws-sidebar-theme ws-settings-appearance" onPreferenceChange={(theme) => updatePreferences({ theme })} />
      </section>
      <section className="ws-settings-section" aria-labelledby="timezone-title">
        <div><h2 id="timezone-title">Time zone</h2><p>Use this time zone for due dates and dashboard activity.</p></div>
        <form onSubmit={saveTimeZone} className="ws-field">
          <FormLabel htmlFor="workspace-time-zone">Workspace time zone</FormLabel>
          <TextInput id="workspace-time-zone" maxLength={100} placeholder="Use browser time zone" value={timeZone}
            aria-invalid={Boolean(error) || undefined} aria-describedby="workspace-time-zone-help"
            onChange={(event) => { setTimeZone(event.target.value); setError(""); }} />
          <FieldDescription id="workspace-time-zone-help">{error || "Enter an IANA time zone or leave blank to use this browser’s time zone."}</FieldDescription>
          <Button type="submit" variant="outline" loading={status === "saving"}>Save time zone</Button>
          {status && <span className="ws-session-label" role="status">{status === "saving" ? "Saving…" : status === "error" ? "Unsaved changes" : "Saved"}</span>}
        </form>
      </section>
      <section className="ws-settings-section" aria-labelledby="account-title">
        <div><h2 id="account-title">Account</h2><p>{email}</p></div>
        <LogoutForm hasPendingWork={hasPendingWork} />
      </section>
      <section className="ws-settings-section" aria-labelledby="storage-title">
        <div><h2 id="storage-title">Workspace &amp; storage</h2><p>Your workspace is saved to your account.</p></div>
        <dl className="ws-settings-list">
          <div><dt>Voice recordings</dt><dd>Audio is stored privately. You can write or paste a transcript on a recording.</dd></div>
        </dl>
      </section>
      </div>
    </div>
  );
}
