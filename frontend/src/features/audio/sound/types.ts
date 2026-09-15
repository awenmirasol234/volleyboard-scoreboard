import type { SoundEffectConfig } from '@volley/shared';
export type { SoundEffectConfig } from '@volley/shared';
export type { SoundId } from '@volley/shared';
import type { SoundId } from '@volley/shared';

export const SOUND_FILES: Record<SoundId, string> = {
  'point': '/sounds/point.mp3',
  'timeout-start': '/sounds/timeout-start.mp3',
  'timeout-end': '/sounds/timeout-end.mp3',
  'set-win': '/sounds/set-win.mp3',
  'match-win': '/sounds/match-win.mp3',
  'match-start': '/sounds/match-start.mp3',
  'next-set': '/sounds/next-set.mp3',
  'undo': '/sounds/undo.mp3',
  'curtain-open': '/sounds/curtain-open.mp3',
  'curtain-close': '/sounds/curtain-close.mp3',
  'horn': '/sounds/buzzer_sound.mp3',
};
