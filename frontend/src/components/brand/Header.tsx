import type { MatchRecord } from '@volley/shared';
import { StatusPill } from './StatusPill';

export function Header({ mode, match, connected = true }: { mode: 'control' | 'view'; match?: MatchRecord | null; connected?: boolean }) {
  return (
    <header className="app-header" style={mode === 'control' ? { justifyContent: 'flex-end' } : undefined}>
      {mode === 'view' && <div className="brand-lockup"><span className="brand-mark">◒</span><span>VOLLEYBALL</span></div>}
      <div className="header-meta">
        <StatusPill tone={connected ? 'live' : 'warning'}>{mode === 'control' ? (connected ? 'Controller online' : 'Reconnecting') : (connected ? 'Live feed' : 'Offline')}</StatusPill>
        {match?.state.status === 'completed' && <StatusPill tone="warning">Final</StatusPill>}
      </div>
    </header>
  );
}
