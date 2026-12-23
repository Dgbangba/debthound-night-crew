import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

function section(title, rows, empty) {
  const body = rows.length ? rows.map((row) => `- ${row}`).join("\n") : `_${empty}_`;
  return `## ${title}\n\n${body}\n`;
}

/** The morning handover. Honest first: rollbacks and unknowns included. */
export function writeMorningReport(root, state, extras = {}) {
  const fixed = Object.values(state.completed).map(
    (f) => `\`${f.file}:${f.line}\` ${f.message} (via ${f.via}, cycle ${f.cycle})`,
  );
  const rolled = Object.values(state.rolledBack).map(
    (f) => `\`${f.file}:${f.line}\` ${f.message} — rolled back: ${f.reason}`,
  );
  const human = Object.values(state.needsHuman).map(
    (f) => `\`${f.file}:${f.line}\` ${f.message}${f.text ? ` — \`${f.text}\`` : ""}`,
  );
  const gate = extras.gate?.configured
    ? `SonarQube quality gate: **${extras.gate.status}** at commit \`${extras.commit || "unknown"}\``
    : "SonarQube quality gate: not configured this run (no token) — gate status unknown, not assumed.";

  const report = [
    "# Morning report — DebtHound Night Crew",
    "",
    `Shift started ${state.startedAt}. Cycles completed: ${state.cycles}. Restarts survived: ${state.restarts}.`,
    gate,
    "",
    section("Fixed and verified", fixed, "Nothing fixed yet."),
    section("Rolled back (verification failed)", rolled, "No rollbacks. Suspiciously clean night."),
    section("Needs a human", human, "Nothing waiting on you."),
    "The crew never pushes or merges. Review the working tree, then merge what you trust.",
    "",
  ].join("\n");

  const dir = join(root, "runs");
  mkdirSync(dir, { recursive: true });
  const path = join(dir, "morning-report.md");
  writeFileSync(path, report);
  return path;
}
