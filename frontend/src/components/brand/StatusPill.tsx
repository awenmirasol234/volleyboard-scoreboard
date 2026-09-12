import type { ReactNode } from 'react';

export function StatusPill({ children, tone = 'muted' }: { children: ReactNode; tone?: 'muted' | 'live' | 'warning' }) {
  return <span className={'status-pill status-' + tone} role="status" aria-live="polite"><span className="status-dot" aria-hidden="true" />{children}</span>;
}
