import { useCallback, useEffect, useState } from 'react';
import { getMuted, setMuted as persistMuted, STORAGE_KEY } from '../../../services/sound/storage';

type HookTuple = [boolean, (next: boolean) => void, () => boolean];
type HookReturn = HookTuple & { muted: boolean; setMuted: (next: boolean) => void; toggleMuted: () => boolean };

export function useSoundMuted(): HookReturn {
  const [muted, setMutedState] = useState(() => {
    if (typeof window === 'undefined') return false;
    try {
      return getMuted();
    } catch {
      try {
        return localStorage.getItem(STORAGE_KEY) === 'true';
      } catch {
        return false;
      }
    }
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const sync = () => {
      try {
        setMutedState(getMuted());
      } catch {
        try {
          setMutedState(localStorage.getItem(STORAGE_KEY) === 'true');
        } catch {
          // Storage can be unavailable in private browsing contexts.
        }
      }
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) sync();
    };
    const onCustom = () => sync();
    window.addEventListener('storage', onStorage);
    window.addEventListener('volley:sound-muted-change', onCustom as EventListener);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('volley:sound-muted-change', onCustom as EventListener);
    };
  }, []);

  const setMuted = useCallback((next: boolean) => {
    persistMuted(next);
    setMutedState(next);
  }, []);

  const toggleMuted = useCallback(() => {
    let next: boolean;
    try {
      next = !getMuted();
    } catch {
      next = !muted;
    }
    persistMuted(next);
    setMutedState(next);
    return next;
  }, [muted]);

  const result = [muted, setMuted, toggleMuted] as HookReturn;
  result.muted = muted;
  result.setMuted = setMuted;
  result.toggleMuted = toggleMuted;
  return result;
}
