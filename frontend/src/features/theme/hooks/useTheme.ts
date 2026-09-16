import { useCallback, useEffect, useState } from 'react';
import { THEME_CHANGE_EVENT, THEME_STORAGE_KEY, getTheme, setTheme as persistTheme, toggleTheme as persistToggle, type Theme } from '../services/storage';

export function useTheme() {
  const [theme, setThemeState] = useState<Theme>(() => getTheme());

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const sync = () => setThemeState(getTheme());
    const onStorage = (event: StorageEvent) => {
      if (event.key === THEME_STORAGE_KEY) sync();
    };
    const onCustom = () => sync();
    window.addEventListener('storage', onStorage);
    window.addEventListener(THEME_CHANGE_EVENT, onCustom);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener(THEME_CHANGE_EVENT, onCustom);
    };
  }, []);

  const setTheme = useCallback((next: Theme) => {
    persistTheme(next);
    setThemeState(next);
  }, []);

  const toggleTheme = useCallback(() => {
    const next = persistToggle();
    setThemeState(next);
    return next;
  }, []);

  return { theme, setTheme, toggleTheme };
}
