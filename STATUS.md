# Project Status — Miz Khoda (`Mafia-new`)

Last verified: 2026-12-24 against the code at `17d74b9` plus the privacy change that ships with this file. Checked by running lint, tests and both builds, and by opening the static build in a 390 px browser. No full game was played by hand on the live site.

## What It Is
Miz Khoda (میز خدا, "Mafia Host OS") is a Persian-first web app that helps the narrator ("God") run the party game Mafia: game setup, role dealing, night wake-up order, voting and accusation tracking, for 6–18 players on one phone. The project is in maintenance mode; the approved product is the **static single-phone site** ([GOALS.md](GOALS.md)). A server mode (rooms on several phones, Gemini advisor) still exists in the code but is dropped and not part of the live site.

## What Works Now
- 19 built-in scenarios for 6–18 players (`DEFAULT_SCENARIOS` in `src/utils/scenarios.ts`), 14 role bundles (`ROLE_BUNDLES`) and 57 role definitions (`ROLE_DEFINITIONS`).
- Role clash matrix (`src/data/matrixData.ts`): 17 scenario tables, 602 of 602 role-pair cells filled.
- Quick start from the home screen: 6, 10 or 11 seats with roles balanced automatically. Role decks rebalance when the seat count changes.
- Step-by-step night and day guidance (`src/data/godPhaseGuidance.ts`), voting with thresholds and tie handling, accusation tables and charts, synthesized night audio.
- The host console works out when town, mafia or an independent role has won and shows a banner (`src/components/HostConsole/HostConsoleView.tsx`).
- Three themes (`velvet`, `parlour`, `dossier`).
- Static build: `npm run build:pages` → `dist-pages/` (git-ignored). The `sync.yml` workflow of the `MaryamJaberi.github.io` repo publishes it to the live site every six hours. In this build `/api` calls are cut off in `src/main.tsx` and the app uses its single-phone fallback.
- Checks: `npm run lint` is clean, `npm test` passes 66 of 66 tests in 7 files, and both builds succeed.

## What Is Half-Done
- **Tests.** 56 of the 66 tests check something without a server. The 10 in `tests/tenGamesE2E.test.ts` need a server on `localhost:3000`; without one they return early and pass. `tests/threeCleanScreenplays.test.ts` checks role decks, matrix texts and threshold arithmetic; despite its name it does not play a game. No CI runs any of this. Still to write, in priority order:
  1. A full 10-player Classic game without a server: night, day, vote, end, correct winner.
  2. The win condition of every scenario (town, mafia, independent).
  3. Night wake-up order of every scenario against the rules reference.
  4. The setup screen must not overflow a 390 px phone.
  5. In the static build, server-only buttons are gone or say so clearly.
- **Server-only entry points in the static site.** Joining by code or QR, the Gemini chat and the AI scenario builder are still reachable and end in an error message. AI search and maps, online meeting and bug report show a notice or stay on the device; the balance advisor uses local rules.
- **Languages.** The picker still offers Persian, English, Arabic and Turkish; the approved target is Persian and English.
- **Data files.** Scenarios, roles and the matrix are in TypeScript files mixed with some logic, and there is no JSON export yet.
- **Offline.** The live site has no service worker, so a reload needs the internet.
- **AI Studio bridge** (`.github/workflows/aistudio-sync.yml`). It is switched on but has never completed a run: it stops at the first step, which uses the `AISTUDIO_SYNC_TOKEN` secret. The token needs renewing.

## Known Bugs
- **Reloading the page loses the running game.** The game is saved in the browser, but on start the app never reads it back and opens a new room (`handleCreateNewGame` in `src/App.tsx`; `loadActiveRoomState` is imported and unused). Confirmed in a browser.
- **Finished games do not reach the history in the static site.** The only call to `saveGameHistory` is in the server connection code (`connectToRoomSSE`).
- The winner banner is computed on screen but not stored in the game, except for a Joker voted out. If the host moves to `GAME_OVER` before any side has won, the banner says the citizens won.
- Four actions have no local fallback and do nothing without a server: `SET_PLAYERS`, `SIMULATE_DAY_ACCUSATIONS`, `UPDATE_MEETING_LINK` and `EMERGENCY_UNSTICK_RECOVERY` (the recovery button of the error screen).
- 32 roles show a generic English description in the role guide ([issue 3](https://github.com/MaryamJaberi/Mafia-new/issues/3), not re-counted).

## Privacy and Security
- Player names, roles, settings and the running game stay in the browser's `localStorage`. The app writes nothing to the cloud.
- Google sign-in is optional. It opens the administrator tools and lets people delete what earlier versions stored in Firestore. The sign-in record itself is shared with the two Dour games (one Firebase project); this app has its own Firestore database.
- `firestore.rules` allows people only to read and delete their own old records. The file is not deployed automatically: the owner publishes it in the Firebase console.
- The Firebase web key in `firebase-applet-config.json` is a public client identifier, not a secret. The Dour games use the same project, so the key and the project must not be revoked for this app alone.
- `.env.example` holds placeholders only. See [SECURITY.md](SECURITY.md).

## Tech Stack
- React 19, TypeScript 5.8, Vite 6, Tailwind CSS v4, Motion, Lucide React, canvas-confetti, Firebase
- Server mode only: Express (`server.ts`), `@google/genai`
- Vitest for tests; `tsc --noEmit` as lint

## Where Data Lives
- Scenarios, roles, bundles: `src/utils/scenarios.ts`, `src/utils/rolesDatabase.ts`
- Clash matrix, phase guidance, FAQ: `src/data/`
- Translations: `src/utils/translations.ts`, `src/utils/matrixLocalization.ts`, `src/utils/scenarioLocalization.ts`
- State machine map: [docs/STATE_MACHINES.md](docs/STATE_MACHINES.md)
- Icon, manifest, service worker: `public/`

## Live Link
- https://maryamjaberi.github.io/mafia/
