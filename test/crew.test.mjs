import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { applySafeFix } from "../src/fix.mjs";
import { pendingFindings, scanTarget } from "../src/scan.mjs";
import { loadState, saveState } from "../src/state.mjs";

test("scan finds safe and judgement debt, safe first", () => {
  const dir = mkdtempSync(join(tmpdir(), "debthound-"));
  writeFileSync(join(dir, "a.mjs"), "var x = 1;\n// TODO fix later\nif (x == 1) {}\n");
  const findings = scanTarget(dir);
  assert.deepEqual(findings.map((f) => f.rule), ["no-var", "eqeqeq", "todo"]);
  assert.equal(findings[0].safe, true);
  assert.equal(findings[2].safe, false);
});

test("pendingFindings drops completed work after a restart", () => {
  const dir = mkdtempSync(join(tmpdir(), "debthound-"));
  writeFileSync(join(dir, "a.mjs"), "var x = 1;\nvar y = 2;\n");
  const findings = scanTarget(dir);
  const state = { completed: { [findings[0].id]: findings[0] }, rolledBack: {} };
  assert.equal(pendingFindings(findings, state).length, 1);
});

test("safe fixes are line-scoped and reversible", () => {
  assert.equal(applySafeFix("var x = 1;\n", { rule: "no-var", line: 1 }).content, "let x = 1;\n");
  assert.equal(applySafeFix("if (x == 1) {}\n", { rule: "eqeqeq", line: 1 }).content, "if (x === 1) {}\n");
  assert.equal(applySafeFix("if (x == null) {}\n", { rule: "eqeqeq", line: 1 }), null);
  assert.equal(applySafeFix('console.log("hi");\n', { rule: "no-console", line: 1 }).content, "\n");
});

test("state checkpoints survive reload and count restarts", () => {
  const root = mkdtempSync(join(tmpdir(), "debthound-root-"));
  const first = loadState(root);
  first.cycles = 3;
  saveState(root, first);
  const resumed = loadState(root);
  assert.equal(resumed.cycles, 3);
  assert.equal(resumed.restarts, 1);
});
