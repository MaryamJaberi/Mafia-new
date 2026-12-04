# Project Status — Miz Khoda (`Mafia-new`)

## What It Is
Miz Khoda (میز خدا / Night Shift) is a narrator/moderator assistant for the social deduction game Mafia. It handles game setup, role dealing, night wake-up order, voting, accusation tracking, and role clash resolution for 6–18 players on a single device (with optional server mode for QR join and AI advisor).

## What Works Now
- 17 ready-to-play scenarios (Classic, Godfather, Zodiac, Interrogator, Takavar/NATO, etc.) with 100% completed role clash matrix (602/602 cells).
- Step-by-step night/day moderator co-pilot, accusation tables/charts, and night ambient audio.
- 3-theme Art Deco UI kit.
- Static GitHub Pages build (`npm run build:pages` → `dist-pages/`) synced to `maryamjaberi.github.io/mafia/`.
- Type-checking via `npm run lint`.

## What Is Half-Done
- Multi-device QR player join and Gemini AI advisor (`server.ts`, `@google/genai`) only function when the Express server is running; they are disabled in the static GitHub Pages build.
- Automated E2E / unit test suite is minimal/pending (see `README.md` test checklist: full 10-player classic flow, win conditions per scenario, night order vs ruleset).

## Known Bugs / Security Notes
- `firebase-applet-config.json` (and built `dist-pages/assets/index-*.js`) contains a hardcoded Firebase Web API key (`AIzaSy...IeZg`). Consider moving to env vars and verifying Firestore rules.
- Static build needs clear user-facing notices when server-only features (rooms/AI advisor) are clicked offline.

## Tech Stack
- React, TypeScript, Vite, Tailwind CSS v4, Framer Motion (`motion`), Lucide React, Canvas Confetti
- Express (`server.ts`), `@google/genai`, `qrcode`, Firebase

## Where Data / Images Live
- Application source, scenarios, role rules, and clash matrices: `src/`
- State machine documentation: `STATE_MACHINES.md`, `docs/`
- Static assets: `public/`
- GitHub Pages static build output: `dist-pages/`

## Live Link
- https://maryamjaberi.github.io/mafia/
