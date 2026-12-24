# State machines in «میز خدا» (Mafia host app)

A map of the state machines in the code, for people and agents.
Read this before touching game flow, and update it when you add a state.

## 1. App screen — `src/App.tsx` (`activeScreen`)

`HOME → GAME_CREATOR → PLAYING`, `HOME → PLAYING` (join / quick start), `PLAYING → HOME`, `GAME_CREATOR → HOME`.
A join link (`?join=…` or `?room=…`) jumps straight to `PLAYING`. A page reload starts at `HOME`. If a game with players is saved in the browser it becomes the active room again
(`loadResumableRoom` in `src/utils/storage.ts`) with its clocks paused; a join link does not open the saved game.

## 2. View mode — `src/App.tsx` (`viewMode`)

`HOST | PLAYER | DUAL`. Independent of the screen; only meaningful while `PLAYING`.

## 3. Game phase — `src/types/mafia.ts` (`GamePhase`, stored in `room.phase`)

This is the one explicit machine. It changes only through `dispatchAction('SET_PHASE', { phase, dayNumber? })`.

Normal order:

`LOBBY → RULES_REVIEW → ROLE_DEAL → INTRO_DAY → INTRO_NIGHT →`
`[ DAY_DISCUSSION → DAY_ACCUSATION → DAY_DEFENSE → DAY_VOTING → DAY_LAST_WORDS → NIGHT ]` repeated `→ GAME_OVER`

`SETUP` is also in the type; the app starts in `LOBBY`. Quick start goes straight to `RULES_REVIEW`, and `START_GAME` goes to `INTRO_DAY`.
`RESOLVE_NIGHT` moves to `DAY_DISCUSSION` and adds one to `dayNumber`. The host may skip steps.

Winning is not a transition: `evaluateWinner` (`src/utils/winCondition.ts`) works out the winner from the living players.
The banner and the history entry both use it. `GAME_OVER` without a winner is recorded as `DRAW`.
Leaving the pre-game phases sets `gameStartedAt`, which identifies the game in the history.
Only a Joker voted out moves the room to `GAME_OVER` by itself.

The host (God) may jump to any phase on purpose; the code does not reject out-of-order jumps.
Do not add transition guards without asking: free jumps are a host feature, not a bug.

## 4. Sync — `src/App.tsx` (`isOnline`, `isSyncing`, `connectionError`, `latencyMs`)

Four separate values describing one connection: effectively `online-idle | syncing | offline-local | error`.
When the backend call fails, `dispatchAction` applies the same action locally (optimistic fallback),
so an action works on the live site only if the fallback block in `App.tsx` handles it. Server mode is dropped
([GOALS.md](../GOALS.md)), so the fallback is the one that matters. `SET_PLAYERS`, `SIMULATE_DAY_ACCUSATIONS`, `UPDATE_MEETING_LINK` and
`EMERGENCY_UNSTICK_RECOVERY` live in `src/utils/hostToolActions.ts`.

## 5. Modals — `src/App.tsx`

23 independent `isXOpen` booleans. Nothing stops two being open together.
When adding a modal, close the one that opened it; do not add a 26th flag if an existing modal can host the content.

## Safety note

There is a small Vitest suite (`npm test`, `tests/`), but it does not exercise the local fallback in
`App.tsx`, and the phase/action tests in `tests/tenGamesE2E.test.ts` only run against a live server
on `localhost:3000` (without one they return early and pass). `tests/threeCleanScreenplays.test.ts` checks decks and texts, not phases. Any change to `dispatchAction` or phase
handling should come with a test first. Current test coverage: [STATUS.md](../STATUS.md#what-is-half-done).
