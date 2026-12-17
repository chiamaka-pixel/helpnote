import { projectSession } from "@/features/projects/project-data";
import { csvCell, exportSections, markdownText, structuredExports, type ExportSection } from "@/features/projects/project-export-model";
import { isProjectId } from "@/features/projects/project-model";
import type { Database } from "@/lib/supabase/database";
import type { SupabaseClient } from "@supabase/supabase-js";

type RecordLine = { title: string; summary: string; [key: string]: unknown };
const entryKinds = {
  overview: ["overview"], research: ["research"], requirements: ["requirement"], engineering: ["engineering", "decision"],
  issues: ["issue"], journal: ["journal"], commercial: ["commercial"], resources: ["repository", "deployment", "resource"],
} as const;
const limit = 200;
const headers = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };
const failure = (status: number, message: string) => Response.json({ error: message }, { status, headers });

async function exportRecords(client: SupabaseClient<Database>, owner: string, id: string, section: ExportSection): Promise<RecordLine[]> {
  if (section === "milestones") {
    const { data, error } = await client.from("project_milestones")
      .select("title,description,criteria,status,priority,phase,start_date,target_date,completed_on,position")
      .eq("user_id", owner).eq("project_id", id).is("archived_at", null).order("position").order("id").limit(limit + 1);
    if (error) throw new Error("Read failed");
    return data.map(({ description, ...row }) => ({ ...row, summary: description }));
  }
  if (section === "tasks") {
    const { data, error } = await client.from("tasks").select("title,description,due_date,priority,status,board_status,completed_at,position,blocker")
      .eq("user_id", owner).eq("project_id", id).order("position").order("id").limit(limit + 1);
    if (error) throw new Error("Read failed");
    return data.map(({ description, ...row }) => ({ ...row, summary: description }));
  }
  const { data, error } = await client.from("project_entries").select("title,body,kind,details,note_id,updated_at")
    .eq("user_id", owner).eq("project_id", id).in("kind", entryKinds[section]).is("archived_at", null)
    .order("updated_at", { ascending: false }).order("id").limit(limit + 1);
  if (error) throw new Error("Read failed");
  const ids = [...new Set(data.flatMap(({ note_id }) => note_id ? [note_id] : []))];
  const notes = ids.length && data.length <= limit
    ? await client.from("notes").select("id,title,plain_text").eq("user_id", owner).in("id", ids) : null;
  if (notes?.error) throw new Error("Read failed");
  const byId = new Map((notes?.data ?? []).map(({ id: noteId, title, plain_text }) => [noteId, { title, text: plain_text }]));
  return data.map(({ body, note_id, ...row }) => ({ ...row, summary: body, note: note_id ? byId.get(note_id) : undefined }));
}

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isProjectId(id)) return failure(404, "Project unavailable.");
  const session = await projectSession();
  if (!session) return failure(401, "Sign in as the workspace owner.");
  const { client, owner } = session;
  const query = new URL(request.url).searchParams;
  const format = query.get("format") ?? "markdown";
  const requested = [...new Set(query.getAll("section"))];
  if (!["markdown", "json", "csv"].includes(format) || !requested.length ||
      requested.some((section) => !Object.hasOwn(exportSections, section))) return failure(400, "Choose valid export sections and a format.");
  const sections = requested as ExportSection[];
  if (format === "csv" && sections.some((section) => !(structuredExports as readonly string[]).includes(section))) {
    return failure(400, "CSV supports milestones, tasks, requirements, issues and resources.");
  }
  const { data: project, error } = await client.from("projects")
    .select("title,description,working_name,status,project_type,industry,development_status,commercial_status,priority,start_date,target_date,archived_at")
    .eq("id", id).eq("user_id", owner).maybeSingle();
  if (error) return failure(503, "Could not load the project.");
  if (!project) return failure(404, "Project unavailable.");

  let bundle: Partial<Record<ExportSection, RecordLine[]>>;
  try {
    const grouped = await Promise.all(sections.map(async (section) => [section, await exportRecords(client, owner, id, section)] as const));
    if (grouped.some(([, rows]) => rows.length > limit)) return failure(413, "A selected section exceeds 200 records. Export a narrower selection.");
    bundle = Object.fromEntries(grouped);
  } catch {
    return failure(503, "Could not read the requested project records.");
  }

  let body: string;
  if (format === "json") {
    body = JSON.stringify({ project: sections.includes("overview") ? project : { title: project.title }, sections: bundle }, null, 2);
  } else if (format === "csv") {
    const rows = [["Section", "Title", "Status", "Priority", "Date", "Summary", "Details"]];
    for (const section of sections) for (const row of bundle[section] ?? []) {
      const details = row.details && typeof row.details === "object" ? row.details as Record<string, unknown> : {};
      rows.push([exportSections[section], row.title, String(row.board_status ?? row.status ?? details.status ?? ""),
        String(row.priority ?? details.priority ?? ""), String(row.target_date ?? row.due_date ?? details.recorded_on ?? ""),
        row.summary, Object.keys(details).length ? JSON.stringify(details) : ""]);
    }
    body = rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
  } else {
    const metadata = sections.includes("overview") ? Object.entries(project).filter(([key, value]) => key !== "title" && key !== "description" && value)
      .map(([key, value]) => `- **${key.replaceAll("_", " ")}**: ${markdownText(String(value))}`).join("\n") : "";
    const description = sections.includes("overview") ? markdownText(project.description) : "";
    body = [`# ${markdownText(project.title)}`, description, metadata, ...sections.flatMap((section) => [
      `## ${exportSections[section]}`, ...(bundle[section] ?? []).flatMap(({ title, summary, ...extra }) => [
        `### ${markdownText(title)}`, markdownText(summary), ...Object.entries(extra).filter(([, value]) => value !== null && value !== undefined)
          .map(([key, value]) => `- **${key.replaceAll("_", " ")}**: ${markdownText(typeof value === "object" ? JSON.stringify(value) : String(value))}`),
      ]),
    ])].filter(Boolean).join("\n\n") + "\n";
  }
  if (new TextEncoder().encode(body).length > 2_000_000) return failure(413, "Choose fewer sections for this export.");
  const mime = format === "json" ? "application/json" : format === "csv" ? "text/csv" : "text/markdown";
  return new Response(body, { headers: { ...headers, "Content-Type": mime + "; charset=utf-8",
    "Content-Disposition": `attachment; filename="helpnote-${id}.${format === "markdown" ? "md" : format}"` } });
}
