# Roadmap — Miz Khoda

> Approved goals: [GOALS.md](GOALS.md). Generated from the command-room plan. Progress figures are a snapshot from when this file was generated; the linked issues and milestones are always the live state.

> Effort is estimated in **work hours** (S = 1–4 h, M = 5–12 h, L = 13–30 h). There are **no calendar dates or deadlines**. Gantt axes show cumulative effort hours, i.e. sequence and relative size. % = closed issues ÷ all issues in the milestone. Red bars = tasks owned by Maryam (decisions, reviews, accounts).

## Miz Khoda

**Priority:** 4 · **Mode:** maintenance · **Progress:** █░░░░░░░░░ 8% (1/12 issues closed) · **Total effort:** 93 h

**Direction.** Maintenance mode: a static, single-phone TypeScript site for Persian-speaking Mafia hosts, where every built-in scenario is proven playable offline by tests on every PR, game data lives in pure data files exportable to JSON, server mode is dropped, and only fa + en are maintained.

### Milestones

| Milestone | Effort | Done | Progress |
|---|---:|---:|---|
| M1 — Safety net: CI and honest tests | 35 h | 6 h | ██░░░░░░░░ 25% (1/4) |
| M2 — Game data as pure files, exportable to JSON | 20 h | 0 h | ░░░░░░░░░░ 0% (0/2) |
| M3 — Static single-phone site only | 36 h | 0 h | ░░░░░░░░░░ 0% (0/5) |
| M4 — Proof on the live site | 2 h | 0 h | ░░░░░░░░░░ 0% (0/1) |

```mermaid
gantt
    title Miz Khoda (axis = effort hours, not dates)
    dateFormat X
    axisFormat %s h
    todayMarker off
    section M1 Safety net  CI and honest tests
    Keep the data integrity test suites green (6h) :done, mafiaM11, 0, 6
    Add a CI workflow that runs lint  test and buil… (3h) :mafiaM12, 6, 9
    Extract the local game reducer from App.tsx int… (10h) :mafiaM13, 9, 19
    Replace the server-only E2E tests with offline … (16h) :mafiaM14, 19, 35
    section M2 Game data as pure files  exportable …
    Split game data from logic into pure data files (14h) :mafiaM21, 35, 49
    Add a JSON export script and a round-trip test (6h) :mafiaM22, 49, 55
    section M3 Static single-phone site only
    Approve the file list for retiring server mode … (2h) :crit, mafiaM31, 55, 57
    Remove or disable server-only UI paths (14h) :mafiaM32, 57, 71
    Retire server code  its tests and keys from the… (8h) :mafiaM33, 71, 79
    Make the static build work offline (6h) :mafiaM34, 79, 85
    Hide Arabic and Turkish from the UI and stop ma… (6h) :mafiaM35, 85, 91
    section M4 Proof on the live site
    Play one full game on the live site on a phone … (2h) :crit, mafiaM41, 91, 93
```

### Done so far

- Static build (npm run build:pages) published to the live site; /api calls short-circuited in static mode (src/main.tsx)
- 19 built-in scenarios, 14 role bundles and a 17-table clash matrix with every role-pair cell filled
- Data and matrix integrity tests pass: 56 of 66 tests assert real checks without a server (2026-12-24); npm run lint clean; build:pages OK
- The app no longer writes to the cloud; people can delete what earlier versions stored (2026-12-24)

### Next (unblocked)

- `M1.2` [Add a CI workflow that runs lint, test and build:pages on every pull request](https://github.com/MaryamJaberi/Mafia-new/issues/11) — 3 h, claude
- `M3.1` [Approve the file list for retiring server mode and clean up cloud keys](https://github.com/MaryamJaberi/Mafia-new/issues/16) — 2 h, maryam

### Blockers / waiting on Maryam

- Deleting server-mode files needs the owner's explicit approval (AGENTS.md: no file deletion without asking)
- Publishing firestore.rules in the Firebase console and restricting the web key to the site's domains are owner tasks. The Firebase project is shared with both Dour games: never revoke the key or retire the project for this app
- The AI Studio bridge has never completed a run: AISTUDIO_SYNC_TOKEN needs renewing by the owner
- `M3.1` [Approve the file list for retiring server mode and clean up cloud keys](https://github.com/MaryamJaberi/Mafia-new/issues/16)
- `M4.1` [Play one full game on the live site on a phone, offline](https://github.com/MaryamJaberi/Mafia-new/issues/21)

### M1 — Safety net: CI and honest tests

_Lint, tests and build:pages run on every PR, and every built-in scenario has an offline full-game test that asserts a winner (success criteria 1, 2, 3)._ · effort 35 h

| Task | Effort | Size | Owner | Depends on | State |
|---|---:|:-:|:-:|---|:-:|
| `M1.1` [Keep the data integrity test suites green](https://github.com/MaryamJaberi/Mafia-new/issues/10) | 6 h | M | claude | — | ✅ |
| `M1.2` [Add a CI workflow that runs lint, test and build:pages on every pull request](https://github.com/MaryamJaberi/Mafia-new/issues/11) | 3 h | S | claude | [Mafia-new#10](https://github.com/MaryamJaberi/Mafia-new/issues/10) | ⬜ |
| `M1.3` [Extract the local game reducer from App.tsx into a pure, tested module](https://github.com/MaryamJaberi/Mafia-new/issues/12) | 10 h | M | claude | [Mafia-new#11](https://github.com/MaryamJaberi/Mafia-new/issues/11) | ⬜ |
| `M1.4` [Replace the server-only E2E tests with offline full-game tests for all 19 scenarios](https://github.com/MaryamJaberi/Mafia-new/issues/13) | 16 h | L | claude | [Mafia-new#12](https://github.com/MaryamJaberi/Mafia-new/issues/12) | ⬜ |

### M2 — Game data as pure files, exportable to JSON

_Scenarios, roles, bundles, rules and matrix tables live in pure data files separate from logic, and an export script plus test prove they convert to JSON (success criterion 4)._ · effort 20 h

| Task | Effort | Size | Owner | Depends on | State |
|---|---:|:-:|:-:|---|:-:|
| `M2.1` [Split game data from logic into pure data files](https://github.com/MaryamJaberi/Mafia-new/issues/14) | 14 h | L | claude | [Mafia-new#13](https://github.com/MaryamJaberi/Mafia-new/issues/13) | ⬜ |
| `M2.2` [Add a JSON export script and a round-trip test](https://github.com/MaryamJaberi/Mafia-new/issues/15) | 6 h | M | claude | [Mafia-new#14](https://github.com/MaryamJaberi/Mafia-new/issues/14) | ⬜ |

### M3 — Static single-phone site only

_No server-only path is reachable in the UI, server code, tests and keys are retired, the static build works offline, and only fa and en are offered (success criteria 5 and 6)._ · effort 36 h

| Task | Effort | Size | Owner | Depends on | State |
|---|---:|:-:|:-:|---|:-:|
| `M3.1` [Approve the file list for retiring server mode and clean up cloud keys](https://github.com/MaryamJaberi/Mafia-new/issues/16) | 2 h | S | maryam | — | ⬜ |
| `M3.2` [Remove or disable server-only UI paths](https://github.com/MaryamJaberi/Mafia-new/issues/17) | 14 h | L | claude | [Mafia-new#13](https://github.com/MaryamJaberi/Mafia-new/issues/13), [Mafia-new#16](https://github.com/MaryamJaberi/Mafia-new/issues/16) | ⬜ |
| `M3.3` [Retire server code, its tests and keys from the build](https://github.com/MaryamJaberi/Mafia-new/issues/18) | 8 h | M | claude | [Mafia-new#17](https://github.com/MaryamJaberi/Mafia-new/issues/17) | ⬜ |
| `M3.4` [Make the static build work offline](https://github.com/MaryamJaberi/Mafia-new/issues/19) | 6 h | M | claude | [Mafia-new#11](https://github.com/MaryamJaberi/Mafia-new/issues/11) | ⬜ |
| `M3.5` [Hide Arabic and Turkish from the UI and stop maintaining them](https://github.com/MaryamJaberi/Mafia-new/issues/20) | 6 h | M | claude | [Mafia-new#11](https://github.com/MaryamJaberi/Mafia-new/issues/11) | ⬜ |

### M4 — Proof on the live site

_A full game of a built-in scenario has been played on the live static site on a phone, offline, at 390 px width._ · effort 2 h

| Task | Effort | Size | Owner | Depends on | State |
|---|---:|:-:|:-:|---|:-:|
| `M4.1` [Play one full game on the live site on a phone, offline](https://github.com/MaryamJaberi/Mafia-new/issues/21) | 2 h | S | maryam | [Mafia-new#15](https://github.com/MaryamJaberi/Mafia-new/issues/15), [Mafia-new#18](https://github.com/MaryamJaberi/Mafia-new/issues/18), [Mafia-new#19](https://github.com/MaryamJaberi/Mafia-new/issues/19), [Mafia-new#20](https://github.com/MaryamJaberi/Mafia-new/issues/20) | ⬜ |

