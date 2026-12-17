import { spawnSync } from "node:child_process";
import { closeSync, mkdirSync, mkdtempSync, openSync, readdirSync } from "node:fs";
import { resolve } from "node:path";

const tests = "supabase/tests";
const fixture = tests + "/projects-fixture";
const migrations = readdirSync("supabase/migrations").filter((file) => file.endsWith(".sql")).sort();
const v1 = migrations.filter((file) => file < "20261213000500");
const v2 = migrations.filter((file) => file.startsWith("20261213000500_"));
if (v1.length !== 4 || v2.length !== 1 && !process.argv.includes("--baseline-only")) {
  throw new Error("Expected four v1 migrations and one Projects foundation migration.");
}
const port = process.argv.find((argument) => argument.startsWith("--port="))?.slice(7) ?? "55442";
if (!/^[1-9]\d{3,4}$/.test(port) || Number(port) > 65535) {
  throw new Error("Choose a fixture port between 1000 and 65535 with --port=<number>.");
}
const host = "127.0.0.1";
const db = "helpnote_projects_fixture";
const env = { ...process.env };
for (const key of Object.keys(env)) {
  if (key.toUpperCase().startsWith("PG")) delete env[key];
}
const connection = ["-h", host, "-p", port, "-U", "postgres"];
const scratch = resolve("out");
mkdirSync(scratch, { recursive: true });
const cluster = mkdtempSync(resolve(scratch, "projects-pg-"));
function run(command, args, quiet = false) {
  // A detached Windows PostgreSQL server can keep inherited pipes open.
  const isControl = command === "pg_ctl";
  const log = isControl ? openSync(resolve(cluster, "control.log"), "a") : null;
  const result = spawnSync(command, args, { env, windowsHide: true, encoding: "utf8", timeout: 45000,
    stdio: log !== null ? ["ignore", log, log] : quiet ? "pipe" : "inherit" });
  if (log !== null) closeSync(log);
  if (result.error || result.status !== 0) {
    if (quiet && result.stderr) process.stderr.write(result.stderr);
    throw result.error ?? new Error(command + " failed with exit code " + result.status);
  }
}
function sql(file) {
  run("psql", [...connection, "-X", "-q", "-v", "ON_ERROR_STOP=1", "-d", db, "-f", file], true);
}
let started = false;
try {
  run("initdb", ["-D", cluster, "-U", "postgres", "--auth=trust", "--encoding=UTF8", "--no-locale", "--no-sync"], true);
  run("pg_ctl", ["-D", cluster, "-l", resolve(cluster, "fixture.log"), "-o", "-h " + host + " -p " + port, "-w", "start"], true);
  started = true;
  run("createdb", [...connection, db], true);
  sql(fixture + "/platform.sql");
  v1.forEach((file) => sql("supabase/migrations/" + file));
  sql(fixture + "/seed.sql");
  for (const test of ["workspace_security.sql", "transcription_security.sql"]) sql(tests + "/" + test);
  console.log("Populated v1 fixture and both legacy SQL security suites passed.");
  if (!process.argv.includes("--baseline-only")) {
    sql("supabase/migrations/" + v2[0]);
    sql(tests + "/projects_foundation.sql");
    for (const test of ["workspace_security.sql", "transcription_security.sql"]) sql(tests + "/" + test);
    console.log("v1 to 2.0A preservation, project constraints and RLS, and both legacy SQL suites passed.");
    sql(fixture + "/snapshot-2a.sql");
    if (migrations.some((file) => file.startsWith("20261213000600_"))) {
      sql("supabase/migrations/20261213000600_project_milestones.sql");
      sql(tests + "/project_milestones.sql");
      console.log("2.0B.1 milestone workflow, progress and owner isolation passed.");
    }
    if (migrations.some((file) => file.startsWith("20261213000700_"))) {
      sql("supabase/migrations/20261213000700_project_task_board.sql");
      sql(tests + "/project_board.sql");
      sql(tests + "/workspace_security.sql");
      console.log("2.0B.2 board status compatibility, relationships, cycles and ordering passed.");
    }
    if (migrations.some((file) => file.startsWith("20261213000800_"))) {
      sql("supabase/migrations/20261213000800_project_documentation.sql");
      sql(tests + "/project_entries.sql");
      console.log("2.0B.3 documentation, note reuse and scoped requirement links passed.");
    }
    if (migrations.some((file) => file.startsWith("20261213000900_"))) {
      sql("supabase/migrations/20261213000900_project_engineering.sql");
      sql(tests + "/project_engineering.sql");
      console.log("2.0B.4 engineering decisions, issue status, journal and restricted activity passed.");
    }
    if (migrations.some((file) => file.startsWith("20261213001000_"))) {
      sql("supabase/migrations/20261213001000_project_commercial_resources.sql");
      sql(tests + "/project_resources.sql");
      console.log("2.0B.5 repositories, monetary estimates and typed resource isolation passed.");
    }
    if (migrations.some((file) => file.startsWith("20261213001100_"))) {
      sql("supabase/migrations/20261213001100_project_workspace_integration.sql");
      sql(tests + "/project_integration.sql");
      sql(tests + "/workspace_security.sql");
      sql(tests + "/transcription_security.sql");
      console.log("2.0B.6 template and import idempotency, owner summary and final legacy regressions passed.");
    }
    const workspaceSuites = [
      ["20261213001200_capture_inbox.sql", "capture_inbox.sql"],
      ["20261213001300_calendar.sql", "calendar.sql"],
      ["20261213001400_professional_directory.sql", "professional_directory.sql"],
      ["20261213001500_work_shifts.sql", "work_shifts.sql"],
      ["20261213001600_personal_habits_goals.sql", "personal_habits_goals.sql"],
      ["20261213001700_personal_notes.sql", "personal_notes.sql"],
      ["20261213001800_finance_ledger.sql", "finance_ledger.sql"],
      ["20261213001900_recurrence.sql", "recurrence.sql"],
      ["20261213002000_recurrence_management.sql", "recurrence_management.sql"],
      ["20261213002100_advanced_reminders.sql", "advanced_reminders.sql"],
      ["20261213002200_recurrence_lifecycle.sql", "recurrence_lifecycle.sql"],
      ["20261213002300_career_jobs.sql", "career_jobs.sql"],
      ["20261213002400_career_profile_documents.sql", "career_profile_documents.sql"],
      ["20261213002500_career_events.sql", "career_events.sql"],
      ["20261213002600_education_toolkit.sql", "education_toolkit.sql"],
      ["20261213002700_freelance.sql", "freelance.sql"],
      ["20261213002800_advanced_finance_invoices.sql", "advanced_finance_invoices.sql"],
      ["20261213002900_workspace_integration.sql", "workspace_integration.sql"],
    ];
    for (const [migration, suite] of workspaceSuites) {
      if (!migrations.includes(migration)) continue;
      sql("supabase/migrations/" + migration);
      sql(tests + "/" + suite);
      console.log(suite + " passed.");
    }
  }
  if (process.argv.includes("--hold")) {
    console.log("Synthetic PostgreSQL fixture ready on loopback port " + port + ".");
    const keepAlive = setInterval(() => {}, 60_000);
    await new Promise((done) => process.once("SIGINT", done));
    clearInterval(keepAlive);
  }
} finally {
  if (started) run("pg_ctl", ["-D", cluster, "-m", "fast", "-w", "stop"], true);
}
