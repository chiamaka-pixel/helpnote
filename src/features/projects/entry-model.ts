import type { FormField } from "./workspace-form";

export const evidenceStates = {
  verified: "Verified finding", observation: "Owner observation", assumption: "Assumption",
  hypothesis: "Hypothesis", unverified: "Requires verification",
} as const;
export const requirementStatuses = {
  proposed: "Proposed", approved: "Approved", in_progress: "In progress", complete: "Complete", deferred: "Deferred",
} as const;
const requirementTypes = {
  functional: "Functional requirement", non_functional: "Non-functional requirement", role: "User role", story: "User story",
  mvp: "MVP feature", future: "Future feature", out_of_scope: "Out of scope",
};
export const longFields = (labels: Record<string, string>): FormField[] =>
  Object.entries(labels).map(([name, label]) => ({ name, label, type: "textarea", max: 8000 }));

type EntryType = { label: string; body: string; fields: FormField[] };
const entryType = (config: EntryType) => config;
export const entryTypes = {
  overview: entryType({ label: "Project brief", body: "Vision", fields: longFields({
    problem: "Problem statement", solution: "Proposed solution", audience: "Target audience", objectives: "Objectives",
    scope: "Scope", priorities: "Current priorities", constraints: "Constraints", success: "Success criteria",
  }) }),
  research: entryType({ label: "Research entry", body: "Finding or notes", fields: [
    { name: "type", label: "Research type", required: true, options: {
      market: "Market research", competitor: "Competitor or existing solution", pain: "Customer pain point",
      opportunity: "Market opportunity", interview: "Customer interview", hypothesis: "Hypothesis", feasibility: "Feasibility assessment",
    } },
    { name: "evidence", label: "Evidence status", required: true, options: evidenceStates },
    { name: "recorded_on", label: "Research date", type: "date" },
    { name: "source", label: "Source name", max: 240 },
    { name: "source_url", label: "Source URL", type: "url", max: 1500 },
    { name: "category", label: "Category", max: 120 },
  ] }),
  requirement: entryType({ label: "Requirement", body: "Requirement details", fields: [
    { name: "type", label: "Requirement type", required: true, options: requirementTypes },
    { name: "status", label: "Requirement status", required: true, options: requirementStatuses },
    { name: "priority", label: "Priority", required: true, options: { Low: "Low", Normal: "Normal", High: "High" } },
    ...longFields({ criteria: "Acceptance criteria", dependencies: "Dependencies" }),
  ] }),
} satisfies Record<string, EntryType>;
export type EntryKind = keyof typeof entryTypes;
export type ProjectEntryFields = {
  project_id: string; kind: EntryKind; title: string; body: string; details: Record<string, string>;
  note_id: string | null; task_id: string | null; milestone_id: string | null;
  archived_at: string | null; search_document: string;
};

export function safeProjectUrl(value: string) {
  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol) && !url.username && !url.password ? url : null;
  } catch {
    return null;
  }
}
