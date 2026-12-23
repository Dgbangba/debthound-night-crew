import { spawnSync } from "node:child_process";

/** Run the target repo's own tests. A fix only counts if this passes. */
export function verifyTarget(targetDir, env = process.env) {
  const command = env.VERIFY_COMMAND || "npm test";
  const [bin, ...args] = command.split(/\s+/);
  const run = spawnSync(bin, args, {
    cwd: targetDir,
    env,
    encoding: "utf8",
    timeout: 5 * 60 * 1000,
  });
  return {
    ok: run.status === 0,
    command,
    output: `${run.stdout || ""}${run.stderr || ""}`.slice(-2000),
  };
}

export function gitHead(targetDir) {
  const run = spawnSync("git", ["rev-parse", "--short", "HEAD"], {
    cwd: targetDir,
    encoding: "utf8",
    timeout: 10000,
  });
  return run.status === 0 ? run.stdout.trim() : "no-git";
}
