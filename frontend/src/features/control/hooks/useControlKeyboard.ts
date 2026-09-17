import { useEffect } from 'react';
import type { MatchAction } from '@volley/shared';
import { startHorn, stopHorn, unlockSounds } from '../../audio';

export function useControlKeyboard(
  leftTeamId: string,
  rightTeamId: string,
  send: (action: MatchAction) => void,
) {
  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes((event.target as HTMLElement)?.tagName)) return;
      if (event.key.toLowerCase() === 'h') {
        if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
        unlockSounds();
        startHorn();
        return;
      }
      if (event.key.toLowerCase() === 'z') void send({ type: 'UNDO' });
      else if (event.key.toLowerCase() === 's') void send({ type: 'SWAP_SIDES' });
      else if (event.key.toLowerCase() === 'a') void send({ type: event.shiftKey ? 'REMOVE_POINT' : 'POINT', teamId: leftTeamId });
      else if (event.key.toLowerCase() === 'l') void send({ type: event.shiftKey ? 'REMOVE_POINT' : 'POINT', teamId: rightTeamId });
    };
    const up = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() === 'h') stopHorn();
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, [leftTeamId, rightTeamId, send]);
}
