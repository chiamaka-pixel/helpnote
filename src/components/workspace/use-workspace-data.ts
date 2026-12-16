"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { applyThemePreference } from "@/components/appearance-select";
import { audioMimeType, audioSaveError, reportAudioFailure, voiceBucket } from "@/features/recordings/audio";
import { transcriptionEndpoint, type TranscriptionResponse, type TranscriptionSnapshot } from "@/features/recordings/transcription";
import { browserSupabase } from "@/lib/supabase/browser";
import { isWorkspaceOwner } from "@/lib/supabase/config";
import type { Update } from "@/lib/supabase/database";
import { noteFromRow, preferencesFromRow, recordingFromRow, result, taskFromRow } from "@/lib/supabase/workspace-data";
import type { Note, Preferences, Recording, Task, WorkspaceData } from "./model";
import { appendNoteText } from "./note-text";
import { SaveConflict, useSaveQueue } from "./use-save-queue";

const defaultCategories = ["Personal", "Work", "Ideas"];

export function useWorkspaceData(initial: WorkspaceData) {
  const [data, setData] = useState(initial);
  const [lastTaskSnapshot, setLastTaskSnapshot] = useState(initial.tasks);
  const [lastNoteSnapshot, setLastNoteSnapshot] = useState(initial.notes);
  const [savedNotes, setSavedNotes] = useState(initial.notes);
  if (initial.tasks !== lastTaskSnapshot) {
    setLastTaskSnapshot(initial.tasks);
    setData((current) => ({ ...current, tasks: initial.tasks }));
  }
  if (initial.notes !== lastNoteSnapshot) {
    setLastNoteSnapshot(initial.notes);
    const previousIds = new Set(lastNoteSnapshot.map(({ id }) => id));
    const received = initial.notes.filter(({ id }) => !previousIds.has(id));
    if (received.length) {
      const appendNew = (current: Note[]) => {
        const ids = new Set(current.map(({ id }) => id));
        return [...received.filter(({ id }) => !ids.has(id)), ...current];
      };
      setData((current) => ({ ...current, notes: appendNew(current.notes) }));
      setSavedNotes(appendNew);
    }
  }
  const [busy, setBusy] = useState<string[]>([]);
  const [operationError, setOperationError] = useState("");
  const [previews, setPreviews] = useState<Record<string, string>>({});
  const operationKeys = useRef(new Set<string>());
  const savedNoteRevisions = useRef(new Map(initial.notes.map(({ id, revision }) => [id, revision])));
  const drafts = useRef(new Map(initial.notes.map((note) => [note.id, note])));
  const preferenceDraft = useRef(initial.preferences);
  const creationIds = useRef(new Map<string, { signature: string; id: string }>());
  const audioDrafts = useRef(new Map<string, { blob: Blob; url: string }>());
  const saves = useSaveQueue();

  useLayoutEffect(() => {
    // Register new canonical notes created by server actions before the editor
    // can submit changes. Keep local drafts and their revision tokens.
    for (const note of initial.notes) {
      if (!drafts.current.has(note.id)) {
        drafts.current.set(note.id, note);
        savedNoteRevisions.current.set(note.id, note.revision);
      }
    }
  }, [initial.notes]);

  useEffect(() => {
    if (initial.preferences.theme) applyThemePreference(initial.preferences.theme);
  }, [initial.preferences.theme]);

  useEffect(() => {
    const audio = audioDrafts.current;
    const operations = operationKeys.current;
    function beforeUnload(event: BeforeUnloadEvent) {
      if (!audio.size && !operations.size) return;
      event.preventDefault();
      event.returnValue = true;
    }
    window.addEventListener("beforeunload", beforeUnload);
    return () => {
      window.removeEventListener("beforeunload", beforeUnload);
      for (const { url } of audio.values()) URL.revokeObjectURL(url);
    };
  }, []);

  function setCollection<Key extends "notes" | "tasks" | "recordings">(
    key: Key, change: (items: WorkspaceData[Key]) => WorkspaceData[Key],
  ) {
    setData((current) => ({ ...current, [key]: change(current[key]) }));
  }

  async function operate<T>(key: string, message: string, run: () => Promise<T>) {
    if (operationKeys.current.has(key)) return undefined;
    operationKeys.current.add(key);
    setBusy((current) => [...current, key]);
    setOperationError("");
    try {
      return await run();
    } catch {
      setOperationError(message);
      return undefined;
    } finally {
      operationKeys.current.delete(key);
      setBusy((current) => current.filter((item) => item !== key));
    }
  }

  function createId(key: string, input: unknown) {
    const signature = JSON.stringify(input);
    const previous = creationIds.current.get(key);
    if (previous?.signature === signature) return previous.id;
    const id = crypto.randomUUID();
    creationIds.current.set(key, { signature, id });
    return id;
  }

  function createNote(projectId = "", initialContent?: Pick<Note, "title" | "document" | "text">, category = "") {
    return operate("create-note", "Could not create the note. Try again.", async () => {
      const client = browserSupabase();
      const id = createId("note", [projectId, initialContent, category]);
      const category_id = await categoryId(category);
      const write = await client.from("notes").upsert({
        id, project_id: projectId || null, category_id,
        ...(initialContent && { title: initialContent.title, document: initialContent.document, plain_text: initialContent.text }),
      }, { onConflict: "id", ignoreDuplicates: true });
      if (write.error) throw write.error;
      const row = result(await client.from("notes").select("*").eq("id", id).single());
      creationIds.current.delete("note");
      const note = { ...noteFromRow(row, data.categories), category };
      drafts.current.set(id, note);
      savedNoteRevisions.current.set(id, note.revision);
      setCollection("notes", (items) => [note, ...items.filter((item) => item.id !== id)]);
      setSavedNotes((items) => [note, ...items.filter((item) => item.id !== id)]);
      return id;
    });
  }

  async function categoryId(name: string) {
    if (!name) return null;
    const existing = data.categories.find((category) => category.name === name);
    if (existing) return existing.id;
    const client = browserSupabase();
    const write = await client.from("categories").upsert({ name, user_id: data.userId }, { onConflict: "user_id,name", ignoreDuplicates: true });
    if (write.error) throw write.error;
    const { id, name: savedName } = result(await client.from("categories").select("*").eq("name", name).single());
    const category = { id, name: savedName };
    setData((current) => current.categories.some(({ id }) => id === category.id)
      ? current : { ...current, categories: [...current.categories, category] });
    return category.id;
  }

  async function persistNote(draft: Note, token: string) {
    const { id } = draft;
    const revision = savedNoteRevisions.current.get(id);
    if (revision === undefined) throw new SaveConflict();
    const client = browserSupabase();
    const row = {
      title: draft.title, category_id: await categoryId(draft.category), project_id: draft.projectId || null,
      pinned: draft.pinned, document: draft.document ?? null, plain_text: draft.text, save_token: token,
    };
    const update = await client.from("notes").update(row).eq("id", id).eq("revision", revision)
      .select("revision,updated_at").maybeSingle();
    if (update.error) throw update.error;
    let saved = update.data;
    if (!saved) {
      const current = await client.from("notes").select("revision,updated_at,save_token").eq("id", id).maybeSingle();
      if (current.error) throw current.error;
      if (!current.data || current.data.save_token !== token) throw new SaveConflict();
      saved = current.data;
    }
    savedNoteRevisions.current.set(id, saved.revision);
    const confirmed = { ...draft, updatedAt: Date.parse(saved.updated_at), revision: saved.revision };
    setSavedNotes((items) => items.map((note) => note.id === id ? confirmed : note));
    return confirmed;
  }

  async function appendToNote(id: string, text: string, assignments: Partial<Pick<Note, "category" | "projectId">>, token: string) {
    const previous = drafts.current.get(id);
    if (!previous || saves.has(id) || operationKeys.current.has(id)) return "busy";
    return operate(id, "Could not append the text. Try again.", async () => {
      const next = { ...previous, ...assignments, ...appendNoteText(previous.document, previous.text, text) };
      try {
        const confirmed = await persistNote(next, token);
        drafts.current.set(id, confirmed);
        setCollection("notes", (items) => items.map((note) => note.id === id ? confirmed : note));
        return "saved";
      } catch (error) {
        if (error instanceof SaveConflict) return "conflict";
        throw error;
      }
    });
  }

  function updateNote(id: string, changes: Partial<Pick<Note, "title" | "category" | "projectId" | "pinned" | "document" | "text">>) {
    const previous = drafts.current.get(id);
    if (!previous || operationKeys.current.has(id)) return;
    const draft = { ...previous, ...changes };
    drafts.current.set(id, draft);
    setCollection("notes", (items) => items.map((note) => note.id === id ? { ...note, ...changes } : note));

    const token = crypto.randomUUID();
    saves.enqueue(id, async () => {
      const { updatedAt, revision } = await persistNote(draft, token);
      setCollection("notes", (items) => items.map((note) => note.id === id ? { ...note, updatedAt, revision } : note));
    }, 500);
  }

  function removeNote(id: string) {
    if (saves.has(id)) return;
    return operate(id, "Could not delete the note. Try again.", async () => {
      const { error } = await browserSupabase().from("notes").delete().eq("id", id);
      if (error) throw error;
      drafts.current.delete(id);
      savedNoteRevisions.current.delete(id);
      setCollection("notes", (items) => items.filter((note) => note.id !== id));
      setSavedNotes((items) => items.filter((note) => note.id !== id));
      return true;
    });
  }

  function createTask(values: Omit<Task, "id" | "completed">) {
    return operate("create-task", "Could not add the task. Try again.", async () => {
      const client = browserSupabase();
      const id = createId("task", values);
      const { error } = await client.from("tasks").upsert({
        id, title: values.title, ...(values.description && { description: values.description }),
        due_date: values.date || null, priority: values.priority, project_id: values.projectId || null,
      }, { onConflict: "id", ignoreDuplicates: true });
      if (error) throw error;
      const task = taskFromRow(result(await client.from("tasks").select("*").eq("id", id).single()));
      creationIds.current.delete("task");
      setCollection("tasks", (items) => [task, ...items.filter((item) => item.id !== id)]);
      return id;
    });
  }

  function writeTask(id: string, changes: Update<"tasks">) {
    return operate(id, "Could not save the task. Try again.", async () => {
      const task = taskFromRow(result(await browserSupabase().from("tasks").update(changes).eq("id", id).select("*").single()));
      setCollection("tasks", (items) => items.map((item) => item.id === id ? task : item));
      return true;
    });
  }

  function updateTask(id: string, values: Omit<Task, "id" | "completed">) {
    const task = data.tasks.find((item) => item.id === id);
    return writeTask(id, { title: values.title, ...(task?.description !== values.description && { description: values.description }),
      due_date: values.date || null, priority: values.priority, project_id: values.projectId || null });
  }

  function toggleTask(id: string) {
    const task = data.tasks.find((item) => item.id === id);
    if (task) void writeTask(id, { status: task.completed ? "open" : "completed" });
  }

  function removeTask(id: string) {
    return operate(id, "Could not delete the task. Try again.", async () => {
      const { error } = await browserSupabase().from("tasks").delete().eq("id", id);
      if (error) throw error;
      setCollection("tasks", (items) => items.filter((task) => task.id !== id));
      return true;
    });
  }

  function releasePreview(id: string) {
    const preview = audioDrafts.current.get(id);
    if (!preview) return;
    URL.revokeObjectURL(preview.url);
    audioDrafts.current.delete(id);
    setPreviews((current) => {
      const remaining = { ...current };
      delete remaining[id];
      return remaining;
    });
  }

  function uploadRecording(recording: Recording) {
    if (recording.localOnly) return;
    return operate(recording.id, "Could not save the recording. Try again.", async () => {
      const draft = audioDrafts.current.get(recording.id);
      let stage = "session";
      let responseStatus: number | undefined;
      let message = draft
        ? "Could not verify your session. Download a local copy before signing in again."
        : "Could not verify your session. Sign in again to check this upload.";
      try {
        const client = browserSupabase();
        const { data: { user }, error } = await client.auth.getUser();
        if (error || user?.id !== data.userId || !isWorkspaceOwner(user)) throw error ?? new Error("Owner session unavailable.");
        const bucket = client.storage.from(voiceBucket);
        let path = recording.path;
        let status = recording.status;
        if (draft) {
          stage = "metadata";
          message = "Could not save the recording details. Retry the upload or download a local copy.";
          const write = await client.from("recordings").upsert({
            id: recording.id, user_id: user.id, title: recording.title, mime_type: recording.mimeType,
            bytes: draft.blob.size, duration_ms: recording.duration,
          }, { onConflict: "id", ignoreDuplicates: true });
          responseStatus = write.status;
          if (write.error) throw write.error;
          const metadata = await client.from("recordings").select("storage_path,status").eq("id", recording.id).single();
          responseStatus = metadata.status;
          if (metadata.error) throw metadata.error;
          const row = result(metadata);
          path = row.storage_path;
          status = row.status;
          if (status === "deleting") throw new Error("Recording deletion is in progress.");
        }

        stage = "upload";
        responseStatus = undefined;
        message = "Could not upload the audio. Retry the upload or download a local copy.";
        const upload = draft && status === "uploading"
          ? await bucket.upload(path, draft.blob, { contentType: recording.mimeType, cacheControl: "0" })
          : undefined;
        if (!upload || upload.error) {
          if (upload?.error) reportAudioFailure(stage, upload.error);
          stage = "check_upload";
          if (!draft) message = "No saved audio was found for this recording. The local copy was held in the tab that recorded it.";
          const existing = await bucket.exists(path);
          if (!existing.data) throw existing.error ?? new Error("Recording data unavailable.");
        }

        stage = "finalize";
        message = "Audio reached Storage, but the recording could not be marked saved. Try again.";
        const update = await client.from("recordings").update({ status: "ready" })
          .eq("id", recording.id).in("status", ["uploading", "ready"]).select("*").single();
        responseStatus = update.status;
        if (update.error) throw update.error;
        const row = result(update);
        setCollection("recordings", (items) => items.map((item) => item.id === recording.id ? recordingFromRow(row, item.transcript) : item));
        releasePreview(recording.id);
        return true;
      } catch (error) {
        reportAudioFailure(stage, error, responseStatus);
        setCollection("recordings", (items) => items.map((item) => item.id === recording.id ? { ...item, uploadError: message } : item));
      }
    });
  }

  function addRecording(blob: Blob, duration: number) {
    const mimeType = audioMimeType(blob.type);
    const uploadError = audioSaveError(blob, mimeType);
    const createdAt = Date.now();
    const stamp = new Intl.DateTimeFormat(undefined, {
      month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: data.preferences.timeZone || undefined,
    }).format(createdAt);
    const id = crypto.randomUUID();
    const recording: Recording = { id, title: `Recording · ${stamp}`, path: `${data.userId}/${id}`,
      mimeType, duration: Math.round(duration), createdAt, transcript: "", savedTranscript: "", status: "uploading",
      transcriptionStatus: "idle", transcriptionLanguages: [], uploadError, localOnly: Boolean(uploadError) };
    const url = URL.createObjectURL(blob);
    audioDrafts.current.set(id, { blob: blob.slice(0, blob.size, mimeType), url });
    setPreviews((current) => ({ ...current, [id]: url }));
    setCollection("recordings", (items) => [recording, ...items]);
    if (!recording.localOnly) void uploadRecording(recording);
    return id;
  }

  function removeRecording(recording: Recording) {
    if (saves.has(recording.id)) return;
    return operate(recording.id, "Could not finish deleting the recording. Try deleting it again.", async () => {
      if (!recording.localOnly) {
        const client = browserSupabase();
        const marked = await client.from("recordings").update({ status: "deleting" }).eq("id", recording.id);
        if (marked.error) throw marked.error;
        setCollection("recordings", (items) => items.map((item) => item.id === recording.id ? { ...item, status: "deleting" } : item));
        const removed = await client.storage.from(voiceBucket).remove([recording.path]);
        if (removed.error) throw removed.error;
        const deleted = await client.from("recordings").delete().eq("id", recording.id);
        if (deleted.error) throw deleted.error;
      }
      releasePreview(recording.id);
      setCollection("recordings", (items) => items.filter((item) => item.id !== recording.id));
      return true;
    });
  }

  function updateRecording(id: string, transcript: string) {
    if (operationKeys.current.has(id)) return;
    setCollection("recordings", (items) => items.map((recording) => recording.id === id ? { ...recording, transcript } : recording));
    saves.enqueue(id, async () => {
      const { error } = await browserSupabase().from("transcripts").upsert(
        { recording_id: id, user_id: data.userId, content: transcript }, { onConflict: "user_id,recording_id" },
      );
      if (error) throw error;
      setCollection("recordings", (items) => items.map((recording) => recording.id === id ? { ...recording, savedTranscript: transcript } : recording));
    }, 500);
  }

  const applyTranscription = useCallback((id: string, snapshot: TranscriptionSnapshot) => {
    setData((current) => ({
      ...current,
      recordings: current.recordings.map((recording) => {
        if (recording.id !== id || recording.status !== "ready") return recording;
        const applyContent = !recording.savedTranscript.trim() && recording.transcript === recording.savedTranscript;
        return {
          ...recording,
          transcriptionStatus: snapshot.status,
          ...(snapshot.status === "completed" && { transcriptionError: undefined }),
          ...(applyContent && { transcript: snapshot.content, savedTranscript: snapshot.content, transcriptionLanguages: snapshot.languages }),
        };
      }),
    }));
  }, []);

  function transcribeRecording(id: string) {
    const recording = data.recordings.find((item) => item.id === id);
    if (recording?.status !== "ready" || recording.transcript.trim() ||
      recording.transcriptionStatus === "processing" || saves.has(id)) return;
    return operate(id, "Could not start transcription. Try again.", async () => {
      setCollection("recordings", (items) => items.map((item) => item.id === id
        ? { ...item, transcriptionStatus: "processing", transcriptionError: undefined } : item));
      let message = "Could not confirm transcription. Check its status before retrying.";
      try {
        const response = await fetch(transcriptionEndpoint(id), { method: "POST" });
        const payload: TranscriptionResponse = await response.json();
        if (payload.transcription) {
          applyTranscription(id, payload.transcription);
          return;
        }
        message = payload.message ?? message;
      } catch {
        // The status request can recover a completed transcript after an interrupted response.
      }
      setCollection("recordings", (items) => items.map((item) => item.id === id
        ? { ...item, transcriptionStatus: "failed", transcriptionError: message } : item));
    });
  }

  function updatePreferences(changes: Partial<Preferences>) {
    const next = { ...preferenceDraft.current, ...changes };
    preferenceDraft.current = next;
    setData((current) => ({ ...current, preferences: next }));
    saves.enqueue("settings", async () => {
      const client = browserSupabase();
      const values = {
        user_id: data.userId,
        ...(next.theme && { theme: next.theme }),
        time_zone: next.timeZone || null,
      };
      const row = result(await client.from("user_settings").upsert(values, { onConflict: "user_id" }).select("*").single());
      if (preferenceDraft.current === next) {
        const saved = preferencesFromRow(row);
        preferenceDraft.current = saved;
        setData((current) => ({ ...current, preferences: saved }));
      }
    }, 250);
  }

  return {
    ...data, savedNotes, categoryNames: [...new Set([...defaultCategories, ...data.categories.map(({ name }) => name)])],
    busy, operationError, clearError: () => setOperationError(""), saves, previews,
    hasPendingWork: busy.length > 0 || Object.keys(previews).length > 0 ||
      Object.values(saves.statuses).some(({ status }) => status !== "saved"),
    createNote, updateNote, appendToNote, removeNote, createTask, updateTask, toggleTask, removeTask,
    addRecording, uploadRecording, removeRecording, updateRecording, applyTranscription, transcribeRecording, updatePreferences,
  };
}
