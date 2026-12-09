# Project Status — Miz Khoda (`Mafia-new`)

Last verified: 2026-12-04 (claims checked against the code on `main` at `f3a486d`; `npm test` and `npm run lint` run locally)

## What It Is
Miz Khoda (میز خدا, "Mafia Host OS") is a Persian-first web app that helps the narrator/moderator ("God") run the social deduction game Mafia: game setup, role dealing, night wake-up order, voting and accusation tracking, for 6–18 players on a single device. An optional server mode adds QR player join (multi-device rooms) and a Gemini AI advisor. UI languages: Persian, English, Arabic, Turkish (`src/utils/translations.ts`). The project is in maintenance mode (see [docs/project-brief.fa.md](docs/project-brief.fa.md)).

## What Works Now
- 19 built-in scenarios for 6–18 players (`DEFAULT_SCENARIOS` in `src/utils/scenarios.ts`: Classic 9/10, Godfather, Zodiac, Bazpors, Takavar, TNT, Constantine, Saqi, Dentist, Tournament-18, Quick-6, Chaos Joker, etc.) plus 14 role-pair "bundles" (`ROLE_BUNDLES`) for custom tables.
- Role clash matrix (`src/data/matrixData.ts`): 17 scenario tables, 602 of 602 role-pair cells filled (every pair including same-role, none empty).
- Step-by-step night/day moderator guidance (`src/data/godPhaseGuidance.ts`), accusation tables/charts, synthesized night audio.
- 3-theme UI kit (`velvet`, `parlour`, `dossier`; Art Deco styling in `src/index.css`).
- Static build: `npm run build:pages` → `dist-pages/` (git-ignored). It is published to https://maryamjaberi.github.io/mafia/ by the `sync.yml` workflow in the `MaryamJaberi.github.io` repo (cron every 6 hours), not by a workflow in this repo.
- In the static build, `/api` calls are short-circuited (`src/main.tsx`) so the app falls back to single-device mode; the AI search, online-meeting and bug-report modals show a static-mode notice.
- Checks: `npm run lint` (`tsc --noEmit`) passes with no errors; `npm test` (Vitest) passes 53/53 tests in 4 files under `tests/`.

## What Is Half-Done
- Multi-device QR join and the Gemini AI advisor (`server.ts`, `@google/genai`) only work when the Express server runs (`npm run dev`); they are off in the static GitHub Pages build.
- Test coverage. Of the 53 passing tests, the 10 game-flow tests in `tests/tenGamesE2E.test.ts` need a live server on `localhost:3000`; without one they return early and pass without checking anything. No CI runs lint, tests or build in this repo (the only workflow is `aistudio-sync.yml`). Tests still to write, in priority order (moved here from README.md on 2026-12-04):
  1. A full 10-player Classic game: night, day, vote, end and winner announced — offline, without the server.
  2. Win condition for every scenario (town, mafia, independent role). Only the Joker solo win is covered today, and only with the server.
  3. Night wake-up order for every scenario, checked against the rules reference.
  4. The game-setup screen must not overflow a 390 px-wide phone (fixed in November 2026; no regression test yet).
  5. In the static build, room and advisor buttons give a clear message (notices exist in some modals; not tested).
- Data-driven architecture: scenarios, roles and rules live in TypeScript data modules, not JSON files as the project brief describes (see Known Bugs below).
- AI Studio bridge (`.github/workflows/aistudio-sync.yml`, every 30 min) is off until the `AISTUDIO_REPO` repository variable is set (per AGENTS.md; the variable itself was not checked).

## Known Bugs / Security Notes
- `firebase-applet-config.json` holds the Firebase web config, including a web API key (`AIzaSy…IeZg`). It is imported by `src/lib/firebase.ts`, so the key also ships in the deployed bundle (`mafia/assets/index-*.js` in the `MaryamJaberi.github.io` repo). Firebase web keys are client identifiers, not secrets; protection comes from `firestore.rules` (collections `users`, `rooms`, `savedNotes`) and key restrictions in Google Cloud. Recommended: confirm the key is restricted to the site's domains and review the rules.
- `.env.example` lists `GEMINI_API_KEY` and `APP_URL` with placeholder values only. No real secret was found in the docs.
- Contradiction: [docs/project-brief.fa.md](docs/project-brief.fa.md) says scenarios/roles/rules are stored as JSON and the app is a single HTML file; the code keeps them in `.ts` modules and builds a multi-file Vite app. Needs Maryam's decision on which one is the target.
- Static-mode notices: present in the AI search, online-meeting and bug-report modals; not confirmed for every room/advisor entry point.

## Tech Stack
- React 19, TypeScript 5.8, Vite 6, Tailwind CSS v4, Motion (`motion`), Lucide React, canvas-confetti
- Express (`server.ts`), `@google/genai`, `qrcode`, Firebase (Google sign-in + Firestore)
- Vitest for tests; `tsc --noEmit` as lint

## Where Data / Images Live
- Scenarios, roles, bundles: `src/utils/scenarios.ts`, `src/utils/rolesDatabase.ts`
- Clash matrix, phase guidance, FAQ: `src/data/`
- Translations: `src/utils/translations.ts`
- State machine map: [docs/STATE_MACHINES.md](docs/STATE_MACHINES.md)
- Static assets (icon, manifest, service worker): `public/` — no image folder; visuals are CSS/SVG
- GitHub Pages build output: `dist-pages/` (git-ignored, built on demand)

## Live Link
- https://maryamjaberi.github.io/mafia/
