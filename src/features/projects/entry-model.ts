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
  commercial: entryType({ label: "Commercial plan", body: "Business model", fields: [
    ...longFields({ positioning: "Product positioning", market: "Target market", segments: "Potential customer segments",
      pricing: "Pricing proposal", licensing: "Licensing options", branding: "Branding research", trademark: "Trademark research",
      launch: "Launch strategy", sales: "Sales strategy", maintenance: "Maintenance strategy", support: "Customer support requirements" }),
    { name: "development_cost", label: "Estimated development cost", max: 13 },
    { name: "operating_cost", label: "Estimated operating cost", max: 13 },
    { name: "currency", label: "Currency (three-letter code)", max: 3 },
  ] }),
  repository: entryType({ label: "Repository", body: "Repository description", fields: [
    { name: "url", label: "GitHub repository URL", type: "url", required: true, max: 1500 },
    { name: "default_branch", label: "Default branch", max: 160 },
    { name: "visibility", label: "Visibility", options: { private: "Private", public: "Public", internal: "Internal", unknown: "Unknown" } },
    { name: "verification", label: "Verification", options: { unverified: "Unverified", verified: "Manually verified" } },
    { name: "verified_on", label: "Last verified", type: "date" },
  ] }),
  deployment: entryType({ label: "Deployment", body: "Deployment notes", fields: [
    { name: "url", label: "Deployment URL", type: "url", required: true, max: 1500 },
    { name: "environment", label: "Environment", options: { production: "Production", preview: "Preview", staging: "Staging", development: "Development", other: "Other" } },
    { name: "provider", label: "Hosting provider", max: 120 },
    { name: "status", label: "Reported status", options: { unknown: "Unknown", planned: "Planned", deployed: "Deployed", inactive: "Inactive", failed: "Failed" } },
    { name: "release", label: "Version or release", max: 160 },
    { name: "recorded_on", label: "Deployment date", type: "date" },
  ] }),
  resource: entryType({ label: "Resource", body: "Resource notes", fields: [
    { name: "type", label: "Resource type", required: true, options: {
      note: "Note", task: "Task", recording: "Recording", transcript: "Transcript", ocr: "OCR-extracted note",
      research: "Research document", technical: "Technical document", design: "Design reference", external: "External URL",
    } },
    { name: "url", label: "External URL", type: "url", max: 1500 },
  ] }),
} satisfies Record<string, EntryType>;
export type EntryKind = keyof typeof entryTypes;
export type ProjectEntryFields = {
  project_id: string; kind: EntryKind; title: string; body: string; details: Record<string, string>;
  note_id: string | null; task_id: string | null; milestone_id: string | null; requirement_id: string | null;
  recording_id: string | null; transcript_id: string | null;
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

export function githubRepository(value: string) {
  const url = safeProjectUrl(value);
  if (!url || url.origin !== "https://github.com" || url.search || url.hash) return null;
  const match = /^\/([a-z0-9-]+)\/([a-z0-9._-]+)\/?$/i.exec(url.pathname);
  if (!match) return null;
  const name = match[2].replace(/\.git$/i, "");
  if (!name || name === "." || name === "..") return null;
  return { url: `https://github.com/${match[1]}/${name}`, owner: match[1] };
}

export function validEstimate(amount: string) {
  return /^\d{1,10}(?:\.\d{1,2})?$/.test(amount);
}
