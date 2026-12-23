# DebtHound Night Crew

An overnight tech-debt crew for the **Night Shift** hackathon (WeMakeDevs × Sonar × Future AGI, 17–23 Dec 2026).

While you sleep, a small team of agents works a real developer chore: finding safe-to-fix tech debt in a JavaScript codebase, fixing one item at a time, verifying with the project's own tests, and leaving an honest morning report. Nothing is merged on trust — every change must pass verification, and anything the crew cannot prove safe is reported, not touched.

## The crew

| Agent | Job |
|---|---|
| **Scout** | Scans the target repo for tech debt (TODO/FIXME markers, `var`, loose equality, stray `console.log`, `eval`, oversized functions) and, when configured, pulls open issues + quality-gate status from SonarQube Cloud. |
| **Fixer** | Takes the highest-priority *safe* finding and fixes it. With Tirion configured it hands the fix to `tirion --prompt` (Sonar's coding agent, checked by SonarQube via Vortex); otherwise it applies a small set of deterministic, reversible transforms. |
| **Verifier** | Runs the target's test suite after every fix. A failed verification rolls the change back automatically. |
| **Reporter** | Writes the morning report: what was fixed, what was rolled back, what needs a human, and the SonarQube gate status next to the commit it applies to. |

The crew runs as an **Omega** workflow (`@future-agi/omega-core`): clear agent roles handing work to each other, progress checkpointed to disk after every step, and a timestamped JSONL log in `runs/`.

## Crash safety (pull-the-plug)

State lives in `runs/state.json`, written atomically (write-temp-then-rename) after every completed step. Kill the process mid-job — `kill -9`, close the terminal, pull the plug — and restart it: completed findings are never redone, the cycle counter continues, and the log shows the restart. Try it:

```bash
npm run demo:plug   # starts a run, kills it mid-cycle, restarts, shows resume
```

## Quick start

Requires Node.js 22.18+.

```bash
npm install
cp .env.example .env   # optional; defaults work with no keys
npm run once           # one crew cycle against sample-target/
npm test               # unit tests
```

Run the real night shift (at least 6 unattended hours for the hackathon log):

```bash
TARGET_DIR=/path/to/your/repo CYCLE_MINUTES=20 RUN_HOURS=7 npm start
```

The log lands in `runs/` as JSONL plus a human-readable `runs/morning-report.md`.

## Configuration

See `.env.example`. Highlights:

- `TARGET_DIR` — repo the crew works on (default `sample-target/`).
- `SONAR_TOKEN`, `SONAR_PROJECT_KEY`, `SONAR_ORG` — when set, Scout reads SonarQube Cloud issues and the quality gate; Reporter prints gate status with the commit SHA. Without them, Sonar steps are skipped and the report says so.
- `TIRION_ENABLED=1` — Fixer delegates code changes to Tirion headlessly (`tirion --prompt ... --prompt-permission-mode fail-on-ask`). Tirion needs a model provider configured (API key, ChatGPT/GitHub Copilot sign-in, or local Ollama) and, for SonarQube checks, `/config vortex` connected to the project.
- `OMEGA_MODEL` — model id for Omega agents (default `echo`, the built-in keyless model, so the crew runs with $0 spend; set e.g. `openai:gpt-4o-mini` with the vendor key to use a live model).

## Safety rules

- One fix per cycle, smallest safe change first.
- Every fix is verified by the target's tests; failure = automatic rollback.
- Findings that need judgement (TODOs, `eval`, oversized functions) are reported for a human, never auto-edited.
- The crew never pushes, merges, or deletes. It leaves changes in the working tree and a report.

## Tools used

- **Tirion** (Sonar) — builds this project and, when enabled, makes the crew's code fixes under SonarQube checks.
- **SonarQube Cloud** — quality gate on `main`; Scout/Reporter read its issues and gate status.
- **Omega** (Future AGI) — agent workflow runtime: roles, handoffs, checkpointed state, durable run log.
- Other AI tools used during development are listed in `docs/PLAN.md` per hackathon rules.
