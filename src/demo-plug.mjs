import { spawn } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Pull-the-plug demo: start the crew on a fast cycle, SIGKILL it mid-shift,
 * restart it, and show it resumes without redoing completed work.
 */
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const env = { ...process.env, CYCLE_SECONDS: "4", RUN_HOURS: "0.01" };

function start(label) {
  console.log(`\n=== ${label} ===`);
  return spawn("node", ["src/run.mjs"], { cwd: root, env, stdio: "inherit" });
}

const first = start("starting crew");
await new Promise((r) => setTimeout(r, 9000));
console.log("\n=== PULLING THE PLUG (SIGKILL) ===");
first.kill("SIGKILL");
await new Promise((r) => first.on("exit", r));

const second = start("restarting crew — watch restart_resume + no repeated fixes");
await new Promise((r) => setTimeout(r, 9000));
second.kill("SIGTERM");
await new Promise((r) => second.on("exit", r));
console.log("\nDemo done. See runs/state.json, runs/*.jsonl, runs/morning-report.md");
