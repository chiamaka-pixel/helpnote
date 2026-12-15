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
  engineering: entryType({ label: "Engineering document", body: "Engineering details", fields: [
    { name: "topic", label: "Engineering topic", required: true, options: {
      frontend: "Frontend stack", backend: "Backend stack", database: "Database", authentication: "Authentication",
      authorization: "Authorization", infrastructure: "Infrastructure", architecture: "System architecture",
      data_architecture: "Database architecture", api: "API specifications", integrations: "Integrations",
      security: "Security requirements", design: "UI/UX references", testing: "Testing strategy",
      deployment: "Deployment procedures", constraints: "Technical constraints", debt: "Technical debt",
    } }, { name: "reference_url", label: "Reference URL", type: "url", max: 1500 },
  ] }),
  decision: entryType({ label: "Technical decision", body: "Context and problem", fields: [
    { name: "status", label: "Decision status", required: true, options: {
      proposed: "Proposed", accepted: "Accepted", rejected: "Rejected", superseded: "Superseded",
    } }, { name: "recorded_on", label: "Decision date", type: "date" },
    ...longFields({ alternatives: "Alternatives", approach: "Selected approach", rationale: "Rationale", consequences: "Consequences" }),
  ] }),
  issue: entryType({ label: "Issue", body: "Issue description", fields: [
    { name: "type", label: "Issue type", required: true, options: {
      bug: "Bug", blocker: "Blocker", debt: "Technical debt", improvement: "Improvement", security: "Security concern",
    } },
    { name: "status", label: "Issue status", required: true, options: {
      open: "Open", investigating: "Investigating", in_progress: "In progress", resolved: "Resolved", closed: "Closed",
    } },
    { name: "severity", label: "Severity", options: { low: "Low", medium: "Medium", high: "High", critical: "Critical" } },
    { name: "priority", label: "Priority", options: { Low: "Low", Normal: "Normal", High: "High" } },
    { name: "release", label: "Release reference", max: 160 },
    { name: "resolved_on", label: "Resolved date", type: "date" },
    ...longFields({ steps: "Reproduction steps", expected: "Expected behavior", actual: "Actual behavior", resolution: "Resolution notes" }),
  ] }),
  journal: entryType({ label: "Journal entry", body: "Work completed", fields: [
    { name: "recorded_on", label: "Journal date", type: "date", required: true },
    ...longFields({ challenges: "Current challenges", solutions: "Solutions", lessons: "Lessons learned", decisions: "Decisions", next: "Next actions" }),
  ] }),
} satisfies Record<string, EntryType>;
export type EntryKind = keyof typeof entryTypes;
export type ProjectEntryFields = {
  project_id: string; kind: EntryKind; title: string; body: string; details: Record<string, string>;
  note_id: string | null; task_id: string | null; milestone_id: string | null; requirement_id: string | null;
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
