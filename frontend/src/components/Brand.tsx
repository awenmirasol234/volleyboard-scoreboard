import type { ReactNode } from 'react';
import type { MatchRecord, Team } from '@volley/shared';
import { useTheme } from '../hooks/useTheme';

export function TeamLogo({ team, size = 'normal' }: { team: Team; size?: 'normal' | 'large' }) {
  return <div className={size === 'large' ? 'team-logo team-logo-large' : 'team-logo'}><img src={team.logo} alt={team.name + ' logo'} /></div>;
}

export function StatusPill({ children, tone = 'muted' }: { children: ReactNode; tone?: 'muted' | 'live' | 'warning' }) {
  return <span className={'status-pill status-' + tone} role="status" aria-live="polite"><span className="status-dot" aria-hidden="true" />{children}</span>;
}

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

export function Header({ mode, match, connected = true }: { mode: 'control' | 'view'; match?: MatchRecord | null; connected?: boolean }) {
  return (
    <header className="app-header">
      <div className="brand-lockup"><span className="brand-mark">◒</span><span>SIDELINE</span><span className="brand-slash">/</span><span>VOLLEYBALL</span></div>
      <div className="header-meta">
        <StatusPill tone={connected ? 'live' : 'warning'}>{mode === 'control' ? (connected ? 'Controller online' : 'Reconnecting') : (connected ? 'Live feed' : 'Offline')}</StatusPill>
        {match?.state.status === 'completed' && <StatusPill tone="warning">Final</StatusPill>}
        <ThemeToggle />
      </div>
    </header>
  );
}
