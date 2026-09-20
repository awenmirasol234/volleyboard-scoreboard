import type { SoundEffectConfig, SoundId } from './types';
import { api } from '../../../infrastructure/api/api.client';
import { configureSounds, loadSoundConfig } from './engine';

export const fetchSoundConfig = async (): Promise<SoundEffectConfig[]> => {
  await loadSoundConfig();
  const data = await api<SoundEffectConfig[]>('/api/sounds');
  configureSounds(data);
  return data;
};

export async function uploadSound(id: SoundId, file: File): Promise<SoundEffectConfig[]> {
  const form = new FormData();
  form.append('file', file);
  const data = await api<SoundEffectConfig[]>('/api/sounds/' + id, { method: 'POST', body: form });
  configureSounds(data);
  return data;
}

export async function resetSound(id: SoundId): Promise<SoundEffectConfig[]> {
  const data = await api<SoundEffectConfig[]>('/api/sounds/' + id, { method: 'DELETE' });
  configureSounds(data);
  return data;
}

export async function setSoundEnabled(id: SoundId, enabled: boolean): Promise<SoundEffectConfig[]> {
  const data = await api<SoundEffectConfig[]>('/api/sounds/' + id, {
    method: 'PATCH',
    body: JSON.stringify({ enabled }),
  });
  configureSounds(data);
  return data;
}
