"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { FieldDescription, FormLabel, TextInput } from "@/components/ui/fields";
import { useClock } from "@/components/workspace/client-utils";
import { useWorkspace } from "@/components/workspace/session";
import { DISPLAY_NAME_DEFAULT, validateDisplayName } from "./display-name-model";
import type { useDisplayName } from "./use-display-name";
import "./display-name.css";

type NameState = ReturnType<typeof useDisplayName>;

function DisplayNameForm({ account, timeZone }: { account: NameState; timeZone?: string }) {
  const [draft, setDraft] = useState(account.name);
  const [error, setError] = useState("");
  const now = useClock();
  const hour = now ? Number(new Intl.DateTimeFormat("en", {
    hour: "numeric", hourCycle: "h23", timeZone,
  }).format(now)) : undefined;
  const greeting = hour === undefined ? "Welcome" : hour < 12 ? "Good morning" :
    hour < 18 ? "Good afternoon" : "Good evening";
  const checked = validateDisplayName(draft);
  const preview = checked.error ? account.name : checked.value;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (checked.error) { setError(checked.error); return; }
    const failure = await account.save(draft);
    if (failure) setError(failure);
    else setDraft(checked.value);
  }

  return (
    <form className="ws-field hn-display-name-form" onSubmit={submit}>
      <FormLabel htmlFor="workspace-display-name">Display name</FormLabel>
      <TextInput
        id="workspace-display-name"
        value={draft}
        maxLength={128}
        autoComplete="nickname"
        aria-invalid={Boolean(error) || undefined}
        aria-describedby="workspace-display-name-help"
        disabled={account.saving}
        onChange={(event) => { setDraft(event.target.value); setError(""); }}
      />
      <FieldDescription id="workspace-display-name-help">
        {error || "Up to 64 characters. Spaces, underscores, punctuation and emojis are welcome."}
      </FieldDescription>
      <div className="hn-display-name-preview">
        <span className="ws-session-label">Greeting preview</span>
        <strong>{greeting}, {preview}.</strong>
      </div>
      <div className="ws-inline-actions">
        <Button type="submit" variant="outline" loading={account.saving}>Save display name</Button>
        <Button type="button" variant="outline" disabled={account.saving}
          onClick={() => { setDraft(DISPLAY_NAME_DEFAULT); setError(""); }}>
          Use default
        </Button>
      </div>
      {account.saved && draft === account.name && !error &&
        <span className="ws-session-label" role="status">Display name saved to your account.</span>}
      {error && <span className="ws-session-label" role="alert">{error}</span>}
    </form>
  );
}

export function DisplayNameSettings() {
  const { displayName, preferences } = useWorkspace();

  return (
    <section className="ws-settings-section" aria-labelledby="display-name-title">
      <div>
        <h2 id="display-name-title">Profile</h2>
        <p>Personalize your greeting. Your sign-in email and password stay the same.</p>
      </div>
      {displayName.loading ? (
        <p role="status">Loading display name…</p>
      ) : !displayName.ready ? (
        <div className="ws-field">
          <p role="alert">{displayName.loadError}</p>
          <Button type="button" variant="outline" onClick={displayName.retry}>Retry</Button>
        </div>
      ) : (
        <DisplayNameForm key={displayName.name} account={displayName} timeZone={preferences.timeZone || undefined} />
      )}
    </section>
  );
}
