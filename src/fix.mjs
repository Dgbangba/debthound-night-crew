import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

/**
 * Deterministic safe transforms. Each touches only the flagged line and is
 * fully reversible from the snapshot taken before the fix.
 */
export function applySafeFix(content, finding) {
  const lines = content.split("\n");
  const index = finding.line - 1;
  const original = lines[index];
  if (original === undefined) return null;

  let fixed = null;
  if (finding.rule === "no-var") {
    fixed = original.replace(/^(\s*)var\s+/, "$1let ");
  } else if (finding.rule === "eqeqeq" && !/==\s*null|!=\s*null/.test(original)) {
    fixed = original.replace(/([^=!<>])==(?!=)/, "$1===");
  } else if (finding.rule === "no-console" && /^\s*console\.log\(.*\);?\s*$/.test(original)) {
    fixed = "";
  }
  if (fixed === null || fixed === original) return null;

  lines[index] = fixed;
  return { content: lines.join("\n"), before: original.trim(), after: fixed.trim() };
}

/**
 * Delegate the fix to Tirion (Sonar's coding agent) headlessly. Tirion checks
 * its own change against SonarQube via Vortex when connected. Returns a
 * result object; never throws.
 */
export function tirionFix(targetDir, finding, env = process.env) {
  const prompt = [
    `Fix this tech-debt finding in ${finding.file} line ${finding.line}: ${finding.message}.`,
    `Flagged code: ${finding.text}`,
    "Make the smallest safe change, keep behaviour identical, do not commit.",
    "SonarQube checks must pass on the change.",
  ].join(" ");
  const run = spawnSync(
    "tirion",
    ["--prompt", prompt, "--prompt-permission-mode", "fail-on-ask"],
    { cwd: targetDir, env, encoding: "utf8", timeout: 10 * 60 * 1000 },
  );
  return {
    ok: run.status === 0,
    status: run.status,
    output: `${run.stdout || ""}${run.stderr || ""}`.slice(-2000),
    error: run.error ? String(run.error.message || run.error) : "",
  };
}

/**
 * Fix one finding in place. Returns { changed, via, snapshot, detail }.
 * The caller verifies and rolls back from `snapshot` on failure.
 */
export function fixFinding(targetDir, finding, env = process.env) {
  const path = join(targetDir, finding.file);
  const snapshot = readFileSync(path, "utf8");

  if (env.TIRION_ENABLED === "1") {
    const result = tirionFix(targetDir, finding, env);
    const after = readFileSync(path, "utf8");
    return {
      changed: after !== snapshot,
      via: "tirion",
      snapshot,
      detail: result.ok ? "tirion --prompt completed" : `tirion failed: ${result.error || result.output}`,
    };
  }

  const applied = applySafeFix(snapshot, finding);
  if (!applied) {
    return { changed: false, via: "safe-transform", snapshot, detail: "no safe transform for this line" };
  }
  writeFileSync(path, applied.content);
  return {
    changed: true,
    via: "safe-transform",
    snapshot,
    detail: `${applied.before}  ->  ${applied.after || "(line removed)"}`,
  };
}

export function rollback(targetDir, finding, snapshot) {
  writeFileSync(join(targetDir, finding.file), snapshot);
}
