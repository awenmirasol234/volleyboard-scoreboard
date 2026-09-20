import { SOUND_FILES } from './types';
import type { SoundEffectConfig, SoundId } from './types';
import { getMuted, getSfxMuted, getVolume, _registerAudioMap } from './storage';
import { configureHorn, preloadHorn } from './horn';
import { isUnlocked } from './unlock';
import { waitForMediaReady } from '../../../infrastructure/assets/resource-preloader';

export const audioMap = new Map<SoundId, HTMLAudioElement>();
export const lastPlayed = new Map<SoundId, number>();
export const DEBOUNCE_MS = 120;
let configuredFiles: Record<SoundId, string> = { ...SOUND_FILES };
let enabledSounds: Record<SoundId, boolean> = Object.fromEntries(Object.keys(SOUND_FILES).map((id) => [id, true])) as Record<SoundId, boolean>;
let configRequest: Promise<void> | null = null;
let soundConfigLoaded = false;

_registerAudioMap(audioMap as unknown as Map<string, HTMLAudioElement>);

void isUnlocked;

function isBuiltInDefault(id: SoundId): boolean {
  return configuredFiles[id] === SOUND_FILES[id];
}

export function ensureAudio(id: SoundId): HTMLAudioElement | null {
  if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
  let audio = audioMap.get(id);
  if (audio) return audio;
  try {
    audio = new Audio(configuredFiles[id]);
    audio.preload = 'auto';
    audio.volume = getVolume();
    audio.muted = getMuted() || getSfxMuted();
    audio.addEventListener('error', () => {
      if (!isBuiltInDefault(id)) {
        console.warn(`[sound] missing or failed to load: ${configuredFiles[id]}`);
      }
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

export function preloadSounds(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  const pending = (Object.keys(SOUND_FILES) as SoundId[])
    .filter((id) => id !== 'horn' && !isBuiltInDefault(id))
    .map((id) => {
      const audio = ensureAudio(id);
      return audio ? waitForMediaReady(audio) : Promise.resolve();
    });
  pending.push(preloadHorn());
  return Promise.allSettled(pending).then(() => undefined);
}

export function configureSounds(configs: SoundEffectConfig[]): void {
  configureHorn(configs);
  configs.forEach((config) => {
    const previousUrl = configuredFiles[config.id];
    configuredFiles[config.id] = config.url || config.defaultUrl;
    enabledSounds[config.id] = config.enabled;
    if (previousUrl !== configuredFiles[config.id]) {
      audioMap.get(config.id)?.pause();
      audioMap.delete(config.id);
    }
  });
  void preloadSounds();
}

export function loadSoundConfig(force = false): Promise<void> {
  if (configRequest && !force) return configRequest;
  if (soundConfigLoaded && !force) return Promise.resolve();
  configRequest = fetch('/api/sounds')
    .then((response) => response.ok ? response.json() as Promise<SoundEffectConfig[]> : Promise.reject(new Error('Sound configuration unavailable')))
    .then(configureSounds)
    .then(() => preloadSounds())
    .then(() => { soundConfigLoaded = true; })
    .catch(() => preloadSounds().then(() => undefined))
    .finally(() => { configRequest = null; });
  return configRequest;
}

export function play(id: SoundId): void {
  if (getMuted() || getSfxMuted() || !enabledSounds[id]) return;
  const now = Date.now();
  const last = lastPlayed.get(id) ?? 0;
  if (now - last < DEBOUNCE_MS) return;
  lastPlayed.set(id, now);
  const audio = ensureAudio(id);
  if (!audio) return;
  try {
    audio.volume = getVolume();
    audio.muted = getMuted() || getSfxMuted();
    try {
      audio.currentTime = 0;
    } catch {}
    const p = audio.play();
    if (p && typeof (p as Promise<void>).catch === 'function') {
      (p as Promise<void>).catch((err) => {
        const name = err && typeof err === 'object' && 'name' in err ? (err as { name: string }).name : '';
        if (name === 'NotAllowedError') {
          console.warn(`[sound] play blocked (autoplay policy) for ${id}: ${SOUND_FILES[id]}`);
        } else if (!isBuiltInDefault(id)) {
          console.warn(`[sound] play failed for ${id} (${configuredFiles[id]}):`, err);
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
