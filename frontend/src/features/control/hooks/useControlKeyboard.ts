import { useEffect } from 'react';
import type { MatchAction } from '@volley/shared';

export function useControlKeyboard(
  leftTeamId: string,
  rightTeamId: string,
  send: (action: MatchAction) => void,
) {
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes((event.target as HTMLElement)?.tagName)) return;
      if (event.key.toLowerCase() === 'z') void send({ type: 'UNDO' });
      else if (event.key.toLowerCase() === 's') void send({ type: 'SWAP_SIDES' });
      else if (event.key.toLowerCase() === 'a') void send({ type: event.shiftKey ? 'REMOVE_POINT' : 'POINT', teamId: leftTeamId });
      else if (event.key.toLowerCase() === 'l') void send({ type: event.shiftKey ? 'REMOVE_POINT' : 'POINT', teamId: rightTeamId });
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [leftTeamId, rightTeamId, send]);
}
