import { useEffect } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import type { MatchRecord } from '@volley/shared';
import { fetchActiveMatch } from '../../../services/match.api';

export function useActiveMatchPolling(
  match: MatchRecord | null,
  setMatch: Dispatch<SetStateAction<MatchRecord | null>>,
) {
  useEffect(() => {
    if (match && match.state.status !== 'completed') return;
    let stopped = false;
    const fetchActive = async () => {
      try {
        const active = await fetchActiveMatch();
        if (stopped) return;
        if (!active) {
          if (match?.state.status === 'completed') setMatch(null);
          return;
        }
        if (!match || active.id !== match.id) setMatch(active);
      } catch {}
    };
    void fetchActive();
    const id = window.setInterval(fetchActive, 3000);
    return () => {
      stopped = true;
      window.clearInterval(id);
    };
  }, [match, setMatch]);
}
