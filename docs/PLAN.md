# Night Shift plan — DebtHound Night Crew

Deadline: **Wed 23 Dec 2026, 23:59 IST = 19:29 Lagos**. $0 entry. Solo.
Prizes: Best both tools $1,500 / Best Tirion $1,000 / Best Omega $1,000 (one cash prize per team; both tools required to win any). Bonuses: Best Morning Report (AirPods), Best social post (Keychron), HomeView draw for starring Omega.

## Verified rules (origin, 17 Dec 2026)

Source: https://www.wemakedevs.org/hackathons/nightshift

- Anyone, anywhere in the world; solo or team up to 4. Nigeria eligible, no exclusion stated. Unshippable physical prizes paid as cash value.
- Build with **Tirion** (main tool; other AI tools allowed but must be listed in README), run agents on **Omega**. Both required.
- Submit: public GitHub repo started during hackathon + README; SonarQube Cloud project link with quality gate passing on `main`; run log ≥6 unattended hours during hackathon; demo video ≤3 min showing Tirion building with SonarQube checks, agents at work, pull-the-plug test; feedback form on Tirion/Omega. Optional X + LinkedIn post links for social bonus.
- "6 hours" = start agents, don't touch for ≥6h in a row; answering an agent prompt counts as touching. Log must show timestamps.
- Pull-the-plug: stop mid-job, restart, resume from last saved step without redoing finished work. Judges may run it themselves for top finalists.
- Must work on a real repo we're allowed to use (own project/fork/sample OK). No employer code.
- Free: Tirion beta free, Omega open source, SonarQube Cloud free for public projects. Model usage is ours to pay — or free local model (Ollama/LM Studio). **Our constraint: $0 spend** → Omega `echo` model + deterministic fixer by default; Tirion needs a model provider (see blockers).
- Scoring /100: Tirion+SonarQube 25, Omega 25, tools-together 20, real-team trust 20, demo 10. "Best" integration = Omega agents hand every code change to Tirion, nothing merges until SonarQube passes.

## Project choice

**Tech-debt night crew** (origin's own first idea, built properly): Scout → Fixer → Verifier → Reporter over a real JS repo, SonarQube issues/gate read each cycle, fixes delegated to Tirion when configured, test-verified with rollback, honest morning report (bonus category). Sample target included so judges can run pull-the-plug themselves in minutes; `TARGET_DIR` points it at any repo.

Why this wins points: real recurring chore, trust story (verify-or-rollback, never push), both tools genuinely load-bearing, morning-report bonus alignment, 6h log is natural (20-min cycles).

## Timeline (Lagos)

- **Thu 17 Dec**: scaffold + core crew + tests (done in first session). User taps: WeMakeDevs registration, GitHub repo create/push approval, SonarQube Cloud signup/import, Tirion model provider decision.
- **Fri 18 – Sun 20 Dec**: Tirion builds/refactors the crew with Vortex checks (record screen for demo); Sonar gate green on main; point crew at a real repo of ours; dry-run 1h + pull-plug rehearsal.
- **Mon 21 Dec night → Tue 22 Dec**: genuine ≥6h unattended run (start ~23:00 Lagos, untouched till morning). Log committed to `runs/`.
- **Tue 22 Dec**: morning report polish, demo video ≤3 min (Tirion build clip + agents working + pull-plug + report), feedback form, social posts.
- **Wed 23 Dec before 19:29 Lagos**: submit on WeMakeDevs project page; verify gate passing on main at submission commit.

## Blockers / decisions

1. **Tirion model provider**: Tirion is free but needs a model — API key (spend), ChatGPT/GitHub Copilot sign-in (user's account), or local Ollama (free; VM has no GPU, small model quality risk). Without it, "built with Tirion" evidence is weak. **User decision needed.**
2. **WeMakeDevs registration**: Register button on origin page with WeMakeDevs account — user tap (browser).
3. **GitHub public repo**: create under Dgbangba + push — needs user go-ahead (public repo creation).
4. **SonarQube Cloud**: sign up with GitHub, import repo, free for public — user OAuth tap; then `/config vortex` in Tirion to connect.
5. **6h run host**: this VM can host the unattended run; must not be touched during the window (no answering prompts). Schedule around other lookouts — they don't touch this process, fine.

## Honesty rules

- No fake logs: the 6h log comes from a real unattended run; demo pull-plug is a real kill/restart.
- README lists other AI tools used (Muse scaffolded the first version before Tirion provider was configured; Tirion takes over as main builder once connected — commits will show the split).

## Update 17 Dec 2026 — Ollama route verified

- Ollama 0.40.23 installed user-local (`~/.local/ollama`), serving 127.0.0.1:11434, models in `~/workspace/.ollama-models`.
- Model `qwen2.5-coder:0.5b` (397 MB) chosen: VM 7.8 GiB RAM, ~0.5 GiB available, no GPU. Direct generate verified (NIGHTSHIFT_OK, ~7s). Larger 1.5b possible later if RAM frees; quality risk noted.
- Tirion headless verified genuine: `TIRION_OLLAMA_OK`, session sess_7f5cd6fe2660ce36, 9,690 in / 8 out tokens, $0.00, 3m50s CPU. Slow: keep Tirion prompts small, 20-min cycles OK.
- Tirion user config: provider_profiles.ollama + model_profiles.ollama-local, all roles -> ollama-local, `tirion config validate` clean, doctor provider ollama ok no auth.
- Restart Ollama if VM/process dies: `OLLAMA_MODELS=~/workspace/.ollama-models ~/.local/ollama/bin/ollama serve`
