import { useEffect } from 'react';
import type { MatchRecord } from '@volley/shared';

export function useLiveMatch(match: MatchRecord | null, token: string | undefined, onMatch?: (next: MatchRecord) => void) {
  useEffect(() => {
    if (!match && !token) return;
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const query = token ? `token=${encodeURIComponent(token)}` : `matchId=${encodeURIComponent(match!.id)}`;
    const socket = new WebSocket(`${protocol}//${window.location.host}/ws?${query}`);
    socket.onmessage = (event) => {
      const message = JSON.parse(event.data) as { type: string; match: MatchRecord };
      if (message.type === 'MATCH_STATE') onMatch?.(message.match);
    };
    return () => socket.close();
  }, [match?.id, token, onMatch]);
}
