import type { MatchRecord } from '@volley/shared';
import { StatusPill } from './StatusPill';
import type { MatchAnimationEvent } from '../../features/match';
import { EventBrand } from './EventBrand';
import { ThemeToggle } from '../../features/theme';

export function Header({ mode, match, connected = true, animation }: { mode: 'control' | 'view'; match?: MatchRecord | null; connected?: boolean; animation?: MatchAnimationEvent | null }) {
  const isConnectionAnimation = animation?.type === 'connection-restored' || animation?.type === 'connection-lost';
  return (
    <header className={'app-header ' + (connected ? 'is-connected' : 'is-reconnecting')}>
      {!(mode === 'control' && match) && <ThemeToggle />}
      <EventBrand />
      {mode === 'control' && match && <span key={isConnectionAnimation ? animation.key : 'connection'} className={'header-connection-status ' + (animation?.type === 'connection-restored' ? 'is-connection-restored' : animation?.type === 'connection-lost' ? 'is-connection-lost' : '')}><StatusPill tone={connected ? 'live' : 'warning'}>{connected ? 'Live' : 'Reconnecting'}</StatusPill></span>}
    </header>
  );
}
