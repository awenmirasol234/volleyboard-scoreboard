# Volleyball Scoreboard

> **LAN-only live scoreboard** — a laptop **controller** drives the match; a **TV display** shows a clean, view-only live feed. No internet required. One network, two screens.

A production-grade volleyball scoring system for local gyms, school tournaments, and community leagues. The operator controls every point, timeout, and set from `/control`; the audience/TV stays in sync at `/view` over WebSocket.

---

## Features

- **LAN-only architecture** — runs entirely on a local network; host laptop serves both controller and TV from a single origin.
- **Controller vs. TV separation** — `/control` is the operator surface (setup, scoring, timeouts); `/view` is a read-only, big-type TV display with fullscreen support.
- **Real-time sync** — `useLiveMatch` hook + Fastify WebSocket (`/ws`) pushes every `MatchState` change instantly; auto-reconnect with exponential backoff, jitter, and visibility/online handlers.
- **Full scoring engine** — configurable best-of-3 (default) or best-of-5 rally-point logic, 25-point set targets for best-of-3 and 25/15 targets for best-of-5, win-by-2 rules, set-break flow, and timeout tracking in `@volley/shared`.
- **Keyboard-first operation** — point/remove/undo/swap without taking hands off the keyboard.
- **Persistent matches** — SQLite via `ScoreboardDb`; survives refresh, restart, and container volume mounts.
- **Configurable sound effects** — upload, preview, enable, reset, and persist sounds for match events and the TV curtain intro.
- **Responsive screens** — setup and controller layouts reflow for phones, tablets, portrait displays, short laptops, and wide screens; the TV view remains readable when reflowing.
- **Single-port production + Docker** — backend serves the built frontend and `/logos`; `docker compose up` is zero-config on any LAN host.

---

## Tech Stack

| Layer | Technology | Notes |
| :--- | :--- | :--- |
| **Frontend** | **React 19**, **Vite 6**, **Tailwind CSS 3**, **TypeScript 5.7** | SPA with `frontend/src/app/App` and no routing library: exactly two branches — `/view*` → `ViewDisplay`, everything else → `ControlApp`, which renders `SetupView` or `LiveControl` from the active match state rather than the path. Built to `frontend/dist` and served from the single origin on port 3000. |
| **Backend** | **Fastify 5.2.1**, **@fastify/websocket 11.0.2**, **@fastify/static 8.0.3**, **TypeScript 5.7**, **tsx 4.19** | `ScoreboardDb` + `buildApp()` in `app.ts`; `server.ts` starts Fastify and logs LAN URL. |
| **Shared** | **`@volley/shared` 1.0.0** | Contracts (`domain/entities/types.ts`) + domain scoring (`domain/logic/scoring.ts` → re-exported via `scoring.ts`) + team seed (`domain/seed/teams.ts`). Consumed by both frontend and backend as a workspace. |
| **Persistence** | **SQLite via `node:sqlite` (`DatabaseSync`)** | Accessed through `backend/src/composition/scoreboard-db.ts` → `ScoreboardDb`; WAL mode; seeded `teams` table; `matches` + `match_events` tables. File at `database/scoreboard.db`. |
| **Infra** | **Docker `node:24-bookworm`**, **docker-compose** | Multi-workspace `npm ci` → `npm run build` → `npm start`; volume-persisted DB. |
| **Tooling** | `vitest 2.1.8` (shared), `tsx --test` (backend) | Root `npm run dev` builds `shared` + `frontend`, then serves everything from the backend on port 3000. |

---

## Project Structure

```text
volleyball_scoreboard/
├── package.json                 # root workspaces: shared/backend/frontend
│                               # scripts: dev (build+serve on 3000), build, start, test
├── database/
│   └── scoreboard.db           # SQLite file (WAL) — persisted, volume-mounted in Docker
├── Dockerfile                  # FROM node:24-bookworm, npm ci, npm run build, CMD npm start
├── docker-compose.yml          # service scoreboard, 3000:3000, env + ./database:/app/database
├── frontend/public/logos/      # team + event logos served as static /logos (presentation static assets)
│
├── shared/
│   ├── package.json
│   ├── src/
│       ├── domain/entities/types.ts  # MatchStatus, Team, SetScore, MatchState, MatchAction, MatchRecord, ActionResult
│       ├── domain/logic/scoring.ts   # createInitialState, applyAction, best-of-3 / best-of-5 targets, win-by-2 logic
│       ├── domain/seed/teams.ts      # TEAM_SEED (FACULTY & SSG, PALAGSING, SAKOL, TUMPI, KUGAY)
│       ├── index.ts                  # re-exports contracts + data + domain
│   └── tests/
│       └── scoring.test.ts
│
├── backend/
│   ├── package.json            # Fastify 5, @fastify/websocket, @fastify/static, tsx
│   ├── src/
│       ├── app.ts              # buildApp() — registers websocket, routes, static
│       ├── server.ts           # listen({ port, host }), logs Controller + LAN address via networkAddress()
│       ├── application/services/match.service.ts
│       ├── application/services/sound.service.ts  # custom sound files + metadata
│       ├── composition/composition.ts
│       ├── composition/scoreboard-db.ts  # ScoreboardDb façade over repositories + service
│       ├── config/env.ts  # PORT, HOST, DATABASE_PATH, repoRoot, frontendRoot, logosRoot
│       ├── domain/hydrate.ts
│       ├── infrastructure/database/connection.ts  # createDatabase() — WAL, schema, seed
│       ├── infrastructure/network/network.ts  # networkAddress() — first non-internal IPv4
│       ├── infrastructure/persistence/match.repository.ts
│       ├── infrastructure/persistence/team.repository.ts
│       ├── interface-adapters/controllers/match.controller.ts   # /api/matches*
│       ├── interface-adapters/controllers/team.controller.ts     # /api/teams
│       ├── interface-adapters/controllers/network.controller.ts # /api/network-info
│       ├── interface-adapters/controllers/sound.controller.ts   # /api/sounds*
│       ├── interface-adapters/http/errors.ts
│       ├── interface-adapters/plugins/websocket.ts
│       ├── interface-adapters/plugins/static.ts     # serves frontend/dist + /logos, SPA fallback
│       ├── interface-adapters/presenters/mappers.ts
│       ├── interface-adapters/websocket/broadcast.ts  # viewers set + broadcast()
│       └── interface-adapters/websocket/handler.ts    # createWsHandler(db) — /ws (?matchId=)
│   └── tests/
│       ├── db.test.ts
│       ├── routes.test.ts
│       └── ws.test.ts
│
└── frontend/
    ├── package.json            # React 19, Vite 6, Tailwind 3
    ├── vite.config.ts          # build-only Vite config, no dev server or proxy; single origin on 3000
    └── src/
        ├── app/App.tsx         # top-level router: isViewRoute() ? ViewDisplay : Setup/LiveControl
        ├── config/router.ts     # isViewRoute() — pathname.startsWith('/view')
        ├── application/hooks/useFullscreen.ts            # shared hook — used by LiveControl + ViewDisplay
        ├── features/control/pages/LiveControl.tsx
        ├── features/control/hooks/useControlKeyboard.ts  # A/L, Shift+A/L, Z, S
        ├── features/control/components/ScorePanel.tsx
        ├── features/view/pages/ViewDisplay.tsx           # TV page, fullscreen, polling fallback
        ├── features/view/hooks/useActiveMatchPolling.ts
        ├── features/setup/components/SetupView.tsx       # team picker + createMatch
        ├── features/match/                                # match API, WebSocket, animation, and sound orchestration
        │   ├── services/match.api.ts
        │   ├── hooks/useLiveMatch.ts / useMatchAnimation.ts / useMatchSounds.ts
        │   └── index.ts
        ├── features/audio/                              # audio hooks and sound services
        │   ├── hooks/
        │   └── services/
        ├── features/theme/                              # theme components, hooks, and storage service
        ├── components/brand/                             # EventBrand, Header, StatusPill, TeamLogo
        └── infrastructure/api/api.client.ts                # shared API transport
```

---

## Quick Start

Prerequisites: **Node.js 24+** and **npm 10+** (Docker alternative below).

```powershell
npm install
npm run dev
```

Open the controller at **http://localhost:3000/control** — pick two teams and open the match. The TV URL is shown in the controller footer (`OPEN TV DISPLAY →` links to `/view`).

Backend logs on boot:

```text
Controller: http://localhost:3000/control
LAN address: http://<LAN_IP>:3000
```

> Use the printed `http://<LAN_IP>:3000` on any device on the same Wi-Fi/LAN. The controller also generates the dedicated TV link (`/view`) once a match is created.

---

## Responsive layouts

The web app adapts to common phone, tablet, laptop, TV, and ultra-wide viewports.

- The controller uses three columns on wide screens, two score columns with the match rail below on tablets, and a single readable column on phones.
- The TV display keeps the broadcast hierarchy in landscape and moves the center score below the teams on narrow screens or portrait tablets.
- Short screens can scroll instead of clipping controls, match status, dialogs, or history tables.
- Touch controls use comfortable tap targets, while keyboard shortcuts remain available on the controller.

For a TV or projector, use `/view` in fullscreen. For a tablet or phone used as a controller, use `/control`; rotate the device if a wider scoring layout is preferred.

---

## Run Modes

### 1) Development — Single-Port Build + Serve (port 3000)

Dev is build+serve on port 3000: root `dev` builds `shared` and `frontend`, then runs the backend (`tsx watch`) which serves `frontend/dist`, `/logos`, `/api/*`, and `/ws` from that single port.

```powershell
npm install
npm run dev
```

| Endpoint | URL |
| :--- | :--- |
| Controller | `http://localhost:3000/control` |
| TV Display | `http://localhost:3000/view` |
| API | `http://localhost:3000/api/*` |
| WebSocket | `ws://localhost:3000/ws` |
| Logos | `http://localhost:3000/logos/*` |

### 2) Production — Single-Port Build (backend serves frontend)

Builds `shared` → `backend` → `frontend`; Fastify then serves `frontend/dist` and `/logos` itself. One origin, one port.

```powershell
npm run build
npm start
```

| Endpoint | URL |
| :--- | :--- |
| Controller | `http://localhost:3000/control` |
| TV Display | `http://localhost:3000/view` |
| API | `http://localhost:3000/api/*` |
| WebSocket | `ws://localhost:3000/ws` |

The backend prints both `http://localhost:3000/control` and `http://<LAN_IP>:3000` — share the LAN address with TV devices.

### 3) Docker — Single Command, Volume-Persisted DB

```powershell
docker compose up --build
```

| Endpoint | URL |
| :--- | :--- |
| Controller | `http://localhost:3000/control` |
| TV Display | `http://localhost:3000/view` |

`docker-compose.yml` essentials:

```yaml
services:
  scoreboard:
    build: .
    ports: ["3000:3000"]
    environment:
      NODE_ENV: production
      PORT: 3000
      HOST: 0.0.0.0
      DATABASE_PATH: /app/database/scoreboard.db
    volumes: ["./database:/app/database"]
    restart: unless-stopped
```

`Dockerfile` essentials: `FROM node:24-bookworm` → `npm ci` → `COPY shared backend frontend` → `RUN npm run build` → `CMD ["npm", "start"]` (logos are under `frontend/public/logos` and copied via `frontend`).

> **LAN address note:** In every mode the backend logs `LAN address: http://<LAN_IP>:3000` via `networkAddress()` (first non-internal IPv4). The controller footer renders `window.location.origin + '/view'` as **OPEN TV DISPLAY →** after a match is created — open that exact URL on the TV.

---

## Configuration

Environment variables are read in `backend/src/config/env.ts`:

| Variable | Default | Description |
| :--- | :--- | :--- |
| `PORT` | `3000` | HTTP/WebSocket listen port. |
| `HOST` | `0.0.0.0` | Bind host. Use `0.0.0.0` for LAN access; `127.0.0.1` restricts to localhost. |
| `DATABASE_PATH` | `database/scoreboard.db` (resolved from repo root) / `/app/database/scoreboard.db` in Docker | SQLite file path. `ScoreboardDb` creates parent dirs automatically. Use `:memory:` for ephemeral/tests. |
| `NODE_ENV` | _(unset in dev)_ / `production` in Docker | Never read by `backend/src`; `registerStatic` serves the built frontend whenever `frontend/dist` exists, regardless of `NODE_ENV`. |

Examples:

```powershell
# Custom port + path
$env:PORT = "4000"
$env:DATABASE_PATH = "C:\data\scoreboard.db"
npm start

# Docker override
$env:PORT = "8080"
docker compose up --build
```

---

## Controls & Scoring Rules

### Keyboard Shortcuts

Active in `LiveControl` via `features/control/hooks/useControlKeyboard.ts`. Ignored when focus is inside `INPUT`/`TEXTAREA`/`SELECT`.

| Key | Action | Payload |
| :--- | :--- | :--- |
| `A` | Point — left court side | `{ type: "POINT", teamId: leftTeamId }` |
| `L` | Point — right court side | `{ type: "POINT", teamId: rightTeamId }` |
| `Shift+A` | Remove point — left side | `{ type: "REMOVE_POINT", teamId: leftTeamId }` |
| `Shift+L` | Remove point — right side | `{ type: "REMOVE_POINT", teamId: rightTeamId }` |
| `Z` | Undo last action | `{ type: "UNDO" }` |
| `S` | Swap displayed court sides | `{ type: "SWAP_SIDES" }` |

Toolbar and footer hint: `KEYS A LEFT L RIGHT SHIFT REMOVE Z UNDO H HORN`.

### UI Controls (Button → Action)

All actions are sent via `POST /api/matches/:id/actions` (`features/match/services/match.api.ts` → `sendAction`) and validated in `shared/src/domain/logic/scoring.ts` → `applyAction`. Errors surface as inline alerts.

| Button / Trigger | `MatchAction` | When Available |
| :--- | :--- | :--- |
| **START MATCH** | `START_MATCH` | `status === "setup"` |
| **+ POINT** (left/right `ScorePanel`) | `POINT` | `status === "live"` and no active timeout |
| **− REMOVE** (per side) | `REMOVE_POINT` | `status === "live"` (corrects current set, never below 0) |
| **UNDO** (`Z`) | `UNDO` | Persistence layer reverts to `undo_json`; no-op if no history |
| **TIMEOUT** (per team, shows `2`→`1`→`0`) | `START_TIMEOUT` | `status === "live"`, no active timeout, `timeoutsRemaining[team] > 0` |
| **END TIMEOUT** | `END_TIMEOUT` | Only while `activeTimeoutTeamId` is set |
| **SWAP SIDES** (`S`) | `SWAP_SIDES` | Always (swaps `leftTeamId` ↔ `rightTeamId`) |
| **NEXT SET** / `START SET N` | `NEXT_SET` | `status === "set-break"` and `currentSet < bestOf`; creates next `SetScore` and resets timeouts |
| **RESET** | `RESET_MATCH` | Always (re-creates initial state for same teams; not undoable) |
| **END MATCH** | `END_MATCH` | `status` is `live` or `set-break`; administrative termination, with no winner unless a team already has 3 set wins |
| **EXIT TO SETUP** (More dialog) | `abortMatch` → `DELETE /api/matches/:id` fallback | Closes controller match and returns to `SetupView`; TV returns to **Waiting for the court** |

### Volleyball Rules (Fixed)

Implemented in `shared/src/domain/logic/scoring.ts`:

- **Best-of-3 (default)** — the first team to win **2 sets** wins the match. Best-of-5 is available from **MATCH RULES**.
- **Points per set** — best-of-3 uses a **25-point target** for sets 1–3; best-of-5 uses **25** for sets 1–4 and **15** for set 5.
- **Win by 2** — a set completes only when the scoring team reaches its target and leads by at least 2 points. There is no upper score cap.
- **Timeouts** — **2 per team per set** (`DEFAULT_MATCH_CONFIG.timeoutsPerSet` in `shared/src/domain/entities/types.ts`), stored in `timeoutsRemaining`; decremented on `START_TIMEOUT`, reset on `NEXT_SET`. Completing a set clears only `activeTimeoutTeamId`, so the remaining counter carries over until `NEXT_SET`.
- **Set-break flow** — when a set is won, `status` → `"set-break"` and `activeTimeoutTeamId` is cleared. Operator clicks **NEXT SET** to start the next set. On the TV this renders as `SET N COMPLETE`.
- **Match completion** — a valid set win that gives a team its third set sets `status` → `"completed"` with `endReason: "winner"`; the TV keeps the winning team visible. `END_MATCH` remains an administrative termination action with `endReason: "manual"`, and the TV remains visible until **EXIT TO SETUP**.

`MatchState` shape (`shared/src/domain/entities/types.ts`):

```ts
type MatchStatus = "setup" | "live" | "set-break" | "completed";
interface MatchState {
  matchId: string; teamAId: string; teamBId: string;
  status: MatchStatus; currentSet: number;
  setScores: { set: number; teamA: number; teamB: number; winnerId?: string }[];
  setsWon: Record<string, number>;
  leftTeamId: string; rightTeamId: string;
  timeoutsRemaining: Record<string, number>;
  activeTimeoutTeamId?: string; winnerId?: string;
  endReason?: "winner" | "manual" | "aborted";
  version: number; lastAction?: string;
}
```

---

## Architecture

### Controller vs. TV

```text
Laptop (Operator)                         TV / Projector / Phone (Audience)
┌─────────────────────────┐               ┌──────────────────────────┐
│  /control               │               │  /view                   │
│  SetupView → pick teams │               │  Waiting for the court   │
│  LiveControl            │  HTTP + WS    │  (no match)              │
│   • ScorePanel (×2)     │◄─────────────►│  ──────────────────────  │
│   • rail: SET / SETS    │  :3000 or     │  TvTeam ×2 + center      │
│   • TIMEOUT / SWAP /    │  :3000  │  MATCH SCORE / SET TABLE │
│     UNDO / RESET        │               │  TIMEOUT banner          │
│  Footer: OPEN TV        │               │  Fullscreen ⛶            │
│  DISPLAY → /view        │               └──────────────────────────┘
└─────────────────────────┘
              ▲
              │ Fastify 5 on 0.0.0.0:3000
              │ serves frontend/dist + /logos
              │ + /api/* + /ws
              │
        ┌─────┴─────┐
        │ ScoreboardDb│  SQLite @ database/scoreboard.db
        └───────────┘
```

- **Controller** (`frontend/src/features/control/pages/LiveControl.tsx`) is stateful: creates matches, sends every `MatchAction`, shows `connected`/`error`, and generates the TV URL (`window.location.origin + '/view'`).
- **TV** (`frontend/src/features/view/pages/ViewDisplay.tsx`) is stateless/read-only: connects with `useLiveMatch(null, onMatch, onStatus)` and falls back to `useActiveMatchPolling` + `fetchTeams`. No mutation UI; optional fullscreen.
- **Responsive CSS** is organized by owner: global rules live in `frontend/src/styles/`, while setup, controller, and TV rules live in their feature `styles/` folders. The final tablet rules are loaded with the match-console stylesheet so theme styles do not restore clipped desktop layouts.
- **Sound scopes** — controller and TV mute preferences are stored independently in local storage; sound-effect configuration and uploaded files remain shared on the server.
- **Single origin** — `backend/src/interface-adapters/plugins/static.ts` serves `frontend/dist` at `/` and `frontend/public/logos` at `/logos/` (Vite copies `public/logos` → `dist/logos`, so `frontendRoot` at `/` also serves logos after build), with an SPA fallback that preserves `/api` and `/ws`. Dev builds the frontend first, then serves the same single origin on port 3000.

### WebSocket Live Sync

- **Server** — `GET /ws` (websocket) via `createWsHandler(db)` (`backend/src/interface-adapters/websocket/handler.ts`). Optional `?matchId=` query filters to a single match. A TV connection without a query receives the latest displayable active or completed match; an explicitly aborted match is omitted. Every match mutation calls `broadcast(match)` (`backend/src/interface-adapters/websocket/broadcast.ts` → `viewers` set) so subscribers receive the new state.
- **Client** — `frontend/src/features/match/hooks/useLiveMatch.ts` opens `ws(s)://host/ws[?matchId=]` and dispatches `MATCH_STATE`. Reconnect logic: exponential backoff `min(10000, 1000 * 2^attempt + jitter)`, reset on `open`, re-trigger on `online`/`visibilitychange`, explicit close on unmount.
- **Versioning** — `MatchState.version` increments per action; `useLiveMatch` never reads it. Controller connection status comes only from the socket `open`/`error`/`close` events and the browser `offline` event.

---

## API Reference

Base URL: `http://localhost:3000`. Responses are JSON except sound uploads, which use `multipart/form-data`.

### Teams

| Method | Path | Description |
| :--- | :--- | :--- |
| `GET` | `/api/teams` | List seeded teams (`FACULTY & SSG`, `PALAGSING`, `SAKOL`, `TUMPI`, `KUGAY`) |

```powershell
Invoke-RestMethod http://localhost:3000/api/teams
```

### Matches

| Method | Path | Body | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/matches/active` | — | Current active match or `null` |
| `GET` | `/api/matches/display` | — | Latest active or completed-visible match; `null` after **EXIT TO SETUP** |
| `GET` | `/api/matches/:id` | — | Match by ID (`404` if not found) |
| `POST` | `/api/matches` | `{ teamAId, teamBId, config?: { bestOf, timeoutsPerSet } }` | Create a best-of-3 match by default, or best-of-5 when selected; `201` + `MatchRecord`; broadcasts to WS |
| `POST` | `/api/matches/:id/actions` | `{ action: MatchAction }` | Apply scoring action; broadcasts |
| `POST` | `/api/matches/:id/abort` | — | Mark the match aborted and clear it from the TV display |
| `DELETE` | `/api/matches/:id` | — | Abort alias (same effect) |

`MatchAction` union (`shared/src/domain/entities/types.ts`):

```ts
type MatchAction =
  | { type: "START_MATCH" }
  | { type: "POINT"; teamId: string }
  | { type: "REMOVE_POINT"; teamId: string }
  | { type: "UNDO" }
  | { type: "START_TIMEOUT"; teamId: string }
  | { type: "END_TIMEOUT" }
  | { type: "SWAP_SIDES" }
  | { type: "NEXT_SET" }
  | { type: "RESET_MATCH" }
  | { type: "REMATCH" }
  | { type: "END_MATCH" };
```

`REMATCH` is part of the union and is accepted by `applyAction`, but no UI control sends it.

Examples:

```powershell
# Create a match
Invoke-RestMethod -Method Post -Uri http://localhost:3000/api/matches `
  -ContentType "application/json" -Body '{"teamAId":"palagsing","teamBId":"sakol"}'

# Score a point
Invoke-RestMethod -Method Post -Uri http://localhost:3000/api/matches/<id>/actions `
  -ContentType "application/json" -Body '{"action":{"type":"POINT","teamId":"palagsing"}}'

# Undo
Invoke-RestMethod -Method Post -Uri http://localhost:3000/api/matches/<id>/actions `
  -ContentType "application/json" -Body '{"action":{"type":"UNDO"}}'
```

### Sound effects

Sound settings are shared by the controller and TV display. The controller exposes the same operations in **More → Sound settings**.

| Method | Path | Body | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/sounds` | — | List all eleven sound events, current URL, enabled state, and uploaded metadata. |
| `POST` | `/api/sounds/:soundId` | `multipart/form-data` field `file` | Upload or replace one MP3, WAV, or OGG file. Maximum size is 5 MB. |
| `PATCH` | `/api/sounds/:soundId` | `{ "enabled": true\|false }` | Enable or disable one event without removing its custom file. |
| `DELETE` | `/api/sounds/:soundId` | — | Remove the custom file and restore the built-in default path. |

Supported IDs are `point`, `timeout-start`, `timeout-end`, `set-win`, `match-win`, `match-start`, `next-set`, `undo`, `curtain-open`, `curtain-close`, and `horn`.

Custom files are stored under `database/sounds/` with server-generated filenames and served at `/sounds/custom/:filename`. If configuration loading fails, or a default/custom file is missing, the frontend continues using its default URL and ignores playback errors.

Mute preferences are local to each screen role:

- Controller: `volley:sound-muted:controller`
- TV/view: `volley:sound-muted:tv`
- Shared volume: `volley:sound-volume`

The old `volley:sound-muted` value is migrated once to the controller preference. Curtain intro sounds are TV-only and respect the TV mute state.

### Network

| Method | Path | Description |
| :--- | :--- | :--- |
| `GET` | `/api/network-info` | `{ host, port, controlUrl }` — `host` from `networkAddress()`. Referenced in docs as `/api/network`. |
| `GET` | `/health` | `{ status: "ok" }` — container health check and deployment verification. |

```powershell
Invoke-RestMethod http://localhost:3000/health
# { status: "ok" }
```

```powershell
Invoke-RestMethod http://localhost:3000/api/network-info
# { host: "192.168.1.42", port: 3000, controlUrl: "http://localhost:3000/control" }
```

### WebSocket

| Path | Query | Description |
| :--- | :--- | :--- |
| `/ws` | `?matchId=<id>` (optional) | Streams `{ type: "MATCH_STATE", match: MatchRecord }` on connect + every broadcast |

Client example:

```ts
const ws = new WebSocket("ws://localhost:3000/ws?matchId=abc123");
ws.onmessage = (e) => {
  const { type, match } = JSON.parse(e.data);
  if (type === "MATCH_STATE") render(match);
};
```

Static: `GET /logos/*` serves files from `frontend/public/logos/` (copied to `frontend/dist/logos` on build); `GET /*` (non-API/WS) serves `frontend/dist/index.html` in production.

---

## Database

- **Engine** — `node:sqlite` `DatabaseSync` via `backend/src/infrastructure/database/connection.ts` → `createDatabase(filePath)`.
- **File** — `database/scoreboard.db` by default (`DATABASE_PATH` env). Docker maps it to `/app/database/scoreboard.db` and mounts `./database:/app/database` so data survives `docker compose down`.
- **Pragmas** — exactly one is enabled: `PRAGMA journal_mode = WAL` for concurrent read/write.
- **Schema**:

```sql
CREATE TABLE teams       (id TEXT PRIMARY KEY, name TEXT NOT NULL, logo TEXT NOT NULL);
CREATE TABLE matches     (id TEXT PRIMARY KEY, team_a_id TEXT NOT NULL, team_b_id TEXT NOT NULL,
                          state_json TEXT NOT NULL, undo_json TEXT NOT NULL,
                          created_at TEXT NOT NULL, completed_at TEXT);
CREATE TABLE match_events(id INTEGER PRIMARY KEY AUTOINCREMENT, match_id TEXT NOT NULL,
                          action_type TEXT NOT NULL, payload_json TEXT NOT NULL, created_at TEXT NOT NULL);
CREATE TABLE sound_effects(id TEXT PRIMARY KEY, filename TEXT, original_name TEXT,
                           mime_type TEXT, size INTEGER, enabled INTEGER NOT NULL DEFAULT 1,
                           updated_at TEXT NOT NULL);
```

- **Indexes** — none are declared explicitly; lookups rely on the primary keys and the indexes SQLite creates for them.
- **Seed** — `TEAM_SEED` from `@volley/shared` (`shared/src/domain/seed/teams.ts`) upserted on every `createDatabase()` with `INSERT INTO teams (id,name,logo) VALUES (@id,@name,@logo) ON CONFLICT(id) DO UPDATE SET name=excluded.name, logo=excluded.logo`.
- **Access** — `ScoreboardDb` façade (`backend/src/composition/scoreboard-db.ts`) over `TeamRepository`, `MatchRepository`, `MatchService`; `saveAction` stores `state_json` + `undo_json`, `undo` restores `undo_json`.
- **Persistence notes** — no external DB; the SQLite file is the source of truth for teams, matches, and sound metadata. Uploaded audio files live beside it in `database/sounds/`, so back up both `database/scoreboard.db` and `database/sounds/` to preserve custom sounds. Deleting the DB resets match history and sound mappings; leftover sound files are not automatically restored.

---

## Development

### Scripts

| Command | Scope | What it does |
| :--- | :--- | :--- |
| `npm run dev` | root | `shared build` + `frontend build`, then `backend dev` (`tsx watch`) serving everything on port 3000 |
| `npm run build` | root | `shared build` → `backend build` (`tsc`) → `frontend build` (`tsc -b && vite build`) |
| `npm start` | root | `npm run start --workspace backend` → `node dist/server.js` (serves `frontend/dist`) |
| `npm test` | root | `shared test` (`vitest run tests`) + `backend test` (`tsx --test tests/db.test.ts tests/ws.test.ts tests/routes.test.ts`) |
| `npm run dev` | backend | `tsx watch src/server.ts` |
| `npm run build` | backend | `tsc -p tsconfig.json` |
| `npm run dev` | frontend | `vite build --watch` (rebuilds `frontend/dist`, served by the backend on port 3000; starts no HTTP server) |
| `npm run build` | frontend | `tsc -b && vite build` |
| `npm run build` | shared | `tsc -p tsconfig.json` |

### Testing

```powershell
npm test
# or per-workspace
npm run test --workspace shared
npm run test --workspace backend
```

- **Shared** — `vitest run tests` against `shared/tests/scoring.test.ts` (pure scoring logic).
- **Backend** — `tsx --test tests/db.test.ts tests/ws.test.ts tests/routes.test.ts` (SQLite, `ScoreboardDb`, API routes, and WebSocket integration).

### Conventions

- Workspace imports use `@volley/shared` (mapped via `package.json` workspaces).
- ESM throughout (`"type": "module"`); backend imports use `.js` extensions after `tsc`.
- Frontend code follows feature-local folders (`components`, `hooks`, `pages`, `services`, and `styles`); shared transport remains under `frontend/src/infrastructure/api`.

---

## CI/CD

GitHub Actions builds and tests every change, then deploys `main` to the Ubuntu server.

### CI — `.github/workflows/ci.yml`

Runs on GitHub-hosted runners for pushes to `main`, pull requests, and manual runs.

1. Install dependencies with `npm ci` and run `npm test` on Node 24.
2. Build the Docker image with layer caching.
3. Push `ghcr.io/awenmirasol234/volleyboard-scoreboard:sha-<commit>` and `:latest` when the run is a push to `main`. Pull requests build the image without pushing.

### CD — `.github/workflows/deploy.yml`

Runs on the self-hosted runner with labels `self-hosted`, `linux`, `x64`. It starts only after a successful CI run for a `main` push from this repository.

1. Log in to GHCR with the workflow token.
2. Read the last good image tag from `/opt/volleyboard/.last-good-image`.
3. Copy `docker-compose.prod.yml` to `/opt/volleyboard/docker-compose.yml`.
4. Deploy the exact commit SHA tag with `docker compose up -d --pull always`.
5. Poll `http://127.0.0.1:3000/health` for up to 90 seconds.
6. Record the new tag as the last good image.
7. Roll back to the previous tag if any step fails.

Server prerequisites:

- Docker Engine with the Compose plugin; the runner user must be in the `docker` group.
- The self-hosted runner registered for this repository with the labels above.
- `/opt/volleyboard` exists and is writable by the runner user. Change `DEPLOY_DIR` in the workflow to use another directory.
- Keep `database/` next to the Compose file: it holds the SQLite database and uploaded sounds across deploys.
- Put server-only settings in `/opt/volleyboard/.env`; the workflow only replaces `docker-compose.yml`.

Manual deploy of a previously published tag:

```bash
cd /opt/volleyboard
IMAGE_TAG=sha-<commit> docker compose up -d --pull always
```

The first deployment has no previous tag, so a failed first deploy stops without rolling back.

---

## Deployment / LAN Tips

1. **Bind to LAN** — ensure `HOST=0.0.0.0` (default) and `PORT=3000`. Verify boot log shows `LAN address: http://<LAN_IP>:3000`.
2. **Firewall** — allow inbound `TCP 3000` on the host OS / Windows Defender Firewall.
3. **Same network** — controller laptop and TV/phone must join the **same Wi-Fi or wired LAN**. No internet needed; `0.0.0.0` serves over the local interface.
4. **TV setup** — open `http://<LAN_IP>:3000/view` on the TV browser; press **FULL SCREEN ⛶** for kiosk mode. Keep the controller on `http://<LAN_IP>:3000/control` (not `localhost`) if the TV and laptop are different machines.
5. **Docker is simplest for events** — `docker compose up --build` guarantees the built frontend, correct `DATABASE_PATH`, and restart policy. Copy the `database/` folder between events to carry history.
6. **Logos** — team PNGs live in `frontend/public/logos/teams/` (e.g., `frontend/public/logos/teams/palagsing.png`) and event PNGs in `frontend/public/logos/events/` (e.g., `frontend/public/logos/events/ctu.png`, `frontend/public/logos/events/daugsaulog.png`); they are served at `/logos/*` from the single origin on port 3000.

---

## Troubleshooting

| Symptom | Cause / Fix |
| :--- | :--- |
| **TV shows *Waiting for the court*** | No displayable match exists, or the controller used **EXIT TO SETUP**. For a completed result, check `/api/matches/display`; for a live match, check `/api/matches/active`. |
| **TV says *Connecting to controller*** | WebSocket blocked or wrong host. Ensure TV uses `http://<LAN_IP>:3000/view` (not `localhost` on a different device). Check firewall for `3000`. |
| **Controller `Action failed` on POINT** | Match is in `setup`, `set-break`, `completed`, or a timeout is active. Use **START MATCH** / **NEXT SET** / **END TIMEOUT** as needed. |
| **Score cannot be negative** | `REMOVE_POINT` on `0-0`. Expected — undo the prior `POINT` instead if at zero. |
| **`No timeouts remaining`** | Team already used 2 timeouts in this set. Resets on next set. |
| **`There is no set break to continue`** | `NEXT_SET` only during `set-break`. |
| **`Match has already started` / `Match is not accepting points`** | Duplicate `START_MATCH` or scoring in wrong status. |
| **Port in use (`EADDRINUSE`)** | Another process on `3000`. `Get-NetTCPConnection -LocalPort 3000` then stop it, or set `$env:PORT="4000"`. |
| **Docker DB empty after rebuild** | Missing volume mount. Confirm `volumes: ["./database:/app/database"]` in `docker-compose.yml` and that `database/scoreboard.db` exists on host. |
| **Frontend not updating after build** | Stale `frontend/dist`. Re-run `npm run build` at root before `npm start`; Docker does this automatically. |

---

*Built for the court. Operated from the laptop. Displayed on the big screen.*
