import { useEffect, useRef } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import type { MatchRecord } from '@volley/shared';
import { fetchActiveMatch } from '../../match';

export function useActiveMatchPolling(
  match: MatchRecord | null,
  setMatch: Dispatch<SetStateAction<MatchRecord | null>>,
  connected: boolean,
) {
  const wasConnectedRef = useRef(connected);

  useEffect(() => {
    const reconnected = connected && !wasConnectedRef.current;
    wasConnectedRef.current = connected;
    const shouldPoll = !connected || !match || match.state.status === 'completed';
    if (!shouldPoll && !reconnected) return;

    let stopped = false;
    const fetchActive = async () => {
      try {
        const active = await fetchActiveMatch();
        if (stopped) return;
        if (!active) {
          // Keep the completed match visible so the TV can show its winner.
          // A later active match will replace it when the next match starts.
          const hasWinner = Boolean(match?.state.status === 'completed' && match.state.winnerId);
          if (match && !hasWinner) setMatch(null);
          return;
        }
        if (
          !match ||
          active.id !== match.id ||
          active.state.version !== match.state.version ||
          active.state.status !== match.state.status
        ) setMatch(active);
      } catch {}
    };
    void fetchActive();
    const id = shouldPoll ? window.setInterval(fetchActive, 3000) : null;
    return () => {
      stopped = true;
      if (id !== null) window.clearInterval(id);
    };
  }, [connected, match, setMatch]);
}
