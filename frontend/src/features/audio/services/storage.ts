export type SoundScope = 'controller' | 'tv';
export const LEGACY_STORAGE_KEY = 'volley:sound-muted';
export const STORAGE_KEY = 'volley:sound-muted:controller';
export const TV_STORAGE_KEY = 'volley:sound-muted:tv';
export const VOLUME_KEY = 'volley:sound-volume';
export const SFX_MUTED_KEY = 'volley:sfx-muted';
export const SFX_MUTED_EVENT = 'volley:sfx-muted-change';

let activeScope: SoundScope = 'controller';
const mutedByScope: Record<SoundScope, boolean> = { controller: false, tv: true };
let sfxMuted = false;
let volume = 0.9;
let audioMapRef: Map<string, HTMLAudioElement> | null = null;

export function _registerAudioMap(map: Map<string, HTMLAudioElement>): void {
  audioMapRef = map;
}

export function getStorageKey(scope: SoundScope): string {
  return scope === 'tv' ? TV_STORAGE_KEY : STORAGE_KEY;
}

export function setActiveSoundScope(scope: SoundScope): void {
  activeScope = scope;
  safeReadStorage(scope);
  syncAudioMute(scope);
}

export function getActiveSoundScope(): SoundScope {
  return activeScope;
}

export function safeReadStorage(scope: SoundScope = activeScope): void {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') return;
  try {
    const key = getStorageKey(scope);
    let m = localStorage.getItem(key);
    if (scope === 'controller' && m === null) {
      m = localStorage.getItem(LEGACY_STORAGE_KEY);
      if (m !== null) {
        localStorage.setItem(key, m);
        localStorage.removeItem(LEGACY_STORAGE_KEY);
      }
    }
    if (m !== null) mutedByScope[scope] = m === 'true';
    const v = localStorage.getItem(VOLUME_KEY);
    if (v !== null) {
      const n = parseFloat(v);
      if (!Number.isNaN(n) && n >= 0 && n <= 1) volume = n;
    }
    const s = localStorage.getItem(SFX_MUTED_KEY);
    if (s !== null) sfxMuted = s === 'true';
  } catch {}
}

safeReadStorage('controller');

function syncAudioMute(scope: SoundScope): void {
  if (scope !== activeScope || !audioMapRef) return;
  audioMapRef.forEach((a) => {
    a.muted = mutedByScope[scope] || sfxMuted;
  });
}

function syncAudioSfx(): void {
  if (!audioMapRef) return;
  audioMapRef.forEach((a) => {
    a.muted = mutedByScope[activeScope] || sfxMuted;
  });
}

export function dispatchMuteChange(scope: SoundScope = activeScope): void {
  if (typeof window === 'undefined') return;
  try {
    window.dispatchEvent(new CustomEvent('volley:sound-muted-change', { detail: { muted: mutedByScope[scope], scope } }));
  } catch {}
}

export function isMuted(scope: SoundScope = activeScope): boolean {
  return mutedByScope[scope];
}

export function getMuted(scope: SoundScope = activeScope): boolean {
  return mutedByScope[scope];
}

export function setMuted(next: boolean, scope: SoundScope = activeScope): void {
  mutedByScope[scope] = next;
  try {
    localStorage.setItem(getStorageKey(scope), String(next));
  } catch {}
  syncAudioMute(scope);
  dispatchMuteChange(scope);
}

export function toggleMuted(scope: SoundScope = activeScope): boolean {
  setMuted(!mutedByScope[scope], scope);
  return mutedByScope[scope];
}

export function getVolume(): number {
  return volume;
}

export function setVolume(next: number): void {
  const clamped = Math.max(0, Math.min(1, next));
  volume = clamped;
  try {
    localStorage.setItem(VOLUME_KEY, String(clamped));
  } catch {}
  if (audioMapRef) {
    audioMapRef.forEach((a) => {
      a.volume = clamped;
    });
  }
}

export function dispatchSfxMuteChange(): void {
  if (typeof window === 'undefined') return;
  try {
    window.dispatchEvent(new CustomEvent(SFX_MUTED_EVENT, { detail: { muted: sfxMuted } }));
  } catch {}
}

export function isSfxMuted(): boolean {
  return sfxMuted;
}

export function getSfxMuted(): boolean {
  return sfxMuted;
}

export function setSfxMuted(next: boolean): void {
  sfxMuted = next;
  try {
    localStorage.setItem(SFX_MUTED_KEY, String(next));
  } catch {}
  syncAudioSfx();
  dispatchSfxMuteChange();
}

export function toggleSfxMuted(): boolean {
  setSfxMuted(!sfxMuted);
  return sfxMuted;
}
