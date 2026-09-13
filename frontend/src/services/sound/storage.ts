export const STORAGE_KEY = 'volley:sound-muted';
export const VOLUME_KEY = 'volley:sound-volume';

let muted = false;
let volume = 0.9;
let audioMapRef: Map<string, HTMLAudioElement> | null = null;

export function _registerAudioMap(map: Map<string, HTMLAudioElement>): void {
  audioMapRef = map;
}

export function safeReadStorage(): void {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') return;
  try {
    const m = localStorage.getItem(STORAGE_KEY);
    if (m !== null) muted = m === 'true';
    const v = localStorage.getItem(VOLUME_KEY);
    if (v !== null) {
      const n = parseFloat(v);
      if (!Number.isNaN(n) && n >= 0 && n <= 1) volume = n;
    }
  } catch {}
}

safeReadStorage();

export function dispatchMuteChange(): void {
  if (typeof window === 'undefined') return;
  try {
    window.dispatchEvent(new CustomEvent('volley:sound-muted-change', { detail: { muted } }));
  } catch {}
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
  } catch {}
  if (audioMapRef) {
    audioMapRef.forEach((a) => {
      a.muted = next;
    });
  }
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
  } catch {}
  if (audioMapRef) {
    audioMapRef.forEach((a) => {
      a.volume = clamped;
    });
  }
}
