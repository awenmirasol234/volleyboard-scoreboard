import { useEffect, useState } from 'react';

export type ThemeMode = 'system' | 'light' | 'dark';
export type ResolvedTheme = 'light' | 'dark';

const STORAGE_KEY = 'volleyball-theme';

function isThemeMode(value: string | null): value is ThemeMode {
  return value === 'system' || value === 'light' || value === 'dark';
}

function systemTheme(): ResolvedTheme {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function storedMode(): ThemeMode {
  if (typeof window === 'undefined') return 'system';
  const saved = window.localStorage.getItem(STORAGE_KEY);
  return isThemeMode(saved) ? saved : 'system';
}

function applyTheme(mode: ThemeMode): ResolvedTheme {
  const resolved = mode === 'system' ? systemTheme() : mode;
  document.documentElement.dataset.theme = resolved;
  document.documentElement.dataset.themePreference = mode;
  document.documentElement.style.colorScheme = resolved;
  return resolved;
}

if (typeof window !== 'undefined') applyTheme(storedMode());

export function useTheme() {
  const [mode, setModeState] = useState<ThemeMode>(storedMode);
  const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>(() => applyTheme(storedMode()));

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, mode);
    setResolvedTheme(applyTheme(mode));
  }, [mode]);

  useEffect(() => {
    if (mode !== 'system') return;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => setResolvedTheme(applyTheme('system'));
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, [mode]);

  const setMode = (next: ThemeMode) => setModeState(next);
  const cycleMode = () => setModeState(mode === 'system' ? 'light' : mode === 'light' ? 'dark' : 'system');

  return { mode, resolvedTheme, setMode, cycleMode };
}
