export const projectTemplates = {
  software: "Software product", freelance: "Freelance website", full_stack: "Full-stack application",
  academic: "Academic project", personal: "Personal project", research: "Research project",
};
export const exportSections = {
  overview: "Project overview", milestones: "Milestones", tasks: "Tasks", research: "Research",
  requirements: "Requirements", engineering: "Engineering and decisions", issues: "Issues",
  journal: "Journal", commercial: "Commercial planning", resources: "Resources",
} as const;
export type ExportSection = keyof typeof exportSections;
export const structuredExports = ["milestones", "tasks", "requirements", "issues", "resources"] as const;

export function csvCell(value: string) {
  const safe = /^[\t\r\n]|^\s*[=+\-@＝＋－＠]/u.test(value) ? "'" + value : value;
  return '"' + safe.replaceAll('"', '""') + '"';
}

export function markdownText(value: string) {
  return value.replace(/[\\<>&*_#`~\[\]()!|>+\-=.]/g, "\\$&");
}
