import {
  agent,
  agentStep,
  createOmega,
  defineWorkflow,
  inputStep,
  outputStep,
  tool,
  toolStep,
} from "@future-agi/omega-core";
import { fixFinding, rollback } from "./fix.mjs";
import { writeMorningReport } from "./report.mjs";
import { pendingFindings, scanTarget } from "./scan.mjs";
import { fetchQualityGate, fetchSonarIssues, sonarConfig } from "./sonar.mjs";
import { logEvent, saveState } from "./state.mjs";
import { gitHead, verifyTarget } from "./verify.mjs";

/**
 * One crew cycle as an Omega workflow:
 * Scout (tool) -> Fixer (tool) -> Verifier (tool) -> Reporter (agent).
 * Tools do the deterministic work and checkpoint state after every phase;
 * agents carry the roles, instructions and handoffs. With OMEGA_MODEL=echo
 * the crew runs keyless at $0; set a vendor:model id for a live model.
 */
export function buildCrew(ctx) {
  const model = ctx.env.OMEGA_MODEL || "echo";

  const scout = agent({
    name: "Scout",
    model,
    instructions:
      "You find tech debt. Report findings ranked safe-fix-first. Never invent findings; only report what the scan and SonarQube actually returned.",
    tools: [],
  });
  const fixer = agent({
    name: "Fixer",
    model,
    instructions:
      "You fix exactly one safe finding per cycle, smallest change first, via Tirion when enabled. Judgement findings are never auto-edited.",
    tools: [],
  });
  const verifier = agent({
    name: "Verifier",
    model,
    instructions:
      "You trust nothing. A fix counts only when the target test suite passes; otherwise it is rolled back and reported.",
    tools: [],
  });
  const reporter = agent({
    name: "Reporter",
    model,
    instructions:
      "You write the morning handover: fixed, rolled back, needs a human, SonarQube gate status. Honest about failures and unknowns.",
    tools: [],
  });

  const scoutTool = tool({
    name: "scout_scan",
    description: "Scan target repo + SonarQube issues, rank pending findings",
    inputSchema: {},
    execute: async () => {
      const local = scanTarget(ctx.targetDir);
      let sonar = { configured: false, issues: [] };
      try {
        sonar = await fetchSonarIssues(sonarConfig(ctx.env));
      } catch (error) {
        logEvent(ctx.root, { event: "sonar_error", cycle: ctx.state.cycles, error: String(error.message || error) });
      }
      const pending = pendingFindings([...local, ...sonar.issues], ctx.state);
      for (const finding of pending.filter((f) => !f.safe)) {
        ctx.state.needsHuman[finding.id] = finding;
      }
      ctx.finding = pending.find((f) => f.safe) || null;
      ctx.pendingCount = pending.length;
      saveState(ctx.root, ctx.state);
      logEvent(ctx.root, {
        event: "scout",
        cycle: ctx.state.cycles,
        pending: pending.length,
        sonarConfigured: sonar.configured,
        chosen: ctx.finding ? `${ctx.finding.file}:${ctx.finding.line} ${ctx.finding.rule}` : null,
      });
      return { pending: pending.length, chosen: ctx.finding?.id || null };
    },
  });

  const fixTool = tool({
    name: "fixer_fix",
    description: "Fix the chosen safe finding (Tirion when enabled, else safe transform)",
    inputSchema: {},
    mutating: true,
    execute: async () => {
      if (!ctx.finding) {
        logEvent(ctx.root, { event: "fix_skipped", cycle: ctx.state.cycles, reason: "no safe finding pending" });
        return { changed: false };
      }
      ctx.fix = fixFinding(ctx.targetDir, ctx.finding, ctx.env);
      logEvent(ctx.root, {
        event: "fix",
        cycle: ctx.state.cycles,
        finding: ctx.finding.id,
        via: ctx.fix.via,
        changed: ctx.fix.changed,
        detail: ctx.fix.detail,
      });
      return { changed: ctx.fix.changed, via: ctx.fix.via };
    },
  });

  const verifyTool = tool({
    name: "verifier_verify",
    description: "Run target tests; keep the fix only if they pass, else roll back",
    inputSchema: {},
    mutating: true,
    execute: async () => {
      if (!ctx.finding || !ctx.fix?.changed) {
        if (ctx.finding && ctx.fix && !ctx.fix.changed) {
          ctx.state.needsHuman[ctx.finding.id] = ctx.finding;
          ctx.state.rolledBack[ctx.finding.id] = {
            ...ctx.finding,
            cycle: ctx.state.cycles,
            reason: ctx.fix.detail,
          };
        }
        saveState(ctx.root, ctx.state);
        return { verified: false, reason: "nothing to verify" };
      }
      const result = verifyTarget(ctx.targetDir, ctx.env);
      if (result.ok) {
        ctx.state.completed[ctx.finding.id] = {
          ...ctx.finding,
          via: ctx.fix.via,
          cycle: ctx.state.cycles,
          verifiedBy: result.command,
        };
        delete ctx.state.needsHuman[ctx.finding.id];
      } else {
        rollback(ctx.targetDir, ctx.finding, ctx.fix.snapshot);
        ctx.state.rolledBack[ctx.finding.id] = {
          ...ctx.finding,
          cycle: ctx.state.cycles,
          reason: `tests failed (${result.command})`,
        };
      }
      saveState(ctx.root, ctx.state);
      logEvent(ctx.root, {
        event: result.ok ? "verified" : "rolled_back",
        cycle: ctx.state.cycles,
        finding: ctx.finding.id,
        command: result.command,
      });
      return { verified: result.ok };
    },
  });

  const reportTool = tool({
    name: "reporter_report",
    description: "Write the morning report with SonarQube gate status and commit",
    inputSchema: {},
    mutating: true,
    execute: async () => {
      let gate = { configured: false, status: "not-configured" };
      try {
        gate = await fetchQualityGate(sonarConfig(ctx.env));
      } catch (error) {
        gate = { configured: true, status: `error: ${error.message || error}` };
      }
      const path = writeMorningReport(ctx.root, ctx.state, { gate, commit: gitHead(ctx.targetDir) });
      logEvent(ctx.root, { event: "report", cycle: ctx.state.cycles, gate: gate.status, path });
      return { report: path, gate: gate.status };
    },
  });

  const workflow = defineWorkflow({
    name: "debthound-night-crew",
    description: "Scout -> Fixer -> Verifier -> Reporter tech-debt cycle",
    protocol: "handoff-review",
    steps: [
      inputStep("input"),
      toolStep("scout", scoutTool, { arguments: {} }),
      toolStep("fixer", fixTool, { arguments: {} }),
      toolStep("verifier", verifyTool, { arguments: {} }),
      toolStep("reporter", reportTool, { arguments: {} }),
      agentStep("handover", reporter, {
        input: "Write a one-paragraph morning handover for this cycle. Fixed, rolled back, needs human, gate status. Be honest.",
      }),
      outputStep("output"),
    ],
  });

  const app = createOmega({ agents: [scout, fixer, verifier, reporter] });
  return { app, workflow };
}

export async function runCycle(ctx) {
  ctx.state.cycles += 1;
  ctx.finding = null;
  ctx.fix = null;
  saveState(ctx.root, ctx.state);
  logEvent(ctx.root, { event: "cycle_start", cycle: ctx.state.cycles, target: ctx.targetDir });
  const { app, workflow } = buildCrew(ctx);
  const result = await app.runWorkflow(workflow, {
    input: `Night-shift cycle ${ctx.state.cycles} on ${ctx.targetDir}`,
  });
  ctx.state.history.push({
    cycle: ctx.state.cycles,
    at: new Date().toISOString(),
    status: result.status,
    finding: ctx.finding?.id || null,
  });
  saveState(ctx.root, ctx.state);
  logEvent(ctx.root, { event: "cycle_end", cycle: ctx.state.cycles, status: result.status });
  return result;
}
