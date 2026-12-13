"use client";

import { useSyncExternalStore } from "react";

function watchMinute(notify: () => void) {
  const timer = window.setInterval(notify, 1000);
  return () => window.clearInterval(timer);
}

export function useClock() {
  const minutes = useSyncExternalStore(watchMinute, () => Math.floor(Date.now() / 60000), () => null);
  return minutes === null ? null : new Date(minutes * 60000);
}

export function dateKey(date: Date) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
}

export function setQuery(changes: Record<string, string | null>) {
  const url = new URL(window.location.href);
  for (const [key, value] of Object.entries(changes)) {
    if (value === null) url.searchParams.delete(key);
    else url.searchParams.set(key, value);
  }
  window.history.replaceState(null, "", url);
}
