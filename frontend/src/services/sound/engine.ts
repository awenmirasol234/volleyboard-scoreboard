import { SOUND_FILES } from './types';
import type { SoundId } from './types';
import { getMuted, getVolume, _registerAudioMap } from './storage';
import { isUnlocked } from './unlock';

export const audioMap = new Map<SoundId, HTMLAudioElement>();
export const lastPlayed = new Map<SoundId, number>();
export const DEBOUNCE_MS = 120;

_registerAudioMap(audioMap as unknown as Map<string, HTMLAudioElement>);

void isUnlocked;

export function ensureAudio(id: SoundId): HTMLAudioElement | null {
  if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
  let audio = audioMap.get(id);
  if (audio) return audio;
  try {
    audio = new Audio(SOUND_FILES[id]);
    audio.preload = 'auto';
    audio.volume = getVolume();
    audio.muted = getMuted();
    audio.addEventListener('error', () => {
      console.warn(`[sound] missing or failed to load: ${SOUND_FILES[id]}`);
    });
    try {
      audio.load();
    } catch {}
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

if (typeof window !== 'undefined') {
  setTimeout(() => {
    try {
      preloadSounds();
    } catch {}
  }, 0);
}

export function play(id: SoundId): void {
  if (getMuted()) return;
  const now = Date.now();
  const last = lastPlayed.get(id) ?? 0;
  if (now - last < DEBOUNCE_MS) return;
  lastPlayed.set(id, now);
  const audio = ensureAudio(id);
  if (!audio) return;
  try {
    audio.volume = getVolume();
    audio.muted = getMuted();
    try {
      audio.currentTime = 0;
    } catch {}
    const p = audio.play();
    if (p && typeof (p as Promise<void>).catch === 'function') {
      (p as Promise<void>).catch((err) => {
        const name = err && typeof err === 'object' && 'name' in err ? (err as { name: string }).name : '';
        if (name === 'NotAllowedError') {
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

export function playPoint(): void { play('point'); }
export function playTimeoutStart(): void { play('timeout-start'); }
export function playTimeoutEnd(): void { play('timeout-end'); }
export function playSetWin(): void { play('set-win'); }
export function playMatchWin(): void { play('match-win'); }
export function playMatchStart(): void { play('match-start'); }
export function playNextSet(): void { play('next-set'); }
export function playUndo(): void { play('undo'); }

export function playAllTest(): void {
  (Object.keys(SOUND_FILES) as SoundId[]).forEach((id) => {
    try { play(id); } catch {}
  });
}
