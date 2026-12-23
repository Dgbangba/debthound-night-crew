import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const SKIP_DIRS = new Set(["node_modules", ".git", "runs", "coverage", "dist"]);
const SOURCE_EXT = /\.(mjs|cjs|js|ts)$/;

/**
 * Debt rules. `safe: true` findings may be auto-fixed (then test-verified);
 * the rest need human judgement and are only reported.
 */
export const RULES = [
  { id: "no-var", safe: true, pattern: /^\s*var\s+/, message: "Use let/const instead of var" },
  { id: "eqeqeq", safe: true, pattern: /[^=!<>]==(?!=)/, message: "Use === instead of ==" },
  { id: "no-console", safe: true, pattern: /console\.log\(/, message: "Remove stray console.log" },
  { id: "todo", safe: false, pattern: /\b(TODO|FIXME|XXX)\b/, message: "Unresolved TODO/FIXME marker" },
  { id: "no-eval", safe: false, pattern: /\beval\s*\(/, message: "eval() needs human review" },
];

export function findingId(file, ruleId, lineText) {
  return createHash("sha256").update(`${file}|${ruleId}|${lineText.trim()}`).digest("hex").slice(0, 16);
}

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (SKIP_DIRS.has(name)) continue;
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path, out);
    else if (SOURCE_EXT.test(name)) out.push(path);
  }
  return out;
}

export function scanTarget(targetDir) {
  const findings = [];
  for (const path of walk(targetDir)) {
    const file = relative(targetDir, path);
    const lines = readFileSync(path, "utf8").split("\n");
    lines.forEach((text, index) => {
      for (const rule of RULES) {
        if (rule.pattern.test(text)) {
          findings.push({
            id: findingId(file, rule.id, text),
            file,
            line: index + 1,
            rule: rule.id,
            safe: rule.safe,
            message: rule.message,
            text: text.trim().slice(0, 160),
            source: "scout",
          });
        }
      }
    });
    if (lines.length > 300) {
      findings.push({
        id: findingId(file, "large-file", String(lines.length)),
        file,
        line: 1,
        rule: "large-file",
        safe: false,
        message: `File is ${lines.length} lines; consider splitting`,
        text: "",
        source: "scout",
      });
    }
  }
  return findings.sort((a, b) => Number(b.safe) - Number(a.safe) || a.file.localeCompare(b.file) || a.line - b.line);
}

/** Drop findings already finished in a previous (possibly crashed) run. */
export function pendingFindings(findings, state) {
  return findings.filter((f) => !state.completed[f.id] && !state.rolledBack[f.id]);
}
