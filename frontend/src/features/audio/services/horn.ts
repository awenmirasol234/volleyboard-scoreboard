import { SFX_MUTED_EVENT, getMuted, getSfxMuted, getVolume } from './storage';
import type { SoundEffectConfig } from './types';
import { waitForMediaReady } from '../../../infrastructure/assets/resource-preloader';

export const HORN_DEFAULT_SRC = '/sounds/buzzer_sound.mp3';

let hornSrc = HORN_DEFAULT_SRC;

let hornAudio: HTMLAudioElement | null = null;
let hornPlaying = false;
let hornLoadFailed = false;
let context: AudioContext | null = null;
let fallback: { oscillators: OscillatorNode[]; gain: GainNode } | null = null;

function getContext(): AudioContext | null {
  try {
    const holder = window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext };
    const Factory = holder.AudioContext ?? holder.webkitAudioContext;
    if (!Factory) return null;
    if (!context) context = new Factory();
    return context;
  } catch {
    return null;
  }
}

function startFallbackTone(): void {
  if (fallback) return;
  const audio = getContext();
  if (!audio) return;
  try {
    if (audio.state === 'suspended') void audio.resume();
    const gain = audio.createGain();
    gain.gain.value = Math.max(0, Math.min(1, getVolume())) * 0.5;
    gain.connect(audio.destination);
    const oscillators = [392, 493.88].map((frequency) => {
      const oscillator = audio.createOscillator();
      oscillator.type = 'sawtooth';
      oscillator.frequency.value = frequency;
      oscillator.connect(gain);
      oscillator.start();
      return oscillator;
    });
    fallback = { oscillators, gain };
  } catch {
    stopFallbackTone();
  }
}

function stopFallbackTone(): void {
  if (!fallback) return;
  const current = fallback;
  fallback = null;
  current.oscillators.forEach((oscillator) => {
    try {
      oscillator.stop();
    } catch {}
    try {
      oscillator.disconnect();
    } catch {}
  });
  try {
    current.gain.disconnect();
  } catch {}
}

export function configureHorn(configs: SoundEffectConfig[]): void {
  const horn = configs.find((config) => config.id === 'horn');
  if (!horn) return;
  const next = horn.url || horn.defaultUrl;
  if (next !== hornSrc) {
    hornSrc = next;
    try {
      hornAudio?.pause();
    } catch {}
    hornAudio = null;
    hornLoadFailed = false;
  }
  void preloadHorn();
}

function ensureHornAudio(): HTMLAudioElement | null {
  if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
  if (hornAudio) return hornAudio;
  try {
    const element = new Audio(hornSrc);
    element.preload = 'auto';
    element.loop = true;
    element.volume = Math.max(0, Math.min(1, getVolume()));
    element.muted = getMuted() || getSfxMuted();
    element.addEventListener('error', () => {
      hornLoadFailed = true;
      if (hornPlaying && !fallback) startFallbackTone();
    });
    try {
      element.load();
    } catch {}
    hornAudio = element;
    return element;
  } catch {
    hornLoadFailed = true;
    return null;
  }
}

export function preloadHorn(): Promise<void> {
  const audio = ensureHornAudio();
  return audio ? waitForMediaReady(audio) : Promise.resolve();
}

export function isHornPlaying(): boolean {
  return hornPlaying;
}

export function startHorn(): void {
  if (typeof window === 'undefined') return;
  if (hornPlaying) return;
  if (getMuted() || getSfxMuted()) return;
  if (!hornLoadFailed) {
    const element = ensureHornAudio();
    if (element) {
      try {
        hornPlaying = true;
        element.volume = Math.max(0, Math.min(1, getVolume()));
        element.muted = getMuted() || getSfxMuted();
        try {
          element.currentTime = 0;
        } catch {}
        const result = element.play();
        if (result && typeof result.catch === 'function') {
          result.catch(() => {
            if (!hornPlaying) return;
            try {
              element.pause();
            } catch {}
            hornLoadFailed = true;
            startFallbackTone();
          });
        }
        return;
      } catch {
        try {
          element.pause();
        } catch {}
        hornLoadFailed = true;
      }
    }
  }
  hornPlaying = true;
  startFallbackTone();
  if (!fallback) hornPlaying = false;
}

export function stopHorn(): void {
  if (!hornPlaying && !fallback) return;
  hornPlaying = false;
  if (hornAudio) {
    try {
      hornAudio.pause();
    } catch {}
    try {
      hornAudio.currentTime = 0;
    } catch {}
  }
  stopFallbackTone();
}

if (typeof window !== 'undefined') {
  window.addEventListener('volley:sound-muted-change', (event) => {
    const detail = (event as CustomEvent).detail as { muted?: boolean } | undefined;
    if (detail?.muted) stopHorn();
  });
  window.addEventListener(SFX_MUTED_EVENT, (event) => {
    const detail = (event as CustomEvent).detail as { muted?: boolean } | undefined;
    if (detail?.muted) stopHorn();
  });
}
