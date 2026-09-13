import type { MatchRecord } from '@volley/shared';

export function Header({ mode, match, connected = true }: { mode: 'control' | 'view'; match?: MatchRecord | null; connected?: boolean }) {
  return (
    <header className="app-header">
      <div className="tv-event-brand tv-event-brand--with-logos">
        <img src="/logos/ctu.png" alt="CTU logo" className="tv-header-logo" />
        <div><strong style={{ color: 'var(--arena-text)' }}>Daug-Saulog</strong><em style={{ color: 'var(--accent-strong)' }}>2026</em></div>
        <img src="/logos/daugsaulog.png" alt="Daug-Saulog 2026 logo" className="tv-header-logo" />
      </div>
    </header>
  );
}
