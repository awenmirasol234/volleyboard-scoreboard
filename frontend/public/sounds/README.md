# Sounds

Default sound assets for the volleyball scoreboard. Place built-in files here using the exact names below. They are served at `/sounds/<filename>` in development and production. Missing files are ignored gracefully; playback failures do not interrupt scoring or display updates.

## Expected files (10 total)

The frontend maps each `SoundId` to `/sounds/<filename>` through `frontend/src/features/audio/services/types.ts`. No build-time audio import is required.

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

> Drop the 10 default audio files above into this folder (keep exact lower-kebab filenames). Built-in effects are optional and lazy-loaded when played; the sound engine preloads the horn and configured custom sounds, unlocks playback after a user gesture, debounces overlapping playback (~120 ms), applies server configuration, and supports independent controller/TV mute keys.

## Mute & persistence

- Default: **unmuted**.
- Toggle button in controller toolbar and TV footer (`🔊 SOUND` / `🔇 MUTED`).
- Controller mute persists under `volley:sound-muted:controller`.
- TV/view mute persists under `volley:sound-muted:tv`.
- Volume remains shared under `volley:sound-volume` (`0`–`1`).
- Same-role tabs synchronize through `storage` and the custom `volley:sound-muted-change` event. The legacy `volley:sound-muted` value is migrated once to the controller key.

## Usage example

```ts
import { play, playPoint, isMuted, toggleMuted } from '/src/features/audio';
import { useMatchSounds } from '@/features/match/hooks/useMatchSounds';
import { resolveSound } from '/src/features/audio/services/resolver';

// Low-level: play any effect (no-ops if file 404, debounced, respects mute)
play('point');           // -> /sounds/point.mp3
playPoint();             // typed helper
toggleMuted('controller'); // controller preference; use 'tv' on the view screen

// High-level: state-diff hook (wired in LiveControl & ViewDisplay)
useMatchSounds(match);   // watches MatchState version, maps transitions to sounds
// Pure helper for tests:
resolveSound(prevState, nextState); // => 'point' | 'set-win' | ... | null
```

Manual verification:

```js
// In browser console with missing files — must not throw:
import { play } from '/src/features/audio/services/engine.ts';
play('point'); // missing optional default is ignored, no exception
localStorage.getItem('volley:sound-muted:controller'); // 'true' | 'false' | null
localStorage.getItem('volley:sound-muted:tv');         // 'true' | 'false' | null
```

## Notes

- Committed vs runtime files: only `buzzer_sound.mp3` (the `horn` default, mapped in `types.ts`/`horn.ts`) is committed here; the other nine expected defaults are optional, lazy-loaded, and missing files are ignored gracefully. Runtime uploads live under `database/sounds/` (gitignored) — never commit uploaded files here.
- Default mp3/ogg/wav assets may be committed here as built-in defaults; runtime uploads are not committed.
- Uploaded custom sounds are stored by the backend under `database/sounds/` with generated filenames.
- Configure sounds from the controller's **More → Sound settings** dialog, or use `/api/sounds` directly.
- Supported upload types are MP3, WAV, and OGG; maximum upload size is 5 MB.
- The two curtain events are triggered only on `/view`: `curtain-open` when the intro opens and `curtain-close` when it disappears. Reduced-motion mode suppresses both.
- Vite serves `frontend/public` at `/` in dev — no proxy needed for `/sounds`.
- Backend serves built frontend at `/` in prod and custom files at `/sounds/custom/*`.
- All `Audio.play()` rejections are caught; missing built-in defaults are silent, while failed custom sound URLs remain diagnostic.
