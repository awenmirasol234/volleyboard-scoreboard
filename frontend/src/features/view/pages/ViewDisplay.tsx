import { useCallback, useEffect, useState } from 'react';
import { DEFAULT_MATCH_CONFIG } from '@volley/shared';
import type { MatchRecord, Team } from '@volley/shared';
import { fetchTeams, useLiveMatch, useMatchAnimation, useMatchSounds } from '../../match';
import { unlockSounds } from '../../../services/sound';
import { useSoundMuted } from '../../audio';
import { EventBrand, StatusPill } from '../../../components/brand';
import { useFullscreen } from '../hooks/useFullscreen';
import { useActiveMatchPolling } from '../hooks/useActiveMatchPolling';
import { CurtainIntro } from '../components/CurtainIntro';
import { TvSetTable } from '../components/TvSetTable';
import { TvTeam } from '../components/TvTeam';

export function ViewDisplay() {
  const [match, setMatch] = useState<MatchRecord | null>(null);
  const [teams, setTeams] = useState<Team[]>([]);
  const [connected, setConnected] = useState(false);
  const [curtainKey, setCurtainKey] = useState('waiting');
  const [muted, , toggleMuted] = useSoundMuted('tv');
  useEffect(() => { void fetchTeams().then(setTeams); }, []);
  const onMatch = useCallback((next: MatchRecord) => { setMatch(next); setConnected(true); }, []);
  const onStatus = useCallback((next: boolean) => setConnected(next), []);
  useLiveMatch(null, onMatch, onStatus);
  useActiveMatchPolling(match, setMatch, connected);
  useMatchSounds(match);
  const animation = useMatchAnimation(match, connected);
  const team = (id: string) => teams.find((item) => item.id === id);
  const { isFullscreen, toggleFullscreen } = useFullscreen();

  
  
  
  
  const activeMatchId = match?.id ?? null;
  if (activeMatchId && activeMatchId !== curtainKey) setCurtainKey(activeMatchId);
  const hasCompletedWinner = Boolean(
    match?.state.status === 'completed' &&
    match.state.winnerId &&
    teams.some((item) => item.id === match.state.winnerId),
  );

  if (!match || teams.length < 2 || (match.state.status === 'completed' && !hasCompletedWinner)) {
    return (
      <>
        <CurtainIntro key={curtainKey} />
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
        </div>
      </>
    );
  }

  const state = match.state;
  const config = state.config ?? DEFAULT_MATCH_CONFIG;
  const left = team(state.leftTeamId)!;
  const right = team(state.rightTeamId)!;
  const score = state.setScores.find((item) => item.set === state.currentSet) ?? { teamA: 0, teamB: 0 };
  const scoreFor = (id: string) => id === state.teamAId ? score.teamA : score.teamB;
  const setsFor = (id: string) => state.setsWon[id] ?? 0;
  const leftSets = setsFor(left.id);
  const rightSets = setsFor(right.id);
  const winner = state.winnerId ? team(state.winnerId) : undefined;
  const isSetup = state.status === 'setup';
  const matchStatus = state.status === 'completed'
    ? 'MATCH COMPLETE'
    : state.status === 'set-break'
      ? 'SET ' + state.currentSet + ' COMPLETE'
      : state.status === 'setup'
        ? 'MATCH STARTING SOON'
        : '';

  return (
    <>
      <CurtainIntro key={curtainKey} />
      <div className={'tv-page ' + (isSetup ? 'tv-page--setup ' : '') + (animation ? 'tv-page--' + animation.type : '')}>
        <header className="tv-header">
          <EventBrand sportLabel="VOLLEYBALL" />
        </header>
        <main className="tv-main">
          {state.activeTimeoutTeamId && <div key={animation?.type === 'timeout-start' ? animation.key : 'timeout'} className={'tv-state-line ' + (animation?.type === 'timeout-start' ? 'is-timeout-starting' : animation?.type === 'timeout-end' ? 'is-timeout-ending' : '')}><span>TIMEOUT IN PROGRESS</span><span>{team(state.activeTimeoutTeamId)?.name}</span></div>}
          <div className="tv-score-grid">
            <TvTeam team={left} score={scoreFor(left.id)} hideScore={isSetup} winner={state.status === 'completed' && state.winnerId === left.id} animation={animation} />
            <div className="tv-center">
              {isSetup && <div className="tv-vs" aria-label="Versus">VS.</div>}
              {!isSetup && <div className="tv-score-title">MATCH SCORE</div>}
              {!isSetup && (
                <div className="tv-series-score">
                  <span aria-label={left.name + ' sets won'}>{leftSets}</span>
                  <b aria-hidden="true">—</b>
                  <span aria-label={right.name + ' sets won'}>{rightSets}</span>
                </div>
              )}
              {!isSetup && state.setScores[0]?.winnerId && <TvSetTable sets={state.setScores} leftName={left.name} rightName={right.name} currentSet={state.currentSet} animation={animation} />}
              {matchStatus && <div className={'tv-match-status ' + (animation?.type === 'match-complete' ? 'is-match-complete' : '')} aria-live="polite">{matchStatus}</div>}
              {state.status === 'completed' && winner && (
                <div className={'tv-match-winner ' + (animation?.type === 'match-complete' ? 'is-match-complete' : '')} aria-live="polite">
                  <span>WINNER</span>
                  <strong>{winner.name}</strong>
                </div>
              )}
            </div>
            <TvTeam team={right} score={scoreFor(right.id)} hideScore={isSetup} winner={state.status === 'completed' && state.winnerId === right.id} animation={animation} />
          </div>
          <div className="tv-footer">
            <div className="tv-footer-actions">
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
                {muted ? '🔇 MUTED' : '🔊 SOUND'}
              </button>
              <button
                type="button"
                aria-label={isFullscreen ? 'Exit full screen' : 'Enter full screen'}
                onClick={() => {
                  unlockSounds();
                  toggleFullscreen();
                }}
              >
                {isFullscreen ? 'EXIT FULL SCREEN ⛶' : 'FULL SCREEN ⛶'}
              </button>
            </div>
          </div>
        </main>
      </div>
    </>
  );
}
