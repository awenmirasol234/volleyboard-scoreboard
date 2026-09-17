import type { MatchAnimationEvent } from '../../match';
import { EventBrand, StatusPill } from '../../../components/brand';
import { ThemeToggle } from '../../theme';

export function TvWaitingScreen({ connected, animation }: { connected: boolean; animation: MatchAnimationEvent | null }) {
  return (
    <div className="tv-waiting">
      <header className="tv-header">
        <EventBrand sportLabel="VOLLEYBALL" />
      </header>
      <div className="tv-waiting-body">
        <div className="waiting-ring" />
        <h1>Waiting for the court</h1>
        <p>Open a match on the controller to begin the live display.</p>
        <span key={animation?.type === 'connection-restored' || animation?.type === 'connection-lost' ? animation.key : 'connection'} className={animation?.type === 'connection-restored' ? 'is-connection-restored' : animation?.type === 'connection-lost' ? 'is-connection-lost' : ''}>
          <StatusPill tone={connected ? 'live' : 'warning'}>{connected ? 'Connected' : 'Connecting to controller'}</StatusPill>
        </span>
      </div>
      <footer className="tv-footer">
        <div className="tv-footer-actions">
          <ThemeToggle />
        </div>
      </footer>
    </div>
  );
}
