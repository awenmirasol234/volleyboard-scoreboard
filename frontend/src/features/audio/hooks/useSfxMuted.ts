import { useCallback, useEffect, useState } from 'react';
import { SFX_MUTED_EVENT, SFX_MUTED_KEY, getSfxMuted, setSfxMuted as persistSfxMuted } from '../services/storage';

type HookTuple = [boolean, (next: boolean) => void, () => boolean];
type HookReturn = HookTuple & { muted: boolean; setMuted: (next: boolean) => void; toggleMuted: () => boolean };

export function useSfxMuted(): HookReturn {
  const [muted, setMutedState] = useState(() => {
    if (typeof window === 'undefined') return false;
    try {
      return getSfxMuted();
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const sync = () => {
      setMutedState(getSfxMuted());
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === SFX_MUTED_KEY) sync();
    };
    const onCustom = () => sync();
    window.addEventListener('storage', onStorage);
    window.addEventListener(SFX_MUTED_EVENT, onCustom);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener(SFX_MUTED_EVENT, onCustom);
    };
  }, []);

  const setMuted = useCallback((next: boolean) => {
    persistSfxMuted(next);
    setMutedState(next);
  }, []);

  const toggleMuted = useCallback(() => {
    let next: boolean;
    try {
      next = !getSfxMuted();
    } catch {
      next = !muted;
    }
    persistSfxMuted(next);
    setMutedState(next);
    return next;
  }, [muted]);

  const result = [muted, setMuted, toggleMuted] as HookReturn;
  result.muted = muted;
  result.setMuted = setMuted;
  result.toggleMuted = toggleMuted;
  return result;
}
