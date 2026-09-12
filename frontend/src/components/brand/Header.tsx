import type { MatchRecord } from '@volley/shared';
import { StatusPill } from './StatusPill';
import { ThemeToggle } from './ThemeToggle';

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
