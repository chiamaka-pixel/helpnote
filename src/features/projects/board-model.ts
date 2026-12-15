export const boardStatuses = {
  backlog: "Backlog", todo: "To do", in_progress: "In progress", blocked: "Blocked", in_review: "In review", done: "Done",
} as const;
export type BoardStatus = keyof typeof boardStatuses;
export type TaskBoardFields = {
  milestone_id: string | null; parent_task_id: string | null; depends_on_task_id: string | null;
  board_status: BoardStatus | null; position: number; blocker: string; completed_at: string | null;
};
export function taskColumn(status: BoardStatus | null, legacy: "open" | "completed"): BoardStatus {
  return status ?? (legacy === "completed" ? "done" : "backlog");
}
