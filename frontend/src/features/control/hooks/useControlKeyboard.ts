import { useEffect } from 'react';
import type { MatchAction } from '@volley/shared';
import { startHorn, stopHorn, unlockSounds } from '../../audio';

export function useControlKeyboard(
  leftTeamId: string,
  rightTeamId: string,
  send: (action: MatchAction) => void,
) {
  useEffect(() => {
    const stop = () => stopHorn();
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
      if (event.key.toLowerCase() === 'h') stop();
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') stop();
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', stop);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', stop);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      stop();
    };
  }, [leftTeamId, rightTeamId, send]);
}
