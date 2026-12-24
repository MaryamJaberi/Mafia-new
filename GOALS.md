# Goals — Miz Khoda (`Mafia-new`)

> **APPROVED by Maryam on 2026-12-04.** Roadmap: [ROADMAP.md](ROADMAP.md).

## Goal

Keep Miz Khoda a trustworthy, low-maintenance tool for running a real Mafia night on one phone: a **static single-phone site** (no server) where every built-in scenario can be played from role deal to winner, proven by automated tests that run on every change. The code stays TypeScript, but scenarios, roles and rules live as **pure data in separate files that can be exported to JSON**. Server mode is dropped for now. UI languages are Persian and English. No new features while the project is in maintenance mode.

## Target user

Persian-speaking hosts ("God") running a Mafia game night with 6–18 players, using one phone and the public site (https://maryamjaberi.github.io/mafia/), with no server and no account. English is the second UI language. Secondary: future contributors (human or AI) who add or fix a scenario by editing data files only.

## What "done" means

- A host can pick any built-in scenario on the live site and play it through night, day, vote and end with the correct winner, offline, on a 390 px-wide phone.
- Each built-in scenario has an automated test that plays a full game with no server, and lint, tests and `build:pages` run automatically on every pull request to `main`.
- Scenario, role, bundle, rule and clash-matrix definitions sit in pure data files (no functions, no `localStorage`, no UI code), separate from logic. An export script writes them to JSON, and a test checks that the export is complete and round-trips.
- Server-only paths (QR rooms, multi-device join, Gemini advisor, Firebase sign-in, server bug reports) are disabled or removed from the UI; their tests and keys are retired.
- Only Persian and English are offered in the UI; Arabic and Turkish are no longer maintained.
- STATUS.md and the project brief match the code.

## Success criteria

| # | Metric | Target | How measured | Baseline today |
|---|---|---|---|---|
| 1 | Built-in scenarios with an offline full-game test (role deal → `GAME_OVER`, correct winner asserted) | 19 / 19 | Count scenario ids covered by tests in `tests/` that pass with no server running | 0 / 19 on 2026-12-24 (the 10 game-flow tests in `tests/tenGamesE2E.test.ts` need a server on `localhost:3000`) |
| 2 | Tests that pass without asserting anything | 0 | Run `npm test` with no server; count tests that exit early | 10 of 66 (2026-12-24; was 10 of 53) |
| 3 | Pull requests to `main` with lint, tests and `build:pages` checked automatically | 100 % | GitHub Actions check on each PR (a new CI workflow, separate from `aistudio-sync.yml`) | 0 % — no CI workflow runs them |
| 4 | Game data in pure data files, exportable to JSON | 19 scenarios, 14 bundles, all role definitions, 17 matrix tables (100 %) exported by the export script and checked by a test | Export script output + test | 0 % — data is mixed with logic and `localStorage` code in `src/utils/scenarios.ts`, `src/utils/rolesDatabase.ts`, `src/data/matrixData.ts`; no export script |
| 5 | Server-only entry points reachable in the static UI | 0 | Manual pass of the static build + a test on the built UI | Several (rooms, QR join, AI advisor, online meeting, sign-in, bug report); some only show a notice. Since 2026-12-24 sign-in writes nothing to the cloud |
| 6 | UI languages offered | 2 (fa, en) | Language pickers in `HomeScreen.tsx`, `Header.tsx`, `WelcomeChoiceModal.tsx` and `ComprehensiveSettingsModal.tsx` (`src/components/`) | 4 (fa, en, ar, tr) |

## Decisions (2026-12-04)

1. **Keep TypeScript.** The brief's "JSON + single HTML file" is replaced: the app stays a TypeScript/Vite app.
2. **Data stays data.** Scenarios, roles and rules must be pure data in separate files, exportable to JSON. Add an export script and a test for it. The project brief is updated to match.
3. **Drop server mode for now.** The product is the static single-phone site only. Server-only UI paths are removed or disabled, and their tests and keys are retired.
4. **Audience: Persian-speaking hosts** in general, not only Maryam's own game nights.
5. **Languages: Persian and English.** Arabic and Turkish are no longer maintained (hidden from the UI; existing text is not deleted without asking).

## Out of scope

- Server mode, multi-device rooms, QR join and the Gemini advisor (dropped for now).
- Single-file HTML build.
- New scenarios, roles or features beyond fixing what exists.
- Arabic and Turkish translations.

## Based on

- [STATUS.md](STATUS.md)
- [docs/project-brief.fa.md](docs/project-brief.fa.md) — goal and decisions
- [AGENTS.md](AGENTS.md) — working rules
- [docs/STATE_MACHINES.md](docs/STATE_MACHINES.md)
- [README.md](README.md)
