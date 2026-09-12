import { useTheme } from '../../hooks/useTheme';

export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const { mode, cycleMode } = useTheme();
  const label = mode === 'system' ? 'AUTO' : mode.toUpperCase();
  return (
    <button
      className={compact ? 'theme-toggle theme-toggle-compact' : 'theme-toggle'}
      type="button"
      onClick={cycleMode}
      aria-label={'Switch theme, currently ' + label.toLowerCase()}
      title="Cycle system, light, and dark themes"
    >
      <span className="theme-toggle-icon" aria-hidden="true">◐</span>
      <span>{compact ? label : 'THEME / ' + label}</span>
    </button>
  );
}
