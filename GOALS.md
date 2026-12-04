# Goals — Miz Khoda (`Mafia-new`)

> **DRAFT — proposed by Claude on 2026-12-04. Not approved by Maryam. Nothing here is a commitment until she approves it.**

## Proposed goal

Keep Miz Khoda a trustworthy, low-maintenance tool for running a real Mafia night on one phone: every built-in scenario can be played from role deal to winner on the live site without a server, this is proven by automated tests that run on every change, and scenarios, roles and rules live as data (JSON), not code — as the project brief decided. No new features while the project is in maintenance mode.

## Target user

The person hosting ("God") a Persian-language Mafia game night with 6–18 players, using one phone and the public site (https://maryamjaberi.github.io/mafia/), with no server and no account. Secondary: future contributors (human or AI) who add or fix a scenario by editing data only.

## What "done" means

- A host can pick any built-in scenario on the live site and play it through night, day, vote and end with the correct winner, offline, on a 390 px-wide phone.
- Each built-in scenario has an automated test that plays a full game without the server, and those tests run automatically on every pull request to `main`.
- Scenario, role, bundle and clash-matrix definitions are loaded from JSON data files; adding a scenario needs no code change.
- STATUS.md matches the code and is re-verified after each change.

## Success criteria

| # | Metric | Target | How measured | Baseline today (2026-12-04) |
|---|---|---|---|---|
| 1 | Built-in scenarios with an offline full-game test (role deal → `GAME_OVER`, correct winner asserted) | 19 / 19 | Count scenario ids covered by tests in `tests/` that pass with no server running | 0 / 19 (the 10 game-flow tests in `tests/tenGamesE2E.test.ts` need a server on `localhost:3000`) |
| 2 | Tests that pass without asserting anything | 0 | Run `npm test` with no server; count tests that exit early | 10 of 53 |
| 3 | Pull requests to `main` with lint, tests and `build:pages` checked automatically | 100% | GitHub Actions check on each PR (a new CI workflow, separate from `aistudio-sync.yml`) | 0% — no CI workflow runs them |
| 4 | Game data stored as JSON | 19 scenarios, 14 bundles, 17 matrix tables (100%) | Count definitions loaded from `.json` files vs. defined in `.ts` | 0% — all in `src/utils/scenarios.ts`, `src/utils/rolesDatabase.ts`, `src/data/matrixData.ts` |

Criterion 4 depends on question 1 below.

## Questions for Maryam

1. The brief says data is JSON and the app is a single HTML file, but the code keeps scenarios in TypeScript and builds a multi-file Vite app. Should the code move to JSON (and a single file), or should the brief be updated to match the code?
2. Is server mode (QR rooms, Gemini advisor, Firebase sign-in) still part of the product, or is the static single-phone site the only thing to maintain? If it is out, its tests, keys and code paths could be retired instead of fixed.
3. Who is it for: your own game nights, or Persian-speaking hosts in general? And do the English, Arabic and Turkish UI languages still need to be maintained?

## Based on

- [STATUS.md](STATUS.md) (verified 2026-12-04)
- [docs/project-brief.fa.md](docs/project-brief.fa.md) — goal and firm decisions (data-driven, maintenance mode)
- [AGENTS.md](AGENTS.md) — working rules
- [docs/STATE_MACHINES.md](docs/STATE_MACHINES.md)
- [README.md](README.md)
