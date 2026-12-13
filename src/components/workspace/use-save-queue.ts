"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type Save = () => Promise<void>;
type Entry = { next?: Save; failed?: Save; timer?: ReturnType<typeof setTimeout>; running: boolean };
export type SaveStatus = "saving" | "saved" | "error";

export class SaveConflict extends Error {}

export function useSaveQueue() {
  const entries = useRef(new Map<string, Entry>());
  const [statuses, setStatuses] = useState<Record<string, { status: SaveStatus; conflict?: boolean }>>({});

  const report = useCallback((key: string, status: SaveStatus, conflict = false) => {
    setStatuses((current) => ({ ...current, [key]: { status, conflict } }));
  }, []);

  const flush = useCallback(async function flush(key: string, entry: Entry, retry = false) {
    if (entry.running || (entry.failed && !retry)) return;
    const save = entry.failed ?? entry.next;
    if (!save) return;
    if (!entry.failed) entry.next = undefined;
    entry.failed = undefined;
    entry.running = true;
    report(key, "saving");
    try {
      await save();
    } catch (error) {
      entry.failed = save;
      report(key, "error", error instanceof SaveConflict);
    } finally {
      entry.running = false;
    }
    if (entry.failed) return;
    if (entry.next && !entry.timer) void flush(key, entry);
    if (!entry.next && !entry.running) {
      entries.current.delete(key);
      report(key, "saved");
    }
  }, [report]);

  function enqueue(key: string, save: Save, delay = 0) {
    const entry = entries.current.get(key) ?? { running: false };
    entries.current.set(key, entry);
    entry.next = save;
    clearTimeout(entry.timer);
    entry.timer = undefined;
    if (entry.failed) return;
    report(key, "saving");
    if (!delay) {
      void flush(key, entry);
      return;
    }
    entry.timer = setTimeout(() => {
      entry.timer = undefined;
      void flush(key, entry);
    }, delay);
  }

  function retry(key: string) {
    const entry = entries.current.get(key);
    if (entry) void flush(key, entry, true);
  }

  function has(key: string) {
    return entries.current.has(key);
  }

  useEffect(() => {
    const work = entries.current;
    function beforeUnload(event: BeforeUnloadEvent) {
      if (!work.size) return;
      event.preventDefault();
      event.returnValue = true;
    }
    function onHide() {
      if (document.visibilityState !== "hidden") return;
      for (const [key, entry] of work) {
        clearTimeout(entry.timer);
        entry.timer = undefined;
        void flush(key, entry);
      }
    }
    window.addEventListener("beforeunload", beforeUnload);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      window.removeEventListener("beforeunload", beforeUnload);
      document.removeEventListener("visibilitychange", onHide);
      for (const entry of work.values()) clearTimeout(entry.timer);
    };
  }, [flush]);

  return { enqueue, retry, has, statuses };
}
