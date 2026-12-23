import { appendFileSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

export function runsDir(root) {
  return join(root, "runs");
}

export function loadState(root) {
  const path = join(runsDir(root), "state.json");
  if (!existsSync(path)) {
    return {
      startedAt: new Date().toISOString(),
      restarts: 0,
      cycles: 0,
      completed: {},
      rolledBack: {},
      needsHuman: {},
      history: [],
    };
  }
  const state = JSON.parse(readFileSync(path, "utf8"));
  state.restarts += 1;
  return state;
}

/** Atomic checkpoint: temp file + rename, so kill -9 cannot corrupt state. */
export function saveState(root, state) {
  const dir = runsDir(root);
  mkdirSync(dir, { recursive: true });
  const path = join(dir, "state.json");
  const tmp = `${path}.tmp-${process.pid}`;
  writeFileSync(tmp, `${JSON.stringify(state, null, 2)}\n`);
  renameSync(tmp, path);
}

export function logEvent(root, event) {
  const dir = runsDir(root);
  mkdirSync(dir, { recursive: true });
  const day = new Date().toISOString().slice(0, 10);
  const path = join(dir, `${day}-night-shift.jsonl`);
  const line = JSON.stringify({ ts: new Date().toISOString(), pid: process.pid, ...event });
  appendFileSync(path, `${line}\n`);
  console.log(line);
  return path;
}

export function ensureDir(path) {
  mkdirSync(dirname(path), { recursive: true });
}
