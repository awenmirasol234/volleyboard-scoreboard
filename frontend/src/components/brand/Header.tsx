import type { MatchRecord } from '@volley/shared';
import type { MatchAnimationEvent } from '../../features/match';
import { EventBrand } from './EventBrand';
import { ThemeToggle } from '../../features/theme';

export function Header({ mode, match, connected = true }: { mode: 'control' | 'view'; match?: MatchRecord | null; connected?: boolean; animation?: MatchAnimationEvent | null }) {
  return (
    <header className={'app-header ' + (connected ? 'is-connected' : 'is-reconnecting')}>
      {!(mode === 'control' && match) && <ThemeToggle />}
      <EventBrand />
    </header>
  );
}
