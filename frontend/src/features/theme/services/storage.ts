export type Theme = 'light' | 'dark';

export const THEME_STORAGE_KEY = 'volley:theme';
export const THEME_CHANGE_EVENT = 'volley:theme-change';

function isTheme(value: string | null): value is Theme {
  return value === 'light' || value === 'dark';
}

export function getTheme(): Theme {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') return 'dark';
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    if (isTheme(stored)) return stored;
  } catch {}
  return 'dark';
}

export function applyTheme(theme: Theme): void {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset.theme = theme;
  try {
    document.documentElement.style.colorScheme = theme;
  } catch {}
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', theme === 'light' ? '#f6f7f4' : '#101916');
}

function dispatchThemeChange(theme: Theme): void {
  if (typeof window === 'undefined') return;
  try {
    window.dispatchEvent(new CustomEvent(THEME_CHANGE_EVENT, { detail: { theme } }));
  } catch {}
}

export function setTheme(next: Theme): void {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, next);
  } catch {}
  applyTheme(next);
  dispatchThemeChange(next);
}

export function toggleTheme(): Theme {
  const next: Theme = getTheme() === 'light' ? 'dark' : 'light';
  setTheme(next);
  return next;
}

export function initTheme(): Theme {
  const theme = getTheme();
  applyTheme(theme);
  return theme;
}
