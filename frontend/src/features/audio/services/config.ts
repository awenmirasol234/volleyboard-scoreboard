import type { SoundId } from './types';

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

export { fetchSoundConfig, uploadSound, resetSound, setSoundEnabled } from './sound.api';
