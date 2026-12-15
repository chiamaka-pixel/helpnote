export const projectTypes = {
  software_product: "Software product",
  freelance: "Freelance client project",
  personal: "Personal project",
  academic: "Academic project",
  learning: "Learning project",
  experiment: "Experiment",
  internal_business: "Internal business project",
} as const;

export const developmentStatuses = {
  idea: "Idea",
  research: "Research",
  planning: "Planning",
  design: "Design",
  in_development: "In development",
  testing: "Testing",
  completed: "Completed",
  deployed: "Deployed",
  maintenance: "Maintenance",
  paused: "Paused",
} as const;

export const commercialStatuses = {
  not_for_sale: "Not intended for sale",
  concept: "Concept",
  market_validation: "Market validation",
  commercial_planning: "Commercial planning",
  preparing_for_launch: "Preparing for launch",
  ready_for_sale: "Ready for sale",
  launched: "Launched",
  active_customers: "Active customers",
  discontinued: "Discontinued",
} as const;

export const projectPriorities = { Low: "Low", Normal: "Normal", High: "High" } as const;
export const projectSorts = { recent: "Recently updated", name: "Name", target: "Target date" } as const;
export const projectPageSize = 12;

export type ProjectType = keyof typeof projectTypes;
export type DevelopmentStatus = keyof typeof developmentStatuses;
export type CommercialStatus = keyof typeof commercialStatuses;
export type Priority = keyof typeof projectPriorities;
export type LegacyStatus = "Active" | "On hold" | "Completed";
export type ProjectOption = { id: string; title: string; archived_at: string | null };
export function projectOptionLabel(project: ProjectOption) {
  return project.archived_at ? `${project.title} (archived)` : project.title;
}
export type ProjectFields = {
  title: string;
  description: string;
  working_name: string | null;
  project_type: ProjectType | null;
  industry: string | null;
  development_status: DevelopmentStatus | null;
  commercial_status: CommercialStatus | null;
  priority: Priority | null;
  start_date: string | null;
  target_date: string | null;
};

export function legacyProjectStatus(status: DevelopmentStatus): LegacyStatus {
  if (status === "paused") return "On hold";
  if (status === "completed" || status === "deployed") return "Completed";
  return "Active";
}

function allowed<T extends Record<string, string>>(choices: T, value: string): (keyof T & string) | null {
  return Object.hasOwn(choices, value) ? value as keyof T & string : null;
}

function field(form: FormData, key: string) {
  const value = form.get(key);
  return typeof value === "string" ? value.trim() : "";
}

const validDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) && !value.startsWith("0000") &&
  Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;

export const isProjectId = (id: string) => /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(id);

export function readProjectFields(form: FormData): { values: ProjectFields } | { error: string } {
  if (["title", "description", "working_name", "industry", "start_date", "target_date", "project_type",
    "development_status", "commercial_status", "priority"].some((key) => form.getAll(key).some((value) => typeof value !== "string") || form.getAll(key).length > 1)) {
    return { error: "Submit a single text value for each project field." };
  }
  const title = field(form, "title");
  const description = field(form, "description");
  const working_name = field(form, "working_name");
  const industry = field(form, "industry");
  const start_date = field(form, "start_date");
  const target_date = field(form, "target_date");
  const project_type = allowed(projectTypes, field(form, "project_type"));
  const development_status = allowed(developmentStatuses, field(form, "development_status"));
  const commercial_status = allowed(commercialStatuses, field(form, "commercial_status"));
  const priority = allowed(projectPriorities, field(form, "priority"));
  if (!title || title.length > 120) return { error: "Enter a project name of up to 120 characters." };
  if (working_name.length > 120 || industry.length > 120) return { error: "Keep the working name and industry to 120 characters each." };
  if (description.length > 16_000) return { error: "Keep the description to 16,000 characters." };
  if ((field(form, "project_type") && !project_type) || (field(form, "development_status") && !development_status) ||
    (field(form, "commercial_status") && !commercial_status) || (field(form, "priority") && !priority)) {
    return { error: "Select valid project types, statuses and priority." };
  }
  if ((start_date && !validDate(start_date)) || (target_date && !validDate(target_date))) return { error: "Enter valid project dates." };
  if (start_date && target_date && target_date < start_date) return { error: "The target date must be on or after the start date." };
  return { values: { title, description, working_name: working_name || null, project_type, industry: industry || null, development_status,
    commercial_status, priority, start_date: start_date || null, target_date: target_date || null } };
}

export type ProjectParams = Record<string, string | string[] | undefined>;
export function readProjectFilters(params: ProjectParams) {
  const get = (key: string) => typeof params[key] === "string" ? params[key] : "";
  const page = Number(get("page"));
  return {
    q: get("q").trim().slice(0, 160), project_type: allowed(projectTypes, get("project_type")),
    development_status: allowed(developmentStatuses, get("development_status")),
    commercial_status: allowed(commercialStatuses, get("commercial_status")),
    priority: allowed(projectPriorities, get("priority")),
    sort: allowed(projectSorts, get("sort")) ?? "recent",
    archived: get("view") === "archived",
    page: Number.isSafeInteger(page) && page > 0 && page <= 100_000 ? page : 1,
  };
}

export function projectSearchQuery(query: string) {
  return (query.slice(0, 160).match(/[\p{L}\p{N}]+/gu) ?? []).slice(0, 12).map((term) => `${term}:*`).join(" & ");
}

export function projectListHref(filters: ReturnType<typeof readProjectFilters>, page = 1) {
  const query = new URLSearchParams();
  for (const key of ["q", "project_type", "development_status", "commercial_status", "priority", "sort"] as const) {
    const value = filters[key];
    if (value && (key !== "sort" || value !== "recent")) query.set(key, value);
  }
  if (filters.archived) query.set("view", "archived");
  if (page > 1) query.set("page", String(page));
  return query.size ? `/projects?${query}` : "/projects";
}
