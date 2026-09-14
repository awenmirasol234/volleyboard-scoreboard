import { getMuted, getVolume } from './storage';

let context: AudioContext | null = null;
let active: { oscillators: OscillatorNode[]; gain: GainNode } | null = null;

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

export function isHornPlaying(): boolean {
  return active !== null;
}

export function startHorn(): void {
  if (typeof window === 'undefined') return;
  if (active) return;
  if (getMuted()) return;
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
    active = { oscillators, gain };
  } catch {
    stopHorn();
  }
}

export function stopHorn(): void {
  if (!active) return;
  const current = active;
  active = null;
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

if (typeof window !== 'undefined') {
  window.addEventListener('volley:sound-muted-change', (event) => {
    const detail = (event as CustomEvent).detail as { muted?: boolean } | undefined;
    if (detail?.muted) stopHorn();
  });
}
