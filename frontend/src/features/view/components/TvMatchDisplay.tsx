import { DEFAULT_MATCH_CONFIG } from '@volley/shared';
import type { MatchRecord, Team } from '@volley/shared';
import { unlockSounds } from '../../audio';
import type { MatchAnimationEvent } from '../../match';
import { EventBrand } from '../../../components/brand';
import { AppIcon } from '../../../components/ui/AppIcon';
import { useWifiSsid } from '../../../hooks/useWifiSsid';
import { ThemeToggle } from '../../theme';
import { TvSetTable } from './TvSetTable';
import { TvTeam } from './TvTeam';

export function TvMatchDisplay({
  match,
  teams,
  animation,
  muted,
  toggleMuted,
  isFullscreen,
  toggleFullscreen,
}: {
  match: MatchRecord;
  teams: Team[];
  animation: MatchAnimationEvent | null;
  muted: boolean;
  toggleMuted: () => boolean;
  isFullscreen: boolean;
  toggleFullscreen: () => void;
}) {
  const state = match.state;
  const config = state.config ?? DEFAULT_MATCH_CONFIG;
  const team = (id: string) => teams.find((item) => item.id === id);
  const left = team(state.leftTeamId)!;
  const right = team(state.rightTeamId)!;
  const score = state.setScores.find((item) => item.set === state.currentSet) ?? { teamA: 0, teamB: 0 };
  const scoreFor = (id: string) => id === state.teamAId ? score.teamA : score.teamB;
  const setsFor = (id: string) => state.setsWon[id] ?? 0;
  const leftSets = setsFor(left.id);
  const rightSets = setsFor(right.id);
  const winner = state.winnerId ? team(state.winnerId) : undefined;
  const ssid = useWifiSsid();
  const isSetup = state.status === 'setup';
  const displaySet = Number.isFinite(state.currentSet) && state.currentSet > 0 ? state.currentSet : 1;
  const matchStatus = state.status === 'completed'
    ? 'MATCH COMPLETE'
    : state.status === 'set-break'
      ? 'SET ' + state.currentSet + ' COMPLETE'
      : state.status === 'setup'
        ? 'MATCH STARTING SOON'
        : '';

  return (
    <div className={'tv-page ' + (isSetup ? 'tv-page--setup ' : '') + (animation ? 'tv-page--' + animation.type : '')}>
      <header className="tv-header">
        <EventBrand sportLabel="VOLLEYBALL" />
      </header>
      <main className="tv-main">
        {state.activeTimeoutTeamId && <div key={animation?.type === 'timeout-start' ? animation.key : 'timeout'} className={'tv-state-line ' + (animation?.type === 'timeout-start' ? 'is-timeout-starting' : animation?.type === 'timeout-end' ? 'is-timeout-ending' : '')}><span className="tv-state-line__label"><AppIcon name="timer" size={20} /><span>TIMEOUT IN PROGRESS</span></span><span>{team(state.activeTimeoutTeamId)?.name}</span></div>}
        <div className="tv-score-grid">
          <TvTeam team={left} score={scoreFor(left.id)} hideScore={isSetup} winner={state.status === 'completed' && state.winnerId === left.id} animation={animation} />
          <div className="tv-center">
            {isSetup && <div className="tv-vs" aria-label="Versus">VS.</div>}
            {!isSetup && <div className="tv-set-label" aria-live="polite">SET {displaySet}</div>}
            {!isSetup && <div className="tv-score-title">MATCH SCORE</div>}
            {!isSetup && (
              <div className="tv-series-score">
                <span aria-label={left.name + ' sets won'}>{leftSets}</span>
                <b aria-hidden="true">—</b>
                <span aria-label={right.name + ' sets won'}>{rightSets}</span>
              </div>
            )}
            {!isSetup && state.setScores[0]?.winnerId && <TvSetTable sets={state.setScores} leftName={left.name} rightName={right.name} currentSet={state.currentSet} animation={animation} leftTeamId={state.leftTeamId} teamAId={state.teamAId} />}
            {matchStatus && <div className={'tv-match-status ' + (animation?.type === 'match-complete' ? 'is-match-complete' : '')} aria-live="polite">{matchStatus}</div>}
            {state.status === 'completed' && winner && (
              <div className={'tv-match-winner ' + (animation?.type === 'match-complete' ? 'is-match-complete' : '')} aria-live="polite">
                <AppIcon name="trophy" size={30} />
                <span>WINNER</span>
                <strong>{winner.name}</strong>
              </div>
            )}
          </div>
          <TvTeam team={right} score={scoreFor(right.id)} hideScore={isSetup} winner={state.status === 'completed' && state.winnerId === right.id} animation={animation} />
        </div>
        <div className="tv-footer">
          <div className="tv-footer-wifi" role="status" aria-label={ssid ? 'Connected Wi-Fi network ' + ssid : 'Wi-Fi disconnected'} title={ssid ? 'Connected to ' + ssid : 'Not connected to Wi-Fi'}>
            <AppIcon name="wifi" size={18} />
            <span>{ssid ?? 'NO WI-FI'}</span>
          </div>
          <div className="tv-footer-actions">
            <ThemeToggle />
            <button
              type="button"
              aria-pressed={muted}
              aria-label={muted ? 'Unmute sounds' : 'Mute sounds'}
              title={muted ? 'Sound muted — click to unmute' : 'Sound on — click to mute'}
              onClick={() => {
                unlockSounds();
                toggleMuted();
              }}
            >
              <AppIcon name={muted ? 'volume_off' : 'volume_up'} size={18} />
              <span>{muted ? 'MUTED' : 'SOUND'}</span>
            </button>
            <button
              type="button"
              aria-label={isFullscreen ? 'Exit full screen' : 'Enter full screen'}
              onClick={() => {
                unlockSounds();
                toggleFullscreen();
              }}
            >
              <AppIcon name={isFullscreen ? 'fullscreen_exit' : 'fullscreen'} size={18} />
              <span>{isFullscreen ? 'EXIT FULL SCREEN' : 'FULL SCREEN'}</span>
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
