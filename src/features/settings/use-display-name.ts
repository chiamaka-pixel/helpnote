"use client";

import { useEffect, useRef, useState } from "react";
import { browserSupabase } from "@/lib/supabase/browser";
import { isWorkspaceOwner } from "@/lib/supabase/config";
import {
  DISPLAY_NAME_DEFAULT,
  DISPLAY_NAME_METADATA_KEY,
  displayNameFromMetadata,
  validateDisplayName,
} from "./display-name-model";

export function useDisplayName(userId: string) {
  const [name, setName] = useState(DISPLAY_NAME_DEFAULT);
  const [loading, setLoading] = useState(true);
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const savingRef = useRef(false);
  const loadVersion = useRef(0);

  useEffect(() => {
    let active = true;
    const client = browserSupabase();
    const version = ++loadVersion.current;
    const unavailable = () => {
      if (!active || version !== loadVersion.current) return;
      setLoading(false);
      setReady(false);
      setLoadError("Could not load your display name. Try again.");
    };

    const { data: { subscription } } = client.auth.onAuthStateChange((event, session) => {
      // Only update cosmetic state here; never make an async Auth call inside this callback.
      if (!active || event !== "USER_UPDATED" || !session || session.user.id !== userId || !isWorkspaceOwner(session.user)) return;
      loadVersion.current++;
      setName(displayNameFromMetadata(session.user.user_metadata[DISPLAY_NAME_METADATA_KEY]));
      setLoading(false);
      setReady(true);
      setLoadError("");
      setSaved(false);
    });

    void client.auth.getUser().then(({ data: { user }, error }) => {
      if (!active || version !== loadVersion.current) return;
      if (error || !user || user.id !== userId || !isWorkspaceOwner(user)) {
        unavailable();
        return;
      }
      setName(displayNameFromMetadata(user.user_metadata[DISPLAY_NAME_METADATA_KEY]));
      setLoading(false);
      setReady(true);
      setLoadError("");
    }).catch(unavailable);

    return () => { active = false; subscription.unsubscribe(); };
  }, [userId, retryCount]);

  function retry() {
    setLoading(true);
    setReady(false);
    setLoadError("");
    setRetryCount(value => value + 1);
  }

  async function save(value: string): Promise<string | null> {
    const checked = validateDisplayName(value);
    if (checked.error) return checked.error;
    if (!ready) return "Your account is not ready. Try again.";
    if (savingRef.current) return "Please wait for the current save.";
    savingRef.current = true;
    setSaving(true);
    setSaved(false);
    try {
      const client = browserSupabase();
      const verified = await client.auth.getUser();
      if (verified.error || !verified.data.user || verified.data.user.id !== userId || !isWorkspaceOwner(verified.data.user)) {
        return "Your account session could not be verified. Sign in again.";
      }
      // This is an editable user_metadata value, not an authorization claim.
      const { data, error } = await client.auth.updateUser({
        data: { [DISPLAY_NAME_METADATA_KEY]: checked.value },
      });
      if (error || !data.user || data.user.id !== userId ||
          data.user.user_metadata[DISPLAY_NAME_METADATA_KEY] !== checked.value) {
        return "Could not confirm the name was saved. Please try again.";
      }
      loadVersion.current++;
      setName(checked.value);
      setSaved(true);
      return null;
    } catch {
      return "Could not save your display name. Please try again.";
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  return { name, ready, loading, loadError, saving, saved, retry, save };
}
