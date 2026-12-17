import { spawn, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const fetchFixture = fileURLToPath(new URL("./fetch-fixture.cjs", import.meta.url)).replaceAll("\\", "/");
const env = {
  ...process.env,
  NODE_ENV: "development",
  NODE_OPTIONS: `--require "${fetchFixture}"`,
  NEXT_TELEMETRY_DISABLED: "1",
  NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:8198",
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "fixture-only-public-key",
  TRANSCRIPTION_PROVIDER: "groq",
  GROQ_API_KEY: "fixture-only-groq",
  GROQ_TRANSCRIPTION_MODEL: "whisper-large-v3-turbo",
};

const assets = spawnSync(process.execPath, ["scripts/prepare-scanner-assets.mjs"], { env, stdio: "inherit" });
if (assets.error || assets.status !== 0) {
  throw assets.error ?? new Error("Could not prepare the local scanner assets.");
}

const child = spawn(process.execPath, [
  "node_modules/next/dist/bin/next", "dev", "--hostname", "127.0.0.1", "--port", "3199",
], { stdio: "inherit", windowsHide: true, env });

child.on("error", (error) => {
  console.error(error.message);
  process.exitCode = 1;
});
child.on("exit", (code) => { process.exitCode = code ?? 0; });
process.once("SIGINT", () => child.kill());
process.once("SIGTERM", () => child.kill());
