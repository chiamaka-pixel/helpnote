import type { SupabaseClient, User } from "@supabase/supabase-js";
import type { Category, Note, Preferences, Project, Recording, Task, WorkspaceData } from "@/components/workspace/model";
import type { Database, Row } from "./database";

export function noteFromRow(row: Row<"notes">, categories: Category[]): Note {
  return {
    id: row.id, title: row.title, document: row.document ?? undefined, text: row.plain_text,
    category: categories.find(({ id }) => id === row.category_id)?.name ?? "",
    pinned: row.pinned, projectId: row.project_id ?? "", updatedAt: Date.parse(row.updated_at), revision: row.revision,
  };
}

export function taskFromRow(row: Row<"tasks">): Task {
  return { id: row.id, title: row.title, description: row.description ?? "", date: row.due_date ?? "", priority: row.priority,
    projectId: row.project_id ?? "", completed: row.status === "completed" };
}

export function projectFromRow(row: Row<"projects">): Project {
  return { id: row.id, title: row.title, description: row.description, status: row.status };
}

export function recordingFromRow(row: Row<"recordings">, transcript = ""): Recording {
  return { id: row.id, title: row.title, path: row.storage_path, mimeType: row.mime_type,
    duration: row.duration_ms, createdAt: Date.parse(row.created_at), status: row.status, transcript, savedTranscript: transcript,
    transcriptionStatus: row.transcription_status ?? "idle", transcriptionLanguages: row.transcription_languages ?? [] };
}

export function preferencesFromRow(row: Row<"user_settings"> | null): Preferences {
  const theme = row?.theme ?? null;
  try {
    const timeZone = row?.time_zone ? new Intl.DateTimeFormat(undefined, { timeZone: row.time_zone }).resolvedOptions().timeZone : "";
    return { theme, timeZone };
  } catch {
    return { theme, timeZone: "" };
  }
}

type QueryResult<T> = { data: T | null; error: unknown };

export function result<T>({ data, error }: QueryResult<T>): NonNullable<T> {
  if (error || data == null) throw new Error("Workspace data request failed.");
  return data;
}

async function allRows<T>(query: (from: number, to: number) => PromiseLike<QueryResult<T[]>>) {
  const rows: T[] = [];
  const size = 100;
  for (let from = 0; ; from += size) {
    const page = result(await query(from, from + size - 1));
    rows.push(...page);
    if (page.length < size) return rows;
  }
}

export async function loadWorkspace(client: SupabaseClient<Database>, user: User): Promise<WorkspaceData> {
  const owner = user.id;
  const [categories, notes, tasks, projects, recordings, transcripts, settings] = await Promise.all([
    allRows((from, to) => client.from("categories").select("id,name").eq("user_id", owner).order("name").order("id").range(from, to)),
    allRows((from, to) => client.from("notes").select("*").eq("user_id", owner).order("created_at", { ascending: false }).order("id").range(from, to)),
    allRows((from, to) => client.from("tasks").select("*").eq("user_id", owner).order("created_at", { ascending: false }).order("id").range(from, to)),
    allRows((from, to) => client.from("projects").select("*").eq("user_id", owner).order("created_at", { ascending: false }).order("id").range(from, to)),
    allRows((from, to) => client.from("recordings").select("*").eq("user_id", owner).order("created_at", { ascending: false }).order("id").range(from, to)),
    allRows((from, to) => client.from("transcripts").select("recording_id,content").eq("user_id", owner).order("id").range(from, to)),
    client.from("user_settings").select("*").eq("user_id", owner).maybeSingle(),
  ]);
  if (settings.error) throw new Error("Workspace settings request failed.");

  const transcriptByRecording = new Map(transcripts.map(({ recording_id, content }) => [recording_id, content]));
  return {
    categories, notes: notes.map((row) => noteFromRow(row, categories)), tasks: tasks.map(taskFromRow),
    projects: projects.map(projectFromRow), recordings: recordings.map((row) => recordingFromRow(row, transcriptByRecording.get(row.id))),
    preferences: preferencesFromRow(settings.data), email: user.email ?? "", userId: owner,
  };
}
