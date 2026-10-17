# Technical Overview

Evidence-based audit of `volleyball_scoreboard` at commit `350eb76` (branch `main`).

This document is the **architectural record and audit**. It is not the operator guide: run modes, the
keyboard tables, the API reference, configuration, script usage and troubleshooting are documented in
[`README.md`](./README.md), and database folder usage is documented in
[`database/README.md`](./database/README.md). Where those files already cover a topic in detail, this
document links to them instead of restating them.

Rules applied throughout:

- Every number, path, symbol, endpoint, table and behaviour below was read from the source at the
  commit named above. All paths are relative to the repository root.
- Anything that could not be established from the code or from git history is listed in
  [What Could Not Be Verified From The Codebase](#what-could-not-be-verified-from-the-codebase) and
  is never asserted elsewhere.
- The system is **one deployable service**. There are no microservices, no second service, no message
  queue and no cache.
- There is **no authentication, authorization or encryption of any kind**. See
  [Authentication and Authorization](#authentication-and-authorization).

---

## Project Purpose

A LAN-only live volleyball scoreboard. One laptop acts as the operator console; a second screen (a TV
or projector) shows a read-only audience display. The two are separated by URL — `/control` and
`/view` — and by code path, not by credentials.

The system is designed to run with **no internet dependency**: fonts, icons, logos and sounds are
served from the same origin, and every network path is same-origin on the local network. The frontend
copy states this explicitly in `frontend/src/features/setup/components/SetupView.tsx:54`
(`LAN COURT NETWORK • NO INTERNET REQUIRED`).

What it does, in one paragraph: an operator picks two of five seeded teams and a match format, then
drives scoring (points, point removal, timeouts, side swap, undo, set breaks, end/abort) from the
console. Every state change is written through the HTTP API to a local SQLite file and pushed to all
connected displays over a one-way WebSocket, with a 3-second HTTP polling fallback on the display
side. Sounds are resolved from match-state transitions and can be replaced at runtime by uploading
files.

What the repository does **not** contain: no user accounts, no roles, no scheduling, no reporting or
history browser, no live-streaming integration, no internet-facing deployment configuration.

## Main Features

24 discrete frontend capabilities, each traceable to the file that implements it.

| # | Capability | Implementation |
|---|---|---|
| 1 | Two-sided team selection with a duplicate-team guard | `frontend/src/features/setup/components/SetupView.tsx:20,114-115` |
| 2 | Match-rules dialog: best-of-3 or best-of-5, timeouts per set 0–3 | `frontend/src/features/setup/components/MatchRulesDialog.tsx:50,56`, `frontend/src/features/setup/components/ConfigChoice.tsx` |
| 3 | Live scoring with per-side `+POINT` | `frontend/src/features/control/pages/LiveControl.tsx`, `frontend/src/features/control/components/ScorePanel.tsx` |
| 4 | Keyboard shortcuts (7 bindings) | `frontend/src/features/control/hooks/useControlKeyboard.ts:12-24` |
| 5 | Timeout call / end / remaining counter | `frontend/src/features/control/components/TeamActionsDialog.tsx`, `frontend/src/features/control/pages/LiveControl.tsx:201,205` |
| 6 | Undo | `frontend/src/features/control/pages/LiveControl.tsx:231`, `frontend/src/features/control/hooks/useControlKeyboard.ts:20` |
| 7 | Side swapping | `frontend/src/features/control/pages/LiveControl.tsx:230`, `frontend/src/features/control/hooks/useControlKeyboard.ts:21` |
| 8 | Set-break flow (`START SET N`) | `frontend/src/features/control/pages/LiveControl.tsx:195-199` |
| 9 | TV / audience display | `frontend/src/features/view/pages/ViewDisplay.tsx`, `frontend/src/features/view/components/TvMatchDisplay.tsx` |
| 10 | Curtain intro overlay, reduced-motion aware | `frontend/src/features/view/components/CurtainIntro.tsx:9-12,27` |
| 11 | Set table on TV, set history on console | `frontend/src/features/view/components/TvSetTable.tsx`, `frontend/src/features/control/pages/LiveControl.tsx:180-187` |
| 12 | Fullscreen toggle | `frontend/src/application/hooks/useFullscreen.ts` |
| 13 | Light/dark theme toggle | `frontend/src/features/theme/` |
| 14 | Responsive layout: 40 `@media` blocks in 15 CSS files, 9 width breakpoints, 1 height query, 6 `prefers-reduced-motion` blocks | `frontend/src/styles/` and the feature `styles/` folders |
| 15 | Sound upload / preview / enable / reset | `frontend/src/features/control/components/SoundSettingsDialog.tsx`, `frontend/src/features/audio/services/sound.api.ts` |
| 16 | Resource preloading (fonts, logos, media readiness) | `frontend/src/infrastructure/assets/resource-preloader.ts` |
| 17 | Per-role mute (controller / TV) plus a global SFX kill switch | `frontend/src/features/audio/services/storage.ts:1-7` |
| 18 | Horn: hold-button and `H` key, oscillator fallback | `frontend/src/features/audio/services/horn.ts:27-48`, `frontend/src/features/control/components/HornButton.tsx` |
| 19 | Match animation orchestration across 10 event types | `frontend/src/features/match/hooks/useMatchAnimation.ts:4-14` |
| 20 | Match sound orchestration by state diff | `frontend/src/features/match/hooks/useMatchSounds.ts`, `frontend/src/features/audio/services/resolver.ts` |
| 21 | Polling fallback at a 3000 ms interval | `frontend/src/features/view/hooks/useActiveMatchPolling.ts:36` |
| 22 | WebSocket live sync with automatic reconnect | `frontend/src/features/match/hooks/useLiveMatch.ts` (151 lines) |
| 23 | Error toast with 5000 ms auto-dismiss | `frontend/src/features/control/pages/LiveControl.tsx:73,247-252` |
| 24 | Connection-status indicator | `frontend/src/components/brand/Header.tsx:8`, `frontend/src/features/view/components/TvWaitingScreen.tsx:15-17` |

### Renderable surfaces

10 renderable surfaces: 1 pre-React boot screen, 6 full React surfaces, 3 modal dialogs.

| Surface | File |
|---|---|
| Boot screen (pre-React) | `frontend/index.html:21` |
| Console loading screen | `frontend/src/app/ControlApp.tsx:26` |
| Setup / team selection | `frontend/src/features/setup/components/SetupView.tsx` |
| Live control console | `frontend/src/features/control/pages/LiveControl.tsx` |
| TV waiting screen | `frontend/src/features/view/components/TvWaitingScreen.tsx` |
| TV match display | `frontend/src/features/view/components/TvMatchDisplay.tsx` |
| TV curtain intro overlay | `frontend/src/features/view/components/CurtainIntro.tsx` |
| Match-rules dialog | `frontend/src/features/setup/components/MatchRulesDialog.tsx` |
| Team-actions dialog | `frontend/src/features/control/components/TeamActionsDialog.tsx` |
| Sound-settings dialog | `frontend/src/features/control/components/SoundSettingsDialog.tsx` |

### Scoring rules as implemented

Implemented in `shared/src/domain/logic/scoring.ts`, with **no upper score cap**.

| Rule | Value | Evidence |
|---|---|---|
| `bestOf` coercion | 3 unless exactly 5 | `shared/src/domain/entities/types.ts:34` |
| Best-of-3 set targets | 25 / 25 / 25 | `shared/src/domain/entities/types.ts:35-43` |
| Best-of-5 set targets | 25 / 25 / 25 / 25 / 15 | `shared/src/domain/entities/types.ts:44-50`, `shared/src/domain/logic/scoring.ts:55` |
| Win margin | 2, uncapped (27–25 is legal) | `shared/src/domain/logic/scoring.ts:56` |
| Sets needed to win | `Math.ceil(bestOf / 2)` → 2 or 3 | `shared/src/domain/logic/scoring.ts:60` |
| Timeouts per team per set | 2 by default | `shared/src/domain/entities/types.ts:30` (`DEFAULT_MATCH_CONFIG.timeoutsPerSet`) |
| Timeout reset | remaining counters reset only on `NEXT_SET` | `shared/src/domain/logic/scoring.ts:121` |
| `UNDO` | throws `'Undo is handled by the persistence layer'` in the domain | `shared/src/domain/logic/scoring.ts:88` |
| Unknown action | throws `'Unsupported match action'` | `shared/src/domain/logic/scoring.ts:176` |

There is **no `TIMEOUTS_PER_SET` constant** in the repository; the default lives in
`DEFAULT_MATCH_CONFIG`. The dialog UI offers 0–3 timeouts per set
(`frontend/src/features/setup/components/MatchRulesDialog.tsx:56`) while `validateMatchConfig` accepts
any integer 0–10 (`shared/src/domain/entities/types.ts:60`).

`REMATCH` is fully implemented in the domain (`shared/src/domain/logic/scoring.ts:133-137`) and
referenced by the backend controller
(`backend/src/interface-adapters/controllers/match.controller.ts:55`), but the string `REMATCH`
appears in **zero** files under `frontend/src` — there is no rematch UI.

## Technologies and Frameworks

Version ranges exactly as declared in the workspace `package.json` files.

| Area | Dependency | Declared range |
|---|---|---|
| Runtime | Node.js | 24+ required (`scripts/checks/node.js:13`); image is `node:24-bookworm` (`Dockerfile:1`) |
| Runtime | npm | 10+ required (`scripts/checks/node.js:32`) |
| Monorepo | npm workspaces | `shared`, `backend`, `frontend` (`package.json:4-8`) |
| Backend | `fastify` | `^5.2.1` |
| Backend | `@fastify/websocket` | `^11.0.2` |
| Backend | `@fastify/static` | `^8.0.3` |
| Backend | `@fastify/multipart` | `^9.4.0` |
| Backend | `dotenv` | `^16.6.1` |
| Backend dev | `typescript`, `tsx`, `@types/node` | `^5.7.2`, `^4.19.2`, `^22.10.2` |
| Frontend | `react`, `react-dom` | `^19.0.0` |
| Frontend dev | `vite`, `@vitejs/plugin-react` | `^6.0.5`, `^4.3.4` |
| Frontend dev | `tailwindcss`, `postcss`, `autoprefixer` | `^3.4.17`, `^8.4.49`, `^10.4.20` |
| Frontend dev | `typescript` | `^5.7.2` |
| Shared dev | `vitest`, `typescript`, `@types/node` | `^2.1.8`, `^5.7.2`, `^22.10.2` |
| Persistence | `node:sqlite` (`DatabaseSync`) | Node built-in, no package |
| Root dev | `concurrently` | `^9.1.2` (`package.json:20`) — declared but **referenced by no script** and by no file under `scripts/` |

All three workspaces are `private: true`, version `1.0.0`, and declare `"type": "module"` (ESM). The
root package is private. `@volley/shared` has **no runtime dependencies**.

Resolved versions in the current `node_modules`: Vite 6.4.3, Vitest 2.1.9, React 19.3.0, Fastify
5.12.4, Tailwind CSS 3.4.19.

### Tailwind CSS — accurate description

Tailwind is installed and wired through `frontend/postcss.config.js`
(`{ plugins: { tailwindcss: {}, autoprefixer: {} } }`), and `frontend/tailwind.config.js` declares
`content: ['./index.html', './src/**/*.{ts,tsx}']`. However:

- The **only** Tailwind directives anywhere in the repository are the three lines at
  `frontend/src/styles/base.css:1-3`:
  `@tailwind base;` `@tailwind components;` `@tailwind utilities;`
- There are **zero** `@apply` directives and **zero** `@layer` directives in the repository.
- No `className` in the app uses a Tailwind utility class. Every class is a hand-written name defined
  in the 25 CSS files under `frontend/src/styles/` and the feature `styles/` folders.

Tailwind's actual contribution here is its **preflight/reset** plus the autoprefixer pipeline. There
is no utility-class styling and no `@apply`-composed design system in this project. Describing the
styling as "Tailwind-based" would be inaccurate.

### Deliberately absent libraries

No ORM, no query builder, no migration framework, no third-party state-management library, no
data-fetching library (no Redux, Zustand, React Query or SWR), no routing library, no auth library,
no queue, no cache, no test-coverage, lint or formatting tooling.

## System Architecture

### Repository and size

| Metric | Value |
|---|---|
| Repository | `volleyball_scoreboard` |
| Remote | `https://github.com/alduanemirasol/volleyball_scoreboard.git` |
| Branch / HEAD | `main` / `350eb76` |
| Commits | 208, spanning 2026-09-12 to 2026-09-27 |
| Distinct authors | 1 |
| TypeScript/JavaScript source files | 99 |
| Total lines | 5,564 (5,032 non-blank) |

Per-area source counts (`.ts`, `.tsx`, `.js` only; the 25 CSS files under `frontend/src` are not part
of the 99-file count):

| Area | Files | Lines | Non-blank lines |
|---|---|---|---|
| `frontend/src` | 54 | 2,876 | 2,620 |
| └ `frontend/src/features` | 40 | 2,573 | 2,341 |
| `backend/src` | 22 | 671 | 599 |
| `shared/src` | 4 | 337 | 310 |
| `scripts` (CommonJS) | 15 | 1,099 | 986 |
| `shared/tests` | 1 | 352 | 328 |
| `backend/tests` | 3 | 229 | 189 |
| **Total** | **99** | **5,564** | **5,032** |

### Architecture diagram

```text
                 ┌───────────────────────────────────────────────────────────────┐
                 │  One Fastify process, one port (default 3000), bind 0.0.0.0    │
                 │  backend/src/app.ts:13-29   backend/src/server.ts:5-7           │
                 └───────────────────────────────────────────────────────────────┘
                                             │
     ┌───────────────────────────────────────┼───────────────────────────────────────┐
     │                                       │                                       │
  HTTP (13 REST)                   WebSocket (1 route)                    Static + SPA
     │                            backend/src/app.ts:25                     (3 conditional
     │                                  GET /ws, one-way                     mounts + fallback)
     │                                                                          │
 ┌───┴────────────────────┐  ┌────────────────────────┐  ┌───────────────────┴──────────────┐
 │ controllers/           │  │ interface-adapters/    │  │ /logos/         -> frontend/public│
 │  team / network /      │─▶│  websocket/handler.ts  │  │        or frontend/dist/logos    │
 │  match / sound         │  │  websocket/broadcast.ts│  │ /sounds/custom/ -> database/sounds│
 │  (4 files)             │  │  http/errors.ts        │  │ /              -> frontend/dist  │
 └───────────┬────────────┘  └───────────┬────────────┘  └──────────────────────────────────┘
             │                           │
             ▼                           │
 ┌───────────────────────────────────────────────────────────────────────────────────────┐
 │ application/services/                                                                  │
 │   match.service.ts  (score, snapshot undo, abort)   sound.service.ts  (upload, reset,  │
 │                                                       enable, path-traversal guard)      │
 └──────────────────────────────────┬────────────────────────────────────────────────────┘
                                    ▼
 ┌───────────────────────────────────────────────────────────────────────────────────────┐
 │ infrastructure/                                                                        │
 │   database/connection.ts (node:sqlite, WAL)                                            │
 │   persistence/match.repository.ts   persistence/team.repository.ts                      │
 │   network/network.ts (LAN address selection)                                            │
 └──────────────────────────────────┬────────────────────────────────────────────────────┘
                                    ▼
                  ┌──────────────────────────────────────────┐
                  │  @volley/shared  (shared/src/index.ts)     │
                  │  domain/entities/types.ts   (types, config)│
                  │  domain/logic/scoring.ts    (11 actions)   │
                  │  domain/seed/teams.ts       (5 teams)      │
                  │  21 exported symbols                       │
                  └───────────────────┬──────────────────────┘
                                      │ imported by both tiers
                                      ▼
                  ┌──────────────────────────────────────────┐
                  │  frontend/dist  (React 19 SPA)            │
                  │   /control  operator console (all writes) │
                  │   /view      audience display (read-only)│
                  └──────────────────────────────────────────┘

Browser wiring:  React SPA ──fetch()──▶ same-origin /api/*      (13 REST endpoints)
                 │        └──WebSocket──▶ same-origin /ws     (server -> client only)
                 └── 3000 ms polling fallback: GET /api/matches/display  (view route only)
```

### Deployment model

**A single deployable service.** One Fastify process on one port serves the API, the WebSocket, the
built frontend, and the logo/sound static assets. There is no dev proxy and no separate frontend dev
server:

- `frontend/vite.config.ts` is 6 lines and contains only `plugins: [react()]` — no `server`,
  `preview` or `proxy` block.
- `frontend/package.json:7` `dev` script is `vite build --watch`, i.e. a rebuild watcher, not a dev
  server.
- Root `dev` (`package.json:10`) = build `shared` → build `frontend` → `tsx watch src/server.ts` in
  `backend` (`backend/package.json:7`), on the default port 3000 from
  `backend/src/config/env.ts:9`.

### Backend layering

6 top-level directories under `backend/src`, plus root `app.ts` and `server.ts`.

| Layer | Contents |
|---|---|
| `backend/src/domain/` | `hydrate.ts` only |
| `backend/src/application/services/` | `match.service.ts`, `sound.service.ts` |
| `backend/src/infrastructure/` | `database/connection.ts`, `persistence/match.repository.ts`, `persistence/team.repository.ts`, `network/network.ts` |
| `backend/src/interface-adapters/` | `controllers/` (4 files), `http/errors.ts`, `plugins/static.ts`, `plugins/websocket.ts`, `presenters/mappers.ts`, `websocket/handler.ts`, `websocket/broadcast.ts` |
| `backend/src/composition/` | `composition.ts`, `scoreboard-db.ts` |
| `backend/src/config/` | `env.ts` |

Honest caveat: the on-disk dependency graph is **not** strictly inward-facing.
`backend/src/application/services/match.service.ts:3-4` imports directly from
`backend/src/infrastructure/persistence/` , and
`backend/src/infrastructure/persistence/match.repository.ts:3` imports from `backend/src/domain/`.
The layering is a directory convention, not an enforced boundary.

### Frontend organization

Feature-sliced / vertical-slice. Root folders under `frontend/src`: `app/` (composition root:
`App.tsx`, `ControlApp.tsx`), `application/hooks/` (only `useFullscreen.ts`), `components/`
(`brand/`, `ui/`), `config/router.ts`, `features/`, `infrastructure/` (`api/api.client.ts`,
`assets/resource-preloader.ts`), `styles/`.

Exactly **6 feature slices**: `audio`, `control`, `match`, `setup`, `theme`, `view`. Each owns
`components/`, `hooks/`, `services/`, `pages/` and `styles/` as needed. Barrel (`index.ts`) files
exist for only 4 of the 6: `frontend/src/components/brand/index.ts`,
`frontend/src/features/audio/index.ts`, `frontend/src/features/match/index.ts`,
`frontend/src/features/theme/index.ts`.

State lives in `useState` in `frontend/src/app/ControlApp.tsx` and
`frontend/src/features/view/pages/ViewDisplay.tsx`. Writes flow child → parent callback. There is no
third-party state container.

### Routing

There is no routing library. `frontend/src/config/router.ts` is a single predicate,
`pathname.startsWith('/view')`, and `frontend/src/app/App.tsx:6` branches once: `/view*` renders
`ViewDisplay`, everything else renders `ControlApp`. `ControlApp` chooses Setup vs Live from match
state, not from the path (`frontend/src/app/ControlApp.tsx:31-38`). There is no `popstate` or
`hashchange` listener and no History API use, so switching between controller and TV is a full page
load.

### Shared domain package

`shared/src/index.ts` re-exports exactly 3 modules and exposes **21 named symbols**.

| Export | Source | Notes |
|---|---|---|
| `MatchStatus` | `shared/src/domain/entities/types.ts:1` | `'setup' \| 'live' \| 'set-break' \| 'completed'` (4) |
| `MatchEndReason` | `shared/src/domain/entities/types.ts:2` | `'winner' \| 'manual' \| 'aborted'` (3) |
| `MatchAction` | `shared/src/domain/entities/types.ts:83-94` | exactly 11 members |
| `SOUND_EVENT_IDS` | `shared/src/domain/entities/types.ts:123-127` | exactly 11 ids |
| `TEAM_SEED` | `shared/src/domain/seed/teams.ts:3-9` | exactly 5 teams |

The 11 `MatchAction` members: `START_MATCH`, `POINT`, `REMOVE_POINT`, `UNDO`, `START_TIMEOUT`,
`END_TIMEOUT`, `SWAP_SIDES`, `NEXT_SET`, `RESET_MATCH`, `REMATCH`, `END_MATCH`. There is **no rematch
UI** — see [Main Features](#main-features).

The 11 `SOUND_EVENT_IDS`: `point`, `timeout-start`, `timeout-end`, `set-win`, `match-win`,
`match-start`, `next-set`, `undo`, `curtain-open`, `curtain-close`, `horn`.

The 5 seeded teams, each mapping 1:1 to a PNG in `frontend/public/logos/teams/`:

| `id` | `name` | Logo file |
|---|---|---|
| `faculty-and-ssg` | FACULTY & SSG | `frontend/public/logos/teams/faculty_and_ssg.png` |
| `palagsing` | PALAGSING | `frontend/public/logos/teams/palagsing.png` |
| `sakol` | SAKOL | `frontend/public/logos/teams/sakol.png` |
| `tumpi` | TUMPI | `frontend/public/logos/teams/tumpi.png` |
| `kugay` | KUGAY | `frontend/public/logos/teams/kugay.png` |

There are 2 event logos: `frontend/public/logos/events/ctu.png` and
`frontend/public/logos/events/daugsaulog.png`. The curtain intro renders the latter with the text
`Daug-Saulog 2026`
(`frontend/src/features/view/components/CurtainIntro.tsx:63-67`). What that branding denotes is not
stated anywhere in the repository — see
[What Could Not Be Verified](#what-could-not-be-verified-from-the-codebase).

## Frontend

| Property | Value | Evidence |
|---|---|---|
| Framework | React 19 with `StrictMode` | `frontend/src/main.tsx:22-24` |
| Build | Vite 6 (`tsc -b && vite build`) | `frontend/package.json:8` |
| Language | TypeScript, `strict` | `frontend/tsconfig.json` |
| Runtime state | `useState` only | `frontend/src/app/ControlApp.tsx`, `frontend/src/features/view/pages/ViewDisplay.tsx` |
| Styling | 25 hand-written CSS files | `frontend/src/styles/` and the feature `styles/` folders |
| Bootstrap gate | preloads fonts/logos/sounds, capped at 3000 ms | `frontend/src/main.tsx:11-21` |
| Theme bootstrap | inline script applies stored theme before React mounts | `frontend/index.html:8-17` |
| Client transport | 9-line `fetch` wrapper | `frontend/src/infrastructure/api/api.client.ts` |
| Tests | none | `frontend/package.json` has no `test` script |

### Transport

`frontend/src/infrastructure/api/api.client.ts` is 9 lines: a thin `fetch` wrapper with **no base
URL, no timeout, no abort, no retry and no interceptors**. It sets `Content-Type: application/json`
unless the body is `FormData`, calls `response.json()` unconditionally, and throws
`new Error(data.error ?? 'Request failed')` on a non-OK status.

`frontend/src/features/match/services/match.api.ts` exports 9 functions covering the team and match
endpoints. `frontend/src/features/audio/services/sound.api.ts` covers the 4 sound endpoints. Two of
the 13 REST endpoints have **no frontend caller**: `GET /api/matches/:id` and
`GET /api/network-info`.

### Styling facts

- 25 CSS files under `frontend/src`.
- 40 `@media` blocks across 15 of those files.
- 9 distinct width breakpoints: 430, 520, 700, 701, 800, 900, 1100, 1101, 1920 px.
- 1 height query: `(min-width: 701px) and (max-height: 760px)`.
- 6 `prefers-reduced-motion: reduce` blocks.
- 14 `@font-face` rules in `frontend/src/styles/tokens.css:2-99` resolving to **13** committed TTF
  files in `frontend/public/fonts/`. Oswald weights 700 and 900 both point at
  `frontend/public/fonts/Oswald-Bold.ttf` (`frontend/src/styles/tokens.css:93-98`). All font URLs are
  absolute `/fonts/*.ttf`, so fonts work with no internet.
- 25 Material-SVG path strings are inlined in `frontend/src/components/ui/AppIcon.tsx`, while the 25
  corresponding `.svg` files sit unreferenced in `frontend/public/icons/`.

## Backend

| Property | Value | Evidence |
|---|---|---|
| Framework | Fastify 5, `Fastify({ logger: false })` | `backend/src/app.ts:15` |
| Language / runtime | TypeScript compiled to ESM, run by `node dist/server.js` | `backend/package.json:9` |
| Modules | 22 files, 599 non-blank lines | `backend/src` |
| Configuration | `PORT` (3000), `HOST` (`0.0.0.0`), `DATABASE_PATH` | `backend/src/config/env.ts:9,10,16` |
| Env loading | `dotenv` reads `<repoRoot>/.env` | `backend/src/config/env.ts:7` |
| Boot | `app.listen({ port, host })`, no TLS options | `backend/src/server.ts:7` |
| Shutdown | `SIGINT`/`SIGTERM` close the DB and exit 0 | `backend/src/server.ts:11-12` |
| LAN address detection | scores IPv4 interfaces, prefers RFC1918, penalises virtual adapters | `backend/src/infrastructure/network/network.ts` |

`backend/src/config/env.ts` is the only reader of environment variables in the backend. `NODE_ENV` is
set by `docker-compose.yml:8` and by `scripts/tasks/start.js`, but is **never read anywhere** under
`backend/` — static frontend serving is unconditional whenever `frontend/dist` exists
(`backend/src/interface-adapters/plugins/static.ts:9`).

### Route registration

`buildApp` (`backend/src/app.ts:13-29`) registers, in order: `@fastify/websocket`, a **global**
`@fastify/multipart` with `limits: { fileSize: 5 * 1024 * 1024 }`, the four route groups, the `/ws`
route, then static mounts.

## Database

Engine: `node:sqlite` `DatabaseSync`, opened in
`backend/src/infrastructure/database/connection.ts:8`. **No ORM, no query builder, no migration
framework.**

| Property | Value |
|---|---|
| Default file | `database/scoreboard.db` (`backend/src/config/env.ts:16`) |
| Docker path | `/app/database/scoreboard.db` (`docker-compose.yml:11`) |
| Tables | 4, all created with `CREATE TABLE IF NOT EXISTS` (`backend/src/infrastructure/database/connection.ts:11-36`) |
| Explicit indexes | 0 (only implicit `sqlite_autoindex_*` from `PRIMARY KEY` / `UNIQUE`) |
| Pragmas | 1: `PRAGMA journal_mode = WAL` (`backend/src/infrastructure/database/connection.ts:9`) |
| Foreign keys | none declared; `PRAGMA foreign_keys` is never enabled |
| Uploaded files | `database/sounds/`, derived from the database directory (`backend/src/config/env.ts:17`) |
| Served at | `/sounds/custom/:filename` (`backend/src/interface-adapters/plugins/static.ts:8`) |

### Table definitions

| Table | Columns |
|---|---|
| `teams` | `id TEXT PRIMARY KEY`, `name TEXT NOT NULL`, `logo TEXT NOT NULL` |
| `matches` | `id TEXT PRIMARY KEY`, `team_a_id TEXT NOT NULL`, `team_b_id TEXT NOT NULL`, `state_json TEXT NOT NULL`, `undo_json TEXT NOT NULL`, `created_at TEXT NOT NULL`, `completed_at TEXT` |
| `match_events` | `id INTEGER PRIMARY KEY AUTOINCREMENT`, `match_id TEXT NOT NULL`, `action_type TEXT NOT NULL`, `payload_json TEXT NOT NULL`, `created_at TEXT NOT NULL` |
| `sound_effects` | `id TEXT PRIMARY KEY`, `filename TEXT`, `original_name TEXT`, `mime_type TEXT`, `size INTEGER`, `enabled INTEGER NOT NULL DEFAULT 1`, `updated_at TEXT NOT NULL` |

### Seeding

All 5 teams are inserted at every boot by an **UPSERT that overwrites**
(`backend/src/infrastructure/database/connection.ts:38-39`):

```sql
INSERT INTO teams (id, name, logo) VALUES (@id, @name, @logo)
ON CONFLICT(id) DO UPDATE SET name = excluded.name, logo = excluded.logo
```

This is not `INSERT OR IGNORE`. A follow-up statement
(`backend/src/infrastructure/database/connection.ts:40`) rewrites legacy single-level logo paths to
`/logos/teams/...`.

### Undo

Undo is **snapshot-based**. `MatchService.saveAction` appends the previous state to the `undo_json`
array and writes `state_json` + `undo_json` together
(`backend/src/application/services/match.service.ts:29-33`). `MatchService.undo` pops the last
snapshot, restores it with `version` incremented and `completed_at` reset
(`backend/src/application/services/match.service.ts:38-49`). The domain refuses to handle `UNDO` at
all (`shared/src/domain/logic/scoring.ts:88`).

### Uploaded sound files

Files are written to `database/sounds/` with **server-generated** names of the form
`<soundId>-<uuid><ext>` (`backend/src/application/services/sound.service.ts:47-48`). The
client-supplied filename is stored only as the `original_name` metadata column.

### Observed runtime condition: schema drift in the local database file

This is an observed condition, **not** a designed feature.

The local, untracked `database/scoreboard.db` does not match the schema in
`backend/src/infrastructure/database/connection.ts`. Read from a copy of that file:

- Its `matches` table contains an extra column `display_token TEXT UNIQUE NOT NULL`, which appears in
  **no tracked source file**.
- It has **no `sound_effects` table at all**.
- It currently holds 4 rows in `teams` (the seed has 5), 2 rows in `matches` and 135 rows in
  `match_events`. This is working-copy state, not a record of real-world use.

Because bootstrap uses only `CREATE TABLE IF NOT EXISTS`, an existing table is never altered and
`sound_effects` is never added to a pre-existing file. Consequence: the sound upload, reset and
enable endpoints will fail against that particular database file until it is deleted or migrated.
Note also that `database/scoreboard.db` is gitignored — only `database/.gitkeep` and
`database/README.md` are tracked — so this file is local state, not committed state.

## APIs and Integrations

**13 REST endpoints**, **1 WebSocket route**, **3 conditional static mounts**, **1 SPA not-found
handler**.

### REST endpoints (13)

| # | Method + path | Purpose | Evidence |
|---|---|---|---|
| 1 | `GET /api/teams` | list teams | `backend/src/interface-adapters/controllers/team.controller.ts:5` |
| 2 | `GET /api/network-info` | `{ host, port, controlUrl }` | `backend/src/interface-adapters/controllers/network.controller.ts:6` |
| 3 | `GET /api/matches/active` | latest non-completed match | `backend/src/interface-adapters/controllers/match.controller.ts:18` |
| 4 | `GET /api/matches/display` | latest displayable match | `backend/src/interface-adapters/controllers/match.controller.ts:23` |
| 5 | `GET /api/matches/:id` | one match by id | `backend/src/interface-adapters/controllers/match.controller.ts:28` |
| 6 | `POST /api/matches` | create match (201) | `backend/src/interface-adapters/controllers/match.controller.ts:34` |
| 7 | `POST /api/matches/:id/actions` | apply one `MatchAction` | `backend/src/interface-adapters/controllers/match.controller.ts:46` |
| 8 | `POST /api/matches/:id/abort` | abort match | `backend/src/interface-adapters/controllers/match.controller.ts:79` |
| 9 | `DELETE /api/matches/:id` | abort match (same handler) | `backend/src/interface-adapters/controllers/match.controller.ts:75` |
| 10 | `GET /api/sounds` | list sound config | `backend/src/interface-adapters/controllers/sound.controller.ts:9` |
| 11 | `POST /api/sounds/:soundId` | multipart upload | `backend/src/interface-adapters/controllers/sound.controller.ts:11` |
| 12 | `PATCH /api/sounds/:soundId` | enable/disable | `backend/src/interface-adapters/controllers/sound.controller.ts:30` |
| 13 | `DELETE /api/sounds/:soundId` | reset to default | `backend/src/interface-adapters/controllers/sound.controller.ts:22` |

Request and response examples for every route are in
[`README.md`](./README.md#api-reference).

### Response shaping and error shape

- Every match response is wrapped by `publicMatch(record)`, which appends `displayUrl` pointing at
  `/view` on the LAN address (`backend/src/interface-adapters/presenters/mappers.ts:6`).
- Error responses are always `{ error: string }` (`backend/src/interface-adapters/http/errors.ts:4`).
- HTTP status codes used anywhere in the backend: **201, 400, 404** and nothing else
  (`backend/src/interface-adapters/controllers/match.controller.ts:30,40,49,65`,
  `backend/src/interface-adapters/controllers/sound.controller.ts:14,33`,
  `backend/src/interface-adapters/plugins/static.ts:13`).

### Static mounts and SPA fallback

Each mount is conditional on its directory existing
(`backend/src/interface-adapters/plugins/static.ts:7-15`):

| Prefix | Root |
|---|---|
| `/logos/` | `frontend/public/logos` if present, else `frontend/dist/logos` |
| `/sounds/custom/` | `database/sounds/` |
| `/` | `frontend/dist` |

When `frontend/dist` exists, a not-found handler serves `index.html` for any `GET` whose URL does not
start with `/api` or `/ws`; everything else returns 404 `{ error: 'Not found' }`.

### Integrations

**There are no third-party integrations.** No external APIs, no OAuth providers, no analytics, no
error-reporting service, no email, no external database, no message queue. The only outbound network
activity is the browser fetching same-origin assets from the Fastify process. This is an offline,
LAN-only tool; nothing in the dependency list contacts a remote service.

## Authentication and Authorization

Every item in this section is **verified absent**.

| Control | Status | Evidence of absence |
|---|---|---|
| Authentication | **Absent** | no auth plugin in `backend/package.json`; zero `onRequest` / `preHandler` / `preValidation` / `addHook` calls anywhere in `backend/src` |
| Authorization / roles | **Absent** | all 14 routes (13 REST + 1 WebSocket) are open to any client that can reach the port |
| Sessions / cookies | **Absent** | zero matches for `session` or `cookie` in `backend/src` |
| JWT / bearer tokens / API keys | **Absent** | zero matches for `jwt`, `bearer`, `authorization`, `token` in `backend/src` |
| CORS | **Absent** | no `@fastify/cors` dependency and no `Access-Control-*` logic; the app is same-origin only |
| Rate limiting | **Absent** | no rate-limit dependency or middleware |
| HTTPS / TLS | **Absent** | `app.listen({ port, host })` with no TLS options (`backend/src/server.ts:7`); default bind is `0.0.0.0` |
| Security headers | **Absent** | no CSP or other security-header plugin; `trustProxy` is not set |
| User accounts | **Absent** | there are no accounts, therefore no user roles |

Consequence, stated plainly: **any device on the same LAN can create matches, score, abort, and upload
or delete sound files.** This is a deliberate trade-off for an offline single-operator event tool, but
it must not be described as secured. The operator's only protection is network isolation.

There are no user roles to document. The two client surfaces — `/control` (operator) and `/view`
(audience) — are separated by URL and by code path, not by authentication: `/view` renders a
read-only surface with no mutation UI, and `/control` owns all writes.

`MatchState.version` is a monotonic per-match counter with no authentication or authorisation attached
to it. It is a reconciliation aid, not a security control.

## Real-Time Communication

**One** WebSocket endpoint, **one** outbound message type, **zero** inbound message handlers.

| Property | Value | Evidence |
|---|---|---|
| Route | `GET /ws`, registered with `{ websocket: true }` | `backend/src/app.ts:25` |
| Inbound handlers | **0** — no `socket.on('message', …)` anywhere in `backend/src` | only `close` and `error` are registered (`backend/src/interface-adapters/websocket/broadcast.ts:10-11`) |
| Outbound message | `MATCH_STATE`, shaped `{ type: 'MATCH_STATE', match: { ...MatchRecord, displayUrl } }` | `backend/src/interface-adapters/websocket/handler.ts:17,22`, `backend/src/interface-adapters/websocket/broadcast.ts:26` |
| Direction | strictly one-way, server → client | every mutation goes through the HTTP API |
| Broadcast triggers | 3: match creation, action applied, match aborted | `backend/src/interface-adapters/controllers/match.controller.ts:39,52,56,68` |
| Fan-out | module-level `Set` of viewer sockets | `backend/src/interface-adapters/websocket/broadcast.ts:5` |

`sendToViewer` guards `readyState !== 1` and removes the socket from the set if `send` throws, so one
dead viewer cannot break the broadcast for the others
(`backend/src/interface-adapters/websocket/broadcast.ts:14-23`).

### Match selection

An optional `?matchId=` query filters to a single match; without it the client receives the latest
displayable match (`backend/src/interface-adapters/websocket/handler.ts:9-22`). A `matchId` that does
not exist results in `socket.close(1008, 'Match not found')`.

### Client

`frontend/src/features/match/hooks/useLiveMatch.ts` (151 lines):

- URL is `ws://` or `wss://` chosen from `window.location.protocol`, host is `window.location.host`,
  plus `?matchId=` only when a match is bound (`:50-52`). The controller passes its match; the TV
  passes `null` and opens bare `/ws` (`frontend/src/features/view/pages/ViewDisplay.tsx:33`).
- Reconnect uses exponential backoff with jitter:
  `Math.min(10000, 1000 * Math.pow(2, attempt) + Math.random() * 500)` — 1000 ms base, 10,000 ms
  ceiling, 0–500 ms additive jitter (`:31-32`).
- The attempt counter resets to 0 on socket `open` (`:58`), on the browser `online` event (`:98`) and
  on `visibilitychange` back to visible (`:120`).
- Unmount sets a manual-close flag that disables all reconnect scheduling, clears the timer, removes
  all three listeners (`online`, `offline`, `visibilitychange`) and closes the socket in a try/catch
  (`:136-149`).
- Stale-socket guards compare socket identity before handling `open`, `message` and `error`
  (`:54,57,64,76`).

Connection status comes **only** from socket `open` / `error` / `close` and the `offline` event.
`MatchState.version` is **not** a heartbeat.

### Polling fallback

`frontend/src/features/view/hooks/useActiveMatchPolling.ts`: `GET /api/matches/display` immediately
and then every 3000 ms (`:35-36`). It is always mounted on the TV, never conditional on disconnect.
Reconciliation is version-gated: adopt on `null`, on a different match id, or when the incoming
`state.version` is strictly greater (`:20-32`). The controller never polls.

## Docker and Deployment

### `Dockerfile` (18 lines)

`FROM node:24-bookworm` → `WORKDIR /app` → copy the 4 package manifests → `RUN npm ci` (for layer
caching) → `COPY shared backend frontend` → `RUN npm run build` → `CMD ["npm", "start"]`.

Absent from the Dockerfile: **no `EXPOSE`, no `ENV NODE_ENV`, no non-root `USER`, no `HEALTHCHECK`.**

### `docker-compose.yml` (14 lines)

One service named `scoreboard`: `image: volleyboard-scoreboard-app`, `build: .`, `ports: "3000:3000"`,
environment `NODE_ENV=production`, `PORT=3000`, `HOST=0.0.0.0`,
`DATABASE_PATH=/app/database/scoreboard.db`, `volumes: ./database:/app/database`,
`restart: unless-stopped`.

There is **no `env_file` key and no custom network**, which contradicts the comment in
`.dockerignore:25` that says secrets are "injected at runtime via env_file". This is a real
inconsistency between the comment and the compose file.

`.dockerignore` excludes `**/node_modules`, `**/dist`, `**/tests`, `**/*.test.ts`, `**/coverage`,
`**/database`, `scripts` and `launch.bat` — so **tests and the local tooling layer are not present in
the image**.

### `launch.bat` (14 lines)

A Windows wrapper that anchors the working directory to its own location (`pushd "%~dp0"`), delegates
to `node scripts\orchestrator.js %*`, propagates the exit code and pops the directory. It contains no
logic of its own.

### Local operations layer (`scripts/`)

15 hand-rolled CommonJS files, 986 non-blank lines:
`orchestrator.js`, `help.js`, `checks/{node,ports,database,workspaces}.js`,
`tasks/{build,start,kill}.js`, `utils/{args,colors,deps-state,git,kill,network}.js`.

| File | Lines | Role |
|---|---|---|
| `scripts/orchestrator.js` | 77 | runs preflight phases in order — requirements, ports, database, workspace files — aborting with exit 1 on failure, then optionally builds and starts |
| `scripts/checks/node.js` | 45 | requires Node major ≥ 24 and npm major ≥ 10 |
| `scripts/checks/ports.js` | 45 | probes the port, frees it via `scripts/utils/kill.js`, and **warns** rather than hard-failing |
| `scripts/checks/database.js` | 111 | asserts `database/`, `.gitkeep`, `README.md`; verifies via git that `.gitkeep` and `README.md` are tracked and that `scoreboard.db` is gitignored; performs a write probe with a temp file it deletes; checks free space with `fs.statfsSync`, warning below 100 MB |
| `scripts/utils/kill.js` | 189 | frees a TCP port on both platforms |
| `scripts/tasks/start.js` | 249 | spawns the built server detached, polls the port up to 10 s, opens the browser at `/control`, handles raw-mode keypresses, escalates `SIGTERM` to `SIGKILL` after 1500 ms |
| `scripts/utils/deps-state.js` | 70 | SHA-256 hashes the 5 package manifests into `node_modules/.deps-state` so `npm ci` reruns only when a manifest actually changed |

Cross-platform port freeing (`scripts/utils/kill.js`): Windows uses `netstat -ano` (`:28`) then
`taskkill /PID /F` (`:91`) with three PowerShell `Get-NetTCPConnection` fallbacks (`:49,57,65`); Unix
uses `lsof -ti tcp:<port>` (`:77`) then `fuser -k <port>/tcp` (`:155`).

### Root scripts

`dev` (build shared → build frontend → `tsx watch` backend), `build` (shared → backend → frontend),
`start` (`node dist/server.js`), `test`, `launch` (`node scripts/orchestrator.js`), `preflight`
(`node scripts/orchestrator.js --no-start --skip-build`), `kill`, `kill:3000`.

Operator-facing instructions for all of these are in
[`README.md`](./README.md#run-modes) and [`README.md`](./README.md#scripts).

### Build output

Measured on an executed `npm run build` at this commit:

| Metric | Value |
|---|---|
| Modules transformed (Vite 6.4.3) | 85 |
| `frontend/dist/assets/index-*.js` | 286.56 kB (88.08 kB gzipped) |
| `frontend/dist/assets/index-*.css` | 93.28 kB (16.91 kB gzipped) |
| Build time | 7.74 s |

The two artefact sizes are corroborated by the current build output:
`frontend/dist/assets/index-DUlGAeSm.js` = 286,561 bytes and
`frontend/dist/assets/index-DwDvdNXy.css` = 93,276 bytes.

### Known inconsistencies

1. **`.env.example` does not exist.** Both `.gitignore:39` and `.dockerignore:28` contain the negation
   `!.env.example`, but there is no `.env.example` in the working tree or in the git `HEAD` tree.
   `git log` shows it was added in commit `15744a0` and deleted in `e0180c4`.
2. **No build clean step.** `tsc -p` does not clean `outDir`, so `shared/dist` currently retains stale
   pre-refactor artifacts (`shared/dist/scoring.js`, `shared/dist/types.js`, `shared/dist/teams.js`,
   `shared/dist/scoring.test.js`) alongside the current `shared/dist/domain/` output. A stale
   `shared/dist` makes the backend fail at startup with
   `does not provide an export named 'normalizeMatchConfig'`.

## Testing

Root `npm test` chains `npm run test --workspace shared && npm run test --workspace backend`
(`package.json:13`). An executed run at commit `350eb76` returned **exit code 0**.

| Workspace | Runner | Files | Tests | Result |
|---|---|---|---|---|
| `shared` | Vitest 2.1.9 | 1 | 22 | all passing |
| `backend` | `node:test` via `tsx --test` | 3 | 11 | 11 passing, 0 failed, 0 skipped |
| **Total** | | **4** | **33** | **all passing** |

`frontend` has **no tests and no `test` script** in `frontend/package.json`. There is no coverage
reporting, no linting and no formatting tooling configured anywhere in the repository.

### Shared suite

`shared/tests/scoring.test.ts`: one `describe` block ("volleyball scoring"), 22 `it` cases, 108
`expect` assertions. Coverage: config normalisation and validation, best-of-3 and best-of-5 set
completion, win-by-2 deuce and extension, the 15-point fifth set, match completion, timeout guards,
negative-score protection, administrative `END_MATCH`, and rejection of a removed legacy action.

### Backend suite

`backend/tests/db.test.ts` (6 tests), `backend/tests/routes.test.ts` (2),
`backend/tests/ws.test.ts` (3). Coverage: team seeding and match persistence; undo restore; abort
clearing the winner; administrative endings staying visible until abort; custom sound metadata
persisting and resetting to default; rejection of unsupported uploads; the display endpoint retaining
completed results until explicit abort; administrative endings visible via the display endpoint;
viewer removal on close and on error; a failing send removing a viewer without interrupting broadcast;
initial display-state delivery.

Route tests use Fastify's `app.inject`, so no socket is opened. All database tests use an in-memory
database via `createScoreboardDb(':memory:')`.

### Known testing gaps

1. **`shared/tests` is not type-checked.** `shared/tsconfig.json` has `include: ["src"]`, so
   `tsc -p shared/tsconfig.json` does not check the test files. A stale import in
   `shared/tests/scoring.test.ts` (`../src/domain/scoring.js` and `../src/contracts/types.js`, neither
   of which exists after the Clean Architecture reorganisation in commit `0e22d4d`) went unnoticed
   because of this. The three import lines were corrected during this audit; no test logic or
   assertion was changed.
2. **No frontend tests at all** (`frontend/package.json` has no `test` script).
3. **No clean step in the build**, so `shared/dist` can hold stale pre-refactor artefacts — see
   [Docker and Deployment](#docker-and-deployment).
4. **No coverage, lint or format tooling** is configured.

## Security

The defensible controls are listed first; the absences follow. **The system is not hardened.**

### Defensible controls, with evidence

| Control | Evidence |
|---|---|
| All SQL is parameterised or static | 17 statements are prepared with `db.prepare(...)`: 12 use `?` positional placeholders, 1 uses named `@id`/`@name`/`@logo` (`backend/src/infrastructure/database/connection.ts:38`), and 4 take no parameters (`backend/src/application/services/sound.service.ts:25`, `backend/src/infrastructure/persistence/match.repository.ts:66,71`, `backend/src/infrastructure/persistence/team.repository.ts:8`). The 3 `db.exec(...)` calls are static: one `PRAGMA`, one block of four `CREATE TABLE IF NOT EXISTS` statements, and one `UPDATE teams` line. The 2 multi-line template-literal SQL strings (`backend/src/application/services/sound.service.ts:49,68`) contain only placeholders, with no interpolation. **No user input is ever concatenated into SQL.** |
| Upload size limited | multipart registered with `limits: { fileSize: 5 * 1024 * 1024 }` (`backend/src/app.ts:18`); enforced again in `backend/src/application/services/sound.service.ts:44` |
| MIME allowlist | only `.mp3`, `.wav`, `.ogg` via a MIME→extension map (`backend/src/application/services/sound.service.ts:8-14,42-43`) |
| Extension derived server-side | the on-disk extension comes from the MIME map, not from user input (`backend/src/application/services/sound.service.ts:42,47`) |
| Server-generated filenames | `<soundId>-<uuid><ext>`, written with the `wx` flag (`backend/src/application/services/sound.service.ts:47-48`) |
| Client filename demoted to metadata | stored only in the `original_name` column (`backend/src/application/services/sound.service.ts:53`) |
| Path-traversal guard | `SoundService.removeFile` resolves the path and throws `'Invalid sound path'` unless `path.dirname(safePath)` equals the resolved sounds root, then unlinks only if the file exists (`backend/src/application/services/sound.service.ts:75-79`) |
| Sound id allowlist | validated against `SOUND_EVENT_IDS`; unknown ids are rejected (`backend/src/application/services/sound.service.ts:41,58,66`) |
| Secrets and runtime data ignored | `.gitignore` covers `.env`, `.env.*`, `*.db`, `*.db-*`, `**/database/sounds/*`; `.dockerignore` covers `.env`, `.env.*`, `**/database`. No secret values are hardcoded in tracked source. |
| Business rules enforced server-side | scoring validation lives in `@volley/shared` and is applied in `MatchService` (`backend/src/application/services/match.service.ts:11,12,14,15,28`), not only in the UI |

### Absences

Auth, authorization, sessions, tokens, CORS, rate limiting and TLS are covered in
[Authentication and Authorization](#authentication-and-authorization). Additionally absent:

- **Zero Fastify JSON-schema validations.** Request bodies are typed only at compile time via
  TypeScript generics, which Fastify does not enforce at runtime. There are no `preValidation` or
  `preHandler` hooks.
- **No custom `setErrorHandler`.** Uncaught errors fall through to Fastify's default handler.
- **`@fastify/multipart` is registered as a global plugin** (`backend/src/app.ts:18`), so multipart
  parsing is available on every route. There are no `fields` or `parts` limits — only `fileSize`.
- **Request logging is disabled.** `Fastify({ logger: false })` (`backend/src/app.ts:15`), so the
  `app.log.info` calls in `backend/src/server.ts:8-9` produce no output.
- **No Content-Security-Policy or other security headers, and no `trustProxy`.** Fastify's default
  1 MiB JSON body limit applies unmodified.
- **`MatchState.version` is not a security control** — it is a monotonic per-match counter with no
  authentication attached.

## Technical Patterns and Design Decisions

Each of these is an evidenced, deliberate choice. Trade-offs are stated.

| # | Decision | Evidence | Trade-off |
|---|---|---|---|
| 1 | Shared domain package as single source of truth | `@volley/shared` is consumed by both backend and frontend; **25 files under `frontend/src`** import from `@volley/shared` | scoring rules cannot drift between client and server; the cost is that the shared package must be rebuilt before either consumer sees a change |
| 2 | Undo delegated to the persistence layer | `shared/src/domain/logic/scoring.ts:88` throws on `UNDO`; `MatchService.undo` restores the `undo_json` snapshot | keeps the domain free of persistence concerns; costs an `undo_json` array whose per-match growth is not capped in code |
| 3 | One-way WebSocket | no inbound message handler exists; every mutation goes through HTTP | the real-time channel stays simple and the HTTP API is the only write path; the client cannot command the server over the socket |
| 4 | Controller / TV split by URL and code path | `frontend/src/config/router.ts` is a single predicate; `/view` renders read-only, `/control` owns writes | a hard separation of duties in the UI; the cost is that switching surfaces is a full page load, since there is no History API use |
| 5 | Single-origin, single-port deployment | the backend serves the built SPA (`backend/src/interface-adapters/plugins/static.ts:10`) | no CORS surface and no dev proxy; the cost is that `npm run dev` is a build-and-serve loop rather than hot-module replacement |
| 6 | Graceful degradation for optional assets | missing sound files are caught and warned, not fatal (`frontend/src/features/match/hooks/useMatchSounds.ts:34-36`); only 1 of 11 default sounds (`frontend/public/sounds/buzzer_sound.mp3`) is committed, and `frontend/public/sounds/README.md:72` states the others are optional and lazy-loaded | the app is fully usable with missing assets; the cost is that a missing default sound is silent rather than reported |
| 7 | Inlined SVG icons | `frontend/src/components/ui/AppIcon.tsx` inlines 25 Material-SVG path strings instead of loading the 25 unreferenced `.svg` files in `frontend/public/icons/` | no extra requests and no icon flash; the cost is a duplicate copy of the icon assets |
| 8 | Self-hosted fonts for offline use | 14 `@font-face` rules → 13 committed TTFs in `frontend/public/fonts/`, all absolute `/fonts/*.ttf` | works with no internet; the cost is 13 binary files in the repository and no CDN font optimisation |
| 9 | Pre-React theme bootstrap | inline script in `frontend/index.html:8-17` applies the stored theme before React mounts | prevents a light/dark flash on load; the cost is duplicated theme logic in HTML and in `frontend/src/features/theme/services/storage.ts` |
| 10 | Version-gated reconciliation | the TV compares `state.version` before adopting pushed or polled state (`frontend/src/features/view/hooks/useActiveMatchPolling.ts:32`, `frontend/src/features/view/pages/ViewDisplay.tsx:27`) | a slower poll can never overwrite newer pushed state; the cost is that out-of-order states are dropped rather than merged |
| 11 | Reconnect with jitter and liveness signals | backoff resets on `open`, `online` and `visibilitychange` (`frontend/src/features/match/hooks/useLiveMatch.ts:58,98,120`) | suits a laptop that sleeps mid-match; the cost is more listener bookkeeping |
| 12 | Idempotent team seeding by upsert | `backend/src/infrastructure/database/connection.ts:38-39` | the 5 teams stay correct across boots and image rebuilds; the cost is that a locally renamed team is overwritten on every boot |
| 13 | Deliberately absent complexity | no ORM, migration framework, state library, routing library, auth layer, queue or cache anywhere in the dependency lists | each omission is consistent with a single-host, offline, single-operator deployment; the cost is that none of the usual scaling or multi-user paths exist |

## Practical Contributions

**Limit of the evidence, stated first.** Git records authorship of *commits*, not of lines. The
following is strong evidence of sole authorship of the committed history and is **not** proof of
line-level authorship.

- All 208 commits are authored by exactly one account:
  `Al Duane Mirasol <alduanecuevasmirasol@gmail.com>`, verified with `git shortlog -sne --all`.
- There is no second contributor, no merge history from other branches, and only `main` and
  `origin/main` exist.
- The 208 commits span 2026-09-12 to 2026-09-27, a 16-day window. This is reported as a fact; the
  working pattern, effort and hours are not characterised anywhere.

### Commit-message composition

| Prefix | Count |
|---|---|
| (unprefixed) | 96 |
| `feat` | 44 |
| `fix` | 19 |
| `chore` | 17 |
| `style` | 16 |
| `refactor` | 13 |
| `docs` | 2 |
| `rename` | 1 |
| **Total** | **208** |

`feat` commits by scope: `view` 13, `controller` 6, `control` 6, `setup` 4, `tv` 3, and 1 each for
`scoring`, `ws`, `fonts`, `config`, `sound`, plus 7 unscoped. Grouping `controller` + `control`, the
`feat` work concentrates on the TV view (13), the controller (12) and setup (4).

### Contributions evidenced by the code and history

Each item below is traceable to files in this repository:

- The 3-workspace npm-workspaces architecture and the shared domain package
  (`package.json:4-8`, `shared/src/index.ts`).
- The 11-action scoring engine with best-of-3 and best-of-5 rules, win-by-2 logic, deuce extension and
  a 15-point fifth set (`shared/src/domain/logic/scoring.ts`).
- The controller/TV split and 24 frontend capabilities across 10 renderable surfaces
  (`frontend/src/config/router.ts`, `frontend/src/features/`).
- The one-way WebSocket sync with jittered exponential-backoff reconnect and a 3-second polling
  fallback (`backend/src/interface-adapters/websocket/`, `frontend/src/features/match/hooks/useLiveMatch.ts`,
  `frontend/src/features/view/hooks/useActiveMatchPolling.ts`).
- The 4-table SQLite persistence layer with WAL journalling and snapshot-based undo
  (`backend/src/infrastructure/database/connection.ts`,
  `backend/src/application/services/match.service.ts`).
- The 11-event configurable sound system with runtime upload, preview, enable and reset
  (`frontend/src/features/audio/`, `backend/src/application/services/sound.service.ts`).
- Responsive layout work across 40 media queries in 15 CSS files
  (`frontend/src/styles/`, `frontend/src/features/*/styles/`).
- The 15-file, 986-line local operations layer with preflight checks, cross-platform port freeing and
  dependency-hash gating (`scripts/`).
- Single-command Docker deployment with a persisted database volume (`Dockerfile`,
  `docker-compose.yml`).
- The 33-test suite across 4 files (`shared/tests/`, `backend/tests/`).

## Resume-Relevant Facts

Flat, verifiable statements. Each is `fact — evidence`.

1. Built a 3-workspace npm-workspaces monorepo (`@volley/shared`, `@volley/backend`, `@volley/frontend`), all private — `package.json:4-8`, the three workspace `package.json` files.
2. Authored 99 TypeScript/JavaScript source files totalling 5,564 lines, 5,032 non-blank — measured across `frontend/src`, `backend/src`, `shared/src`, `scripts`, `shared/tests`, `backend/tests`.
3. Implemented a scoring engine with 11 match actions and 4 match states, with best-of-3 and best-of-5 formats, win-by-2 scoring with no score cap, and a 15-point deciding set — `shared/src/domain/entities/types.ts:1,83-94`, `shared/src/domain/logic/scoring.ts:55-60`.
4. Delivered 24 frontend capabilities across 10 renderable surfaces in 6 feature slices (`audio`, `control`, `match`, `setup`, `theme`, `view`) — `frontend/src/features/`, `frontend/src/app/App.tsx:6`.
5. Exposed 13 REST endpoints plus 1 WebSocket route from a single Fastify process — `backend/src/interface-adapters/controllers/` (4 files), `backend/src/app.ts:25`.
6. Implemented a one-way WebSocket with server-to-client `MATCH_STATE` pushes and zero inbound message handlers — `backend/src/interface-adapters/websocket/broadcast.ts:10-11`, `backend/src/interface-adapters/websocket/handler.ts:17`.
7. Built client reconnect with exponential backoff plus jitter (1000 ms base, 10,000 ms ceiling, 0–500 ms jitter) resetting on `open`, `online` and `visibilitychange` — `frontend/src/features/match/hooks/useLiveMatch.ts:31-32,58,98,120`.
8. Added a 3,000 ms HTTP polling fallback with version-gated reconciliation so a slower poll cannot overwrite newer pushed state — `frontend/src/features/view/hooks/useActiveMatchPolling.ts:32,36`.
9. Modelled persistence in 4 SQLite tables with WAL journalling, 0 explicit indexes, and no ORM or migration framework — `backend/src/infrastructure/database/connection.ts:9-36`.
10. Implemented snapshot-based undo by writing `state_json` plus an `undo_json` array and delegating `UNDO` to the persistence layer — `backend/src/application/services/match.service.ts:29-33,38-49`, `shared/src/domain/logic/scoring.ts:88`.
11. Built an 11-event configurable sound system with upload, preview, enable and reset, including a 5 MB limit, MIME allowlist, server-generated filenames and an explicit path-traversal guard — `shared/src/domain/entities/types.ts:123-127`, `backend/src/application/services/sound.service.ts:7-14,47-48,75-79`.
12. Delivered 7 keyboard shortcuts plus a hold-to-play horn with a Web Audio oscillator fallback — `frontend/src/features/control/hooks/useControlKeyboard.ts:12-24`, `frontend/src/features/audio/services/horn.ts:27-48`.
13. Implemented responsive layout across 40 media queries in 15 of the 25 CSS files under `frontend/src`, spanning 9 width breakpoints, 1 height query and 6 `prefers-reduced-motion` blocks — measured over `frontend/src/**/*.css`.
14. Self-hosted 14 `@font-face` rules resolving to 13 committed TTF files at absolute `/fonts/*.ttf` paths, so typography works with no internet — `frontend/src/styles/tokens.css:2-99`, `frontend/public/fonts/`.
15. Wrote a 15-file, 986-line local operations layer with preflight checks, cross-platform TCP port freeing (`netstat`/`taskkill`/PowerShell on Windows, `lsof`/`fuser` on Unix) and SHA-256 dependency-hash gating of `npm ci` — `scripts/`, `scripts/utils/kill.js:28-155`, `scripts/utils/deps-state.js:8`.
16. Deployed the whole system as one container behind a single port with a persisted database volume — `Dockerfile` (18 lines), `docker-compose.yml:5-13`.
17. Wrote 33 passing tests across 4 files — 22 Vitest cases with 108 assertions in `shared/tests/scoring.test.ts`, and 11 `node:test` cases using in-memory SQLite and Fastify `app.inject` in `backend/tests/`; exit code 0 on an executed run.
18. Shipped no frontend test suite, no CI pipeline, and no lint, format or coverage tooling — `.github/` and `.gitlab-ci.yml` are absent; `frontend/package.json` has no `test` script.
19. Enforced a shared domain package consumed by both tiers, with 25 frontend source files importing `@volley/shared` so scoring rules cannot drift between client and server — `shared/src/index.ts`, measured over `frontend/src`.
20. Deployed a same-origin, single-port architecture with no CORS surface, no dev proxy and no routing library — `backend/src/interface-adapters/plugins/static.ts:10`, `frontend/vite.config.ts` (6 lines).
21. Parameterised every SQL statement; no user input is concatenated into SQL — 17 `db.prepare(...)` statements plus 3 static `db.exec(...)` calls across `backend/src/infrastructure/` and `backend/src/application/services/sound.service.ts`.
22. Persisted 6 client preference keys in `localStorage`, including a one-time legacy-key migration — `frontend/src/features/audio/services/storage.ts:2-6,39-42`, `frontend/src/features/theme/services/storage.ts:3`.
23. Applied a pre-React theme bootstrap to avoid a light/dark flash, with reduced-motion-aware TV curtain animations — `frontend/index.html:8-17`, `frontend/src/features/view/components/CurtainIntro.tsx:9-12`.
24. Maintained a single-author history: 208 commits on `main` between 2026-09-12 and 2026-09-27, authored solely by `Al Duane Mirasol <alduanecuevasmirasol@gmail.com>` — `git shortlog -sne --all`, `git rev-list --count --all`.

## What Could Not Be Verified From The Codebase

21 numbered items. Nothing in this section is asserted as fact anywhere else in this document.

### Usage and outcomes

1. **The number of real events or matches the system was used at.** Not verifiable. The local
   untracked `database/scoreboard.db` holds 2 `matches` rows and 135 `match_events` rows, but a local
   working copy is not evidence of real-world use.
2. **Attendee, viewer or concurrent-device counts.** Not verifiable. No analytics, logging or
   telemetry exists, and `Fastify({ logger: false })` disables request logging.
3. **Performance, latency or uptime under load.** Not verifiable. No benchmarks, load tests,
   performance budgets or monitoring configuration exist in the repository. The only measured figures
   are the one-off build output in [Docker and Deployment](#docker-and-deployment).
4. **Any business outcome** — time saved, errors avoided, matches completed. Not verifiable. No such
   claim is recorded anywhere in the repository.
5. **Whether the runtime schema-drift condition** (extra `display_token` column, missing
   `sound_effects` table) **has been encountered in real use.** The drift is verified in the local
   file; whether a real operator ever hit the resulting upload failure is not recorded.
6. **Whether the `REMATCH` action has ever been exercised**, and whether `GET /api/matches/:id` or
   `GET /api/network-info` has ever been called by a client. Both endpoints are reachable and
   `REMATCH` is implemented server-side, but no access log exists.

### Attribution and context

7. **Line-level authorship.** `git shortlog -sne --all` proves sole commit authorship across 208
   commits. It does not prove who wrote which lines.
8. **Whether the project was produced during an internship, a capstone, or coursework.** Not stated
   anywhere in the repository — no `CONTRIBUTING.md`, no licence, no academic or institutional
   reference in any tracked file.
9. **Whether the CTU (`frontend/public/logos/events/ctu.png`) and Daug-Saulog
   (`frontend/public/logos/events/daugsaulog.png`) branding corresponds to a specific institution or
   event series.** The logo files exist and the curtain renders the text `Daug-Saulog 2026`
   (`frontend/src/features/view/components/CurtainIntro.tsx:67`), but their meaning is an inference,
   not a fact.

### Observable absences and gaps

These are verified absences, not inferences:

10. **No `LICENSE` file.** The repository has no licence, so no redistribution terms are stated.
11. **No CI pipeline.** `.github/` and `.gitlab-ci.yml` are both absent; the only `.github`-related
    reference is an ignore entry in `.dockerignore:46-47`.
12. **No `CONTRIBUTING.md`.**
13. **No frontend tests** and no `test` script in `frontend/package.json`.
14. **No coverage, lint or format tooling** configured anywhere.
15. **`.env.example` is referenced but missing** — negated in `.gitignore:39` and `.dockerignore:28`,
    added in commit `15744a0`, deleted in `e0180c4`.
16. **`docker-compose.yml` has no `env_file` key**, contradicting the `.dockerignore:25` comment that
    describes runtime secret injection.
17. **`shared/tests` is outside the TypeScript project** (`shared/tsconfig.json` has
    `include: ["src"]`), so test files are not type-checked.
18. **`tsc -p` does not clean `outDir`**, so `shared/dist` currently holds stale pre-refactor
    artifacts next to current output. Whether this has ever caused a startup failure in practice is
    not verifiable.

### Technical facts that remain unverified

19. **Browser and device support.** No `browserslist`, no `playwright`/`cypress` config, no
    compatibility matrix. The code uses `AudioContext`, `matchMedia`, the Fullscreen API, `<dialog>`
    and `node:sqlite`, but supported browser versions are not declared anywhere.
20. **Accessibility conformance.** ARIA attributes and a `role="alert"` toast exist in the code, but no
    accessibility test, audit or tooling is present, so no conformance level can be claimed.
21. **Long-term maintenance intent, roadmap or known-issue list.** No `CHANGELOG`, issue tracker
    export, or roadmap file is tracked.