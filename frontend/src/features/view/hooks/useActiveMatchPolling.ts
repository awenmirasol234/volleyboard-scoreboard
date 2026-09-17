import { useEffect, useRef } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import type { MatchRecord } from '@volley/shared';
import { fetchDisplayMatch } from '../../match';

export function useActiveMatchPolling(
  match: MatchRecord | null,
  setMatch: Dispatch<SetStateAction<MatchRecord | null>>,
  connected: boolean,
) {
  const matchRef = useRef(match);
  matchRef.current = match;
  useEffect(() => {
    let stopped = false;
    const fetchDisplay = async () => {
      try {
        const active = await fetchDisplayMatch();
        if (stopped) return;
        const current = matchRef.current;
        if (!active) {
          if (current) setMatch(null);
          return;
        }
        if (!current) {
          setMatch(active);
          return;
        }
        if (active.id !== current.id) {
          setMatch(active);
          return;
        }
        if (active.state.version > current.state.version) setMatch(active);
      } catch {}
    };
    void fetchDisplay();
    const id = window.setInterval(fetchDisplay, 3000);
    return () => {
      stopped = true;
      window.clearInterval(id);
    };
  }, [connected, setMatch]);
}
