// Sound manager for volleyball scoreboard.
// Template-ready: references /sounds/<filename> but never throws if files missing.
// Handles autoplay unlock, mute persistence, debouncing, and graceful 404.

export type SoundId =
  | 'point'
  | 'timeout-start'
  | 'timeout-end'
  | 'set-win'
  | 'match-win'
  | 'match-start'
  | 'next-set'
  | 'undo';

export const SOUND_FILES: Record<SoundId, string> = {
  'point': '/sounds/point.mp3',
  'timeout-start': '/sounds/timeout-start.mp3',
  'timeout-end': '/sounds/timeout-end.mp3',
  'set-win': '/sounds/set-win.mp3',
  'match-win': '/sounds/match-win.mp3',
  'match-start': '/sounds/match-start.mp3',
  'next-set': '/sounds/next-set.mp3',
  'undo': '/sounds/undo.mp3',
};

const STORAGE_KEY = 'volley:sound-muted';
const VOLUME_KEY = 'volley:sound-volume';

let muted = false;
let volume = 0.9;
let unlocked = false;
let unlockListenersAttached = false;

const audioMap = new Map<SoundId, HTMLAudioElement>();
const lastPlayed = new Map<SoundId, number>();

const DEBOUNCE_MS = 120;

function safeReadStorage() {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') return;
  try {
    const m = localStorage.getItem(STORAGE_KEY);
    if (m !== null) muted = m === 'true';
    const v = localStorage.getItem(VOLUME_KEY);
    if (v !== null) {
      const n = parseFloat(v);
      if (!Number.isNaN(n) && n >= 0 && n <= 1) volume = n;
    }
  } catch {
    // ignore
  }
}

safeReadStorage();

function dispatchMuteChange() {
  if (typeof window === 'undefined') return;
  try {
    window.dispatchEvent(new CustomEvent('volley:sound-muted-change', { detail: { muted } }));
  } catch {
    // ignore
  }
}

export function isMuted(): boolean {
  return muted;
}

export function getMuted(): boolean {
  return muted;
}

export function setMuted(next: boolean): void {
  muted = next;
  try {
    localStorage.setItem(STORAGE_KEY, String(next));
  } catch {
    // ignore
  }
  // keep audio elements in sync
  audioMap.forEach((a) => {
    a.muted = next;
  });
  dispatchMuteChange();
}

export function toggleMuted(): boolean {
  setMuted(!muted);
  return muted;
}

export function getVolume(): number {
  return volume;
}

export function setVolume(next: number): void {
  const clamped = Math.max(0, Math.min(1, next));
  volume = clamped;
  try {
    localStorage.setItem(VOLUME_KEY, String(clamped));
  } catch {
    // ignore
  }
  audioMap.forEach((a) => {
    a.volume = clamped;
  });
}

export function isUnlocked(): boolean {
  return unlocked;
}

export function unlockSounds(): void {
  unlocked = true;
}

function attachUnlockListeners(): void {
  if (unlockListenersAttached || typeof window === 'undefined') return;
  unlockListenersAttached = true;
  const handler = () => {
    unlocked = true;
    // one-shot: remove other listeners after first gesture
    window.removeEventListener('click', handler);
    window.removeEventListener('keydown', handler);
    window.removeEventListener('touchstart', handler);
    document.removeEventListener('click', handler);
  };
  // capture any first user gesture (START MATCH, any button, CurtainIntro click, fullscreen)
  window.addEventListener('click', handler, { once: true } as AddEventListenerOptions);
  window.addEventListener('keydown', handler, { once: true } as AddEventListenerOptions);
  window.addEventListener('touchstart', handler, { once: true, passive: true } as AddEventListenerOptions);
  document.addEventListener('click', handler, { once: true } as AddEventListenerOptions);
}

attachUnlockListeners();

function ensureAudio(id: SoundId): HTMLAudioElement | null {
  if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
  let audio = audioMap.get(id);
  if (audio) return audio;
  try {
    audio = new Audio(SOUND_FILES[id]);
    audio.preload = 'auto';
    audio.volume = volume;
    audio.muted = muted;
    // Gracefully handle 404 / decode errors without throwing.
    audio.addEventListener('error', () => {
      console.warn(`[sound] missing or failed to load: ${SOUND_FILES[id]}`);
    });
    // Some browsers need explicit load() to trigger error quickly.
    // Do not await; fire-and-forget.
    try {
      audio.load();
    } catch {
      // ignore
    }
    audioMap.set(id, audio);
    return audio;
  } catch (e) {
    console.warn(`[sound] could not create Audio for ${id}`, e);
    return null;
  }
}

export function preloadSounds(): void {
  if (typeof window === 'undefined') return;
  (Object.keys(SOUND_FILES) as SoundId[]).forEach((id) => {
    ensureAudio(id);
  });
}

// Prime preload lazily but not required for build to pass.
if (typeof window !== 'undefined') {
  // Defer to next tick to avoid blocking initial render.
  setTimeout(() => {
    try {
      preloadSounds();
    } catch {
      // ignore
    }
  }, 0);
}

export function play(id: SoundId): void {
  if (muted) return;
  // Debounce overlapping playback of same effect
  const now = Date.now();
  const last = lastPlayed.get(id) ?? 0;
  if (now - last < DEBOUNCE_MS) return;
  lastPlayed.set(id, now);

  const audio = ensureAudio(id);
  if (!audio) return;

  try {
    audio.volume = volume;
    audio.muted = muted;
    // Restart if already playing
    try {
      audio.currentTime = 0;
    } catch {
      // some missing files may not have duration
    }
    const p = audio.play();
    if (p && typeof (p as Promise<void>).catch === 'function') {
      (p as Promise<void>).catch((err) => {
        // Autoplay policy or missing file (404). Silent catch with warn at most.
        // NotAllowedError is expected before first user gesture.
        const name = err && typeof err === 'object' && 'name' in err ? (err as { name: string }).name : '';
        if (name === 'NotAllowedError') {
          // Will succeed after unlock; keep unlocked false until gesture
          console.warn(`[sound] play blocked (autoplay policy) for ${id}: ${SOUND_FILES[id]}`);
        } else {
          console.warn(`[sound] play failed for ${id} (${SOUND_FILES[id]}):`, err);
        }
      });
    }
  } catch (e) {
    console.warn(`[sound] exception playing ${id}`, e);
  }
}

// Typed helpers per spec
export function playPoint(): void { play('point'); }
export function playTimeoutStart(): void { play('timeout-start'); }
export function playTimeoutEnd(): void { play('timeout-end'); }
export function playSetWin(): void { play('set-win'); }
export function playMatchWin(): void { play('match-win'); }
export function playMatchStart(): void { play('match-start'); }
export function playNextSet(): void { play('next-set'); }
export function playUndo(): void { play('undo'); }

// For convenience in tests / console: attempt all sounds without throwing
export function playAllTest(): void {
  (Object.keys(SOUND_FILES) as SoundId[]).forEach((id) => {
    try { play(id); } catch { /* ignore */ }
  });
}
