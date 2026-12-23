# Architecture

```
                ┌──────────────────────────────────────────────┐
                │              Omega workflow                   │
                │  Scout ──▶ Fixer ──▶ Verifier ──▶ Reporter    │
                └────┬──────────┬──────────┬──────────┬─────────┘
                     │          │          │          │
              scan target   Tirion /    target     morning
              + SonarQube   safe fix    tests      report
              issues/gate   (1/cycle)   rollback   + gate/SHA
                     │          │          │          │
                ┌────▼──────────▼──────────▼──────────▼─────────┐
                │ runs/state.json (atomic) · runs/*.jsonl log   │
                └───────────────────────────────────────────────┘
```

## Cycle

One Omega workflow run = one crew cycle (default every 20 minutes):

1. **Scout** (`src/scan.mjs`, `src/sonar.mjs`) — walks `TARGET_DIR`, applies debt rules, merges open SonarQube issues when configured, drops findings already completed/rolled-back in state, ranks safe fixes first.
2. **Fixer** (`src/fix.mjs`) — picks the top safe finding. If `TIRION_ENABLED=1`, spawns `tirion --prompt` headlessly in the target repo so SonarQube checks the change; else applies a deterministic transform. Snapshots the file first.
3. **Verifier** (`src/verify.mjs`) — runs the target's test command. Pass → finding marked completed. Fail → snapshot restored, finding marked rolled-back with the failure output. Either way state is checkpointed.
4. **Reporter** (`src/report.mjs`) — appends the cycle to the JSONL log and rewrites `runs/morning-report.md` (fixed / rolled back / needs human / Sonar gate + commit SHA).

Judgement findings (TODO/FIXME, `eval`, oversized functions) are never auto-fixed; they accumulate in the report's "needs a human" list.

## Durability

- `runs/state.json`: cycle count, run start, completed/rolled-back finding ids, per-cycle summaries. Written via temp-file + rename after every step, so a `kill -9` cannot corrupt it or lose a completed step.
- Finding ids are content hashes (file + rule + matched line), so a restart re-scan recognises finished work and never redoes it — the pull-the-plug guarantee.
- `runs/<date>-night-shift.jsonl`: append-only timestamped event log (cycle start, finding, fix, verify, rollback, restart detected). This is the submitted 6-hour evidence.

## Integration levels (per judging rubric)

- **Good**: built with Tirion, runs on Omega. ✔ (once Tirion provider connected)
- **Better**: Omega agents read SonarQube results and act on them. ✔ Scout ingests Sonar issues; Reporter prints gate status.
- **Best**: every code change handed to Tirion, nothing merged until SonarQube passes. ◐ Fixer delegates to Tirion when enabled and verification gates every change; the crew never merges at all — a human merges in the morning, which is the trust story.
