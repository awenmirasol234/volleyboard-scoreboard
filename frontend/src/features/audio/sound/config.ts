import type { SoundEffectConfig, SoundId } from './types';
import { configureSounds, loadSoundConfig } from './engine';

export const SOUND_LABELS: Record<SoundId, string> = {
  point: 'Point scored',
  'timeout-start': 'Timeout started',
  'timeout-end': 'Timeout ended',
  'set-win': 'Set won',
  'match-win': 'Match won',
  'match-start': 'Match started',
  'next-set': 'Next set',
  undo: 'Undo / remove point',
  'curtain-open': 'Curtain opens',
  'curtain-close': 'Curtain closes',
  horn: 'Horn',
};

export const fetchSoundConfig = async (): Promise<SoundEffectConfig[]> => {
  await loadSoundConfig();
  const response = await fetch('/api/sounds');
  if (!response.ok) throw new Error('Unable to load sound settings');
  return response.json() as Promise<SoundEffectConfig[]>;
};

export async function uploadSound(id: SoundId, file: File): Promise<SoundEffectConfig[]> {
  const form = new FormData();
  form.append('file', file);
  const response = await fetch('/api/sounds/' + id, { method: 'POST', body: form });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error ?? 'Unable to upload sound');
  configureSounds(data as SoundEffectConfig[]);
  return data as SoundEffectConfig[];
}

export async function resetSound(id: SoundId): Promise<SoundEffectConfig[]> {
  const response = await fetch('/api/sounds/' + id, { method: 'DELETE' });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error ?? 'Unable to reset sound');
  configureSounds(data as SoundEffectConfig[]);
  return data as SoundEffectConfig[];
}

export async function setSoundEnabled(id: SoundId, enabled: boolean): Promise<SoundEffectConfig[]> {
  const response = await fetch('/api/sounds/' + id, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ enabled }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error ?? 'Unable to update sound');
  configureSounds(data as SoundEffectConfig[]);
  return data as SoundEffectConfig[];
}
