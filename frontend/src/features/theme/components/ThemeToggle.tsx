import { AppIcon } from '../../../components/ui/AppIcon';
import { useTheme } from '../hooks/useTheme';

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const isLight = theme === 'light';
  return (
    <button
      type="button"
      className="theme-toggle"
      aria-pressed={isLight}
      aria-label={isLight ? 'Switch to dark mode' : 'Switch to light mode'}
      title={isLight ? 'Light mode on — switch to dark' : 'Dark mode on — switch to light'}
      onClick={toggleTheme}
    >
      <AppIcon name={isLight ? 'dark_mode' : 'light_mode'} size={22} />
    </button>
  );
}
