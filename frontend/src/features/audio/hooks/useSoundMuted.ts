import { useCallback, useEffect, useState } from 'react';
import { getMuted, getStorageKey, setActiveSoundScope, setMuted as persistMuted, type SoundScope } from '../services/storage';

type HookTuple = [boolean, (next: boolean) => void, () => boolean];
type HookReturn = HookTuple & { muted: boolean; setMuted: (next: boolean) => void; toggleMuted: () => boolean };

export function useSoundMuted(scope: SoundScope): HookReturn {
  setActiveSoundScope(scope);
  const [muted, setMutedState] = useState(() => {
    if (typeof window === 'undefined') return scope === 'tv';
    try {
      return getMuted(scope);
    } catch {
      return scope === 'tv';
    }
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const sync = () => {
      setActiveSoundScope(scope);
      setMutedState(getMuted(scope));
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === getStorageKey(scope)) sync();
    };
    const onCustom = (event: Event) => {
      const detail = (event as CustomEvent<{ scope?: SoundScope }>).detail;
      if (!detail?.scope || detail.scope === scope) sync();
    };
    window.addEventListener('storage', onStorage);
    window.addEventListener('volley:sound-muted-change', onCustom as EventListener);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('volley:sound-muted-change', onCustom as EventListener);
    };
  }, [scope]);

  const setMuted = useCallback((next: boolean) => {
    persistMuted(next, scope);
    setMutedState(next);
  }, [scope]);

  const toggleMuted = useCallback(() => {
    let next: boolean;
    try {
      next = !getMuted(scope);
    } catch {
      next = !muted;
    }
    persistMuted(next, scope);
    setMutedState(next);
    return next;
  }, [muted, scope]);

  const result = [muted, setMuted, toggleMuted] as HookReturn;
  result.muted = muted;
  result.setMuted = setMuted;
  result.toggleMuted = toggleMuted;
  return result;
}
