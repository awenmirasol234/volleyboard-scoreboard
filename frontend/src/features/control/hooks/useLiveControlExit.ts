import { useCallback } from 'react';
import { abortMatch, deleteMatch, endMatch } from '../../match';

export function useLiveControlExit(matchId: string, status: string, onNewMatch: (() => void) | undefined, setError: (message: string) => void) {
  return useCallback(async () => {
    if (!window.confirm('Exit to setup? The match will be ended and the TV will return to waiting.')) return;
    if (status === 'completed') {
      setError('');
      try {
        await abortMatch(matchId);
      } catch {
        try { await deleteMatch(matchId); } catch {}
      }
      if (onNewMatch) onNewMatch(); else window.location.reload();
      return;
    }
    setError('');
    try {
      await endMatch(matchId);
      if (onNewMatch) onNewMatch(); else window.location.reload();
    } catch (e) {
      try {
        try {
          await abortMatch(matchId);
        } catch {
          await deleteMatch(matchId);
        }
        if (onNewMatch) onNewMatch(); else window.location.reload();
      } catch (e2) {
        setError(e2 instanceof Error ? e2.message : 'Action failed');
      }
    }
  }, [matchId, onNewMatch, setError, status]);
}
