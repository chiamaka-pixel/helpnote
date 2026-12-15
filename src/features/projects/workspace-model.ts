export const milestoneStatuses = {
  not_started: "Not started", in_progress: "In progress", blocked: "Blocked", completed: "Completed", cancelled: "Cancelled",
} as const;
export type MilestoneStatus = keyof typeof milestoneStatuses;
export type MilestoneFields = {
  project_id: string; title: string; description: string; status: MilestoneStatus;
  priority: "Low" | "Normal" | "High"; phase: string | null; start_date: string | null;
  target_date: string | null; completed_on: string | null; position: number; criteria: string; archived_at: string | null;
};
export const workspacePageSize = 12;

export function progressLabel(completed: number, total: number) {
  return total ? `${completed} of ${total} milestones complete (${Math.round(100 * completed / total)}%)` : "Not measured";
}

export function workspacePage(value: unknown) {
  const number = typeof value === "string" && /^\d+$/.test(value) ? Number(value) : 1;
  return Number.isSafeInteger(number) && number >= 1 && number <= 100_000 ? number : 1;
}

export function option<T extends Record<string, string>>(options: T, value: string): (keyof T & string) | null {
  return Object.hasOwn(options, value) ? value as keyof T & string : null;
}

export function text(form: FormData, name: string, max: number, required = false) {
  const [value, ...duplicates] = form.getAll(name);
  if (duplicates.length || (value !== undefined && typeof value !== "string")) throw new Error("Use a single text value for each field.");
  const cleaned = value?.trim() ?? "";
  if ((required && !cleaned) || cleaned.length > max) throw new Error("Check required fields and character limits.");
  return cleaned;
}

export function date(form: FormData, name: string) {
  const value = text(form, name, 10);
  if (!value) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith("0000") ||
    !Number.isFinite(Date.parse(value)) || new Date(value).toISOString().slice(0, 10) !== value) {
    throw new Error("Enter a valid date.");
  }
  return value;
}

export function position(form: FormData) {
  const value = text(form, "position", 7);
  if (value && (!/^\d+$/.test(value) || Number(value) > 1_000_000)) throw new Error("Use a whole-number position between 0 and 1,000,000.");
  return Number(value);
}
