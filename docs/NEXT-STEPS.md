# Night Shift — exact next steps (17 Dec 2026, Lagos)

Deadline Wed 23 Dec 19:29 Lagos. $0 spend. Model: free local Ollama.

## User taps (in order, one at a time)
1. **WeMakeDevs registration** — open https://www.wemakedevs.org/hackathons/nightshift → Register → sign up/sign in (Google/GitHub) → join Night Shift solo. Stop if any fee/card/KYC appears (none expected, $0 entry verified).
2. **GitHub public repo** — approve Muse creating public repo `Dgbangba/debthound-night-crew` and pushing this scaffold (started during hackathon, required). Muse does the push; user tap only if GitHub login card appears.
3. **SonarQube Cloud** — https://sonarcloud.io → Log in with GitHub (authorize) → Create organization (free plan) → Analyze new project → import `debthound-night-crew` (public = free) → Automatic Analysis ON → wait for first analysis → confirm quality gate status on main. Then give Muse the project key + organization key shown (not a password). Stop if paid plan/card demanded.
4. **Tirion Vortex** — after Sonar project exists, Muse runs `/config vortex` connection in Tirion against that project (user tap only if OAuth card appears).

## 6-hour unattended run plan (genuine logs only)
- Dry run first: 1h, CYCLE_MINUTES=20, sample-target, verify JSONL timestamps + morning report, pull-the-plug rehearsal (kill -9 mid-cycle, restart, resume shown in log).
- Real run: Mon 21 Dec ~23:00 Lagos → Tue 22 Dec morning, RUN_HOURS=7, CYCLE_MINUTES=20, TIRION_ENABLED=1 with local Ollama model, target = our own real repo. Start it, touch nothing for ≥6h (answering a prompt = touching, breaks the rule). Headless mode `--prompt-permission-mode fail-on-ask` so it never waits on a human.
- Evidence: `runs/<date>-night-shift.jsonl` timestamped events + `runs/morning-report.md`, committed to repo. No edited/backdated logs ever.
- Tue 22 Dec: demo video ≤3 min (Tirion build clip with Sonar checks + agents working + pull-the-plug + morning report), feedback form, optional X/LinkedIn post.
- Wed 23 Dec before 19:29 Lagos: submit on WeMakeDevs (repo link, SonarQube project link gate passing on main, run log, demo). Verify gate at submission commit.
