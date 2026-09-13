import { useEffect, useRef } from 'react';
import type { MatchRecord, MatchState } from '@volley/shared';
import { loadSoundConfig, play } from '../../../services/sound';
import { resolveSound } from '../../../services/sound/resolver';

export function useMatchSounds(match: MatchRecord | null): void {
  const prevRef = useRef<MatchState | null>(null);
  const idRef = useRef<string | null>(null);

  useEffect(() => {
    void loadSoundConfig();
    if (!match) {
      prevRef.current = null;
      idRef.current = null;
      return;
    }

    const next = match.state;
    const prev = prevRef.current;
    const prevId = idRef.current;

    if (!prev || prevId !== match.id) {
      prevRef.current = next;
      idRef.current = match.id;
      return;
    }

    if (prev.version === next.version) return;

    const sid = resolveSound(prev, next);
    if (sid) {
      try {
        play(sid);
      } catch {
        console.warn(`[sound] failed to play ${sid}`);
      }
    }

    prevRef.current = next;
    idRef.current = match.id;
  }, [match]);
}
