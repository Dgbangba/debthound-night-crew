import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { runCycle } from "./crew.mjs";
import { loadState, logEvent, saveState } from "./state.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
if (existsSync(join(root, ".env")) && typeof process.loadEnvFile === "function") {
  process.loadEnvFile(join(root, ".env"));
}

const env = process.env;
const targetDir = resolve(root, env.TARGET_DIR || "sample-target");
const once = process.argv.includes("--once");
const cycleMs = env.CYCLE_SECONDS
  ? Number(env.CYCLE_SECONDS) * 1000
  : Number(env.CYCLE_MINUTES || 20) * 60 * 1000;
const runMs = Number(env.RUN_HOURS || 7) * 60 * 60 * 1000;

const state = loadState(root);
const ctx = { root, targetDir, env, state, finding: null, fix: null };

saveState(root, state);
logEvent(root, {
  event: state.restarts > 0 ? "restart_resume" : "shift_start",
  restarts: state.restarts,
  cyclesAlreadyDone: state.cycles,
  completedAlready: Object.keys(state.completed).length,
  target: targetDir,
  cycleMinutes: cycleMs / 60000,
  plannedHours: once ? 0 : runMs / 3600000,
});

const deadline = Date.now() + runMs;
do {
  await runCycle(ctx);
  if (once || Date.now() + cycleMs > deadline) break;
  logEvent(root, { event: "sleeping", cycle: state.cycles, nextCycleInMinutes: cycleMs / 60000 });
  await new Promise((resolveSleep) => setTimeout(resolveSleep, cycleMs));
} while (Date.now() < deadline);

logEvent(root, {
  event: "shift_end",
  cycles: state.cycles,
  fixed: Object.keys(state.completed).length,
  rolledBack: Object.keys(state.rolledBack).length,
  needsHuman: Object.keys(state.needsHuman).length,
});
