# Sounds

Template-ready P0-P1 sound effects for the volleyball scoreboard. Drop mp3 files here — no code changes needed. Served at `/sounds/<filename>` in both dev (Vite `public/`) and prod (Fastify serves `frontend/dist`). Missing files are ignored gracefully (no throw, `console.warn` at most).

## Expected files (10 total)

All referenced as `/sounds/<filename>` via `frontend/src/services/sound.ts`. No build-time import — just place files here and reload.

### P0 — Core game feedback (must-have)
| File | Event | Trigger |
|------|-------|---------|
| `point.mp3` | `POINT` | Version increments but `setsWon`/`status` unchanged — regular rally point |
| `timeout-start.mp3` | `START_TIMEOUT` | `activeTimeoutTeamId` becomes set |
| `timeout-end.mp3` | `END_TIMEOUT` | `activeTimeoutTeamId` cleared |
| `set-win.mp3` | Set complete | `status` transitions to `set-break` + `setsWon` increments / `setScores[].winnerId` set |
| `match-win.mp3` | Match complete | `status` transitions to `completed` + `winnerId` present |

### P1 — Flow & correction (nice-to-have)
| File | Event | Trigger |
|------|-------|---------|
| `match-start.mp3` | `START_MATCH` | `START_MATCH` action or `status` `setup` → `live` initial |
| `next-set.mp3` | `NEXT_SET` | `status` `set-break` → `live` (`NEXT_SET` action) |
| `undo.mp3` | `UNDO` / `REMOVE_POINT` | `REMOVE_POINT` or `UNDO` — `lastAction` is `Point removed` / `Last action undone` or score delta negative |

### P2 — TV curtain intro
| File | Event | Trigger |
|------|-------|---------|
| `curtain-open.mp3` | Curtain opens | The TV intro begins opening after its hold delay |
| `curtain-close.mp3` | Curtain closes | The TV intro disappears after the opening animation |

> Drop the 10 default mp3s above into this folder (keep exact filenames, lower-kebab). Code uses a central `sound.ts` manager that preloads `Audio` objects, handles autoplay unlock on first user gesture, debounces overlapping playback (~120 ms), and supports independent controller/TV mute keys.

## Mute & persistence

- Default: **unmuted**.
- Toggle button in controller toolbar and TV footer (`🔊 SOUND` / `🔇 MUTED`).
- Persists via `localStorage` key `volley:sound-muted` (and optional `volley:sound-volume` 0–1).
- Shared across `/control` and `/view` via `storage` + custom `volley:sound-muted-change` event.

## Usage example

```ts
import { play, playPoint, isMuted, toggleMuted } from '@/services/sound';
import { useMatchSounds, resolveSound } from '@/hooks/useMatchSounds';

// Low-level: play any effect (no-ops if file 404, debounced, respects mute)
play('point');           // -> /sounds/point.mp3
playPoint();             // typed helper
toggleMuted();           // persists to localStorage

// High-level: state-diff hook (wired in LiveControl & ViewDisplay)
useMatchSounds(match);   // watches MatchState version, maps transitions to sounds
// Pure helper for tests:
resolveSound(prevState, nextState); // => 'point' | 'set-win' | ... | null
```

Manual verification:

```js
// In browser console with missing files — must not throw:
import { play } from '/src/services/sound.ts';
play('point'); // console.warn at most, no exception
localStorage.getItem('volley:sound-muted'); // 'true' | 'false' | null
```

## Notes

- Do **not** commit actual mp3s (template only; `.gitkeep` kept for empty folder).
- Uploaded custom sounds are stored by the backend under `database/sounds/`.
- Vite serves `frontend/public` at `/` in dev — no proxy needed for `/sounds`.
- Backend serves built frontend at `/` in prod — `/sounds/*` is static from `frontend/dist`.
- All `Audio.play()` rejections are caught; missing files just warn.
