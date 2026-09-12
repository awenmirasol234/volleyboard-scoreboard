import { useCallback, useEffect, useState } from 'react';
import type { MatchRecord, Team } from '@volley/shared';
import { api } from '../lib/api';
import { useLiveMatch } from '../hooks/useLiveMatch';
import { StatusPill, TeamLogo } from '../components/Brand';

function TvTeam({ team, score }: { team: Team; score: number }) {
  return (
    <section className="tv-team">
      <div className="tv-team-heading">
        <TeamLogo team={team} size="large" />
        <div>
          <span>TEAM</span>
          <h2>{team.name}</h2>
        </div>
      </div>
      <div className="tv-score" aria-live="polite" aria-atomic="true" aria-label={team.name + ' score'}>{score}</div>
    </section>
  );
}

export function ViewDisplay() {
  const [match, setMatch] = useState<MatchRecord | null>(null);
  const [teams, setTeams] = useState<Team[]>([]);
  const [connected, setConnected] = useState(false);
  useEffect(() => { void api<Team[]>('/api/teams').then(setTeams); }, []);
  const onMatch = useCallback((next: MatchRecord) => { setMatch(next); setConnected(true); }, []);
  const onStatus = useCallback((next: boolean) => setConnected(next), []);
  useLiveMatch(null, onMatch, onStatus);
  useEffect(() => {
    if (match && match.state.status !== 'completed') return;
    let stopped = false;
    const fetchActive = async () => {
      try {
        const active = await api<MatchRecord | null>('/api/matches/active');
        if (stopped) return;
        if (!active) {
          if (match?.state.status === 'completed') setMatch(null);
          return;
        }
        if (!match || active.id !== match.id) setMatch(active);
      } catch {}
    };
    void fetchActive();
    const id = window.setInterval(fetchActive, 3000);
    return () => {
      stopped = true;
      window.clearInterval(id);
    };
  }, [match]);
  const team = (id: string) => teams.find((item) => item.id === id);
  const [isFullscreen, setIsFullscreen] = useState(() => Boolean(document.fullscreenElement));
  useEffect(() => {
    const onFullscreenChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);
  const toggleFullscreen = useCallback(() => {
    if (document.fullscreenElement) {
      void document.exitFullscreen?.().catch(() => undefined);
    } else {
      void document.documentElement.requestFullscreen?.().catch(() => undefined);
    }
  }, []);

  if (!match || teams.length < 2) {
    return (
      <div className="tv-waiting">
        <header className="tv-header">
          <div className="tv-event-brand tv-event-brand--with-logos">
            <img src="/logos/ctu.png" alt="CTU logo" className="tv-header-logo" />
            <div><strong style={{ color: 'var(--arena-text)' }}>DaugSaulog</strong><em style={{ color: 'var(--accent-strong)' }}>2026</em></div>
            <img src="/logos/daugsaulog.png" alt="DaugSaulog 2026 logo" className="tv-header-logo" />
          </div>
        </header>
        <div className="tv-waiting-body">
          <div className="waiting-ring" />
          <h1>Waiting for the court</h1>
          <p>Open a match on the controller to begin the live display.</p>
          <StatusPill tone={connected ? 'live' : 'warning'}>{connected ? 'Connected' : 'Connecting to controller'}</StatusPill>
        </div>
      </div>
    );
  }

  const state = match.state;
  const left = team(state.leftTeamId)!;
  const right = team(state.rightTeamId)!;
  const score = state.setScores.find((item) => item.set === state.currentSet) ?? { teamA: 0, teamB: 0 };
  const scoreFor = (id: string) => id === state.teamAId ? score.teamA : score.teamB;
  const setsFor = (id: string) => state.setsWon[id] ?? 0;
  const leftSets = setsFor(left.id);
  const rightSets = setsFor(right.id);
  const matchStatus = state.status === 'completed'
    ? 'MATCH COMPLETE'
    : state.status === 'set-break'
      ? 'SET ' + state.currentSet + ' COMPLETE'
      : state.status === 'setup'
        ? 'MATCH STARTING SOON'
        : '';

  return (
    <div className="tv-page">
      <header className="tv-header">
        <div className="tv-event-brand tv-event-brand--with-logos">
          <img src="/logos/ctu.png" alt="CTU logo" className="tv-header-logo" />
          <div><strong style={{ color: 'var(--arena-text)' }}>DaugSaulog</strong><em style={{ color: 'var(--accent-strong)' }}>2026</em></div>
          <img src="/logos/daugsaulog.png" alt="DaugSaulog 2026 logo" className="tv-header-logo" />
        </div>
      </header>
      <main className="tv-main">
        {state.activeTimeoutTeamId && <div className="tv-state-line"><span>TIMEOUT IN PROGRESS</span><span>{team(state.activeTimeoutTeamId)?.name}</span></div>}
        <div className="tv-score-grid">
          <TvTeam team={left} score={scoreFor(left.id)} />
          <div className="tv-center">
            <div className="tv-score-title">MATCH SCORE</div>
            <div className="tv-series-score">
              <span aria-label={left.name + ' sets won'}>{leftSets}</span>
              <b aria-hidden="true">—</b>
              <span aria-label={right.name + ' sets won'}>{rightSets}</span>
            </div>
            <div className="tv-set-table" aria-label="Set scores">
              <div className="tv-table-head"><span>{left.name}</span><span>SET</span><span>{right.name}</span></div>
              {state.setScores.map((set) => (
                <div className={'tv-table-row ' + (set.set === state.currentSet ? 'current ' : '') + (set.winnerId ? 'winner' : '')} key={set.set}>
                  <span>{set.teamA}</span><span>{set.set}</span><span>{set.teamB}</span>
                </div>
              ))}
            </div>
            {matchStatus && <div className="tv-match-status" aria-live="polite">{matchStatus}</div>}
          </div>
          <TvTeam team={right} score={scoreFor(right.id)} />
        </div>
        <div className="tv-footer">
          <div className="tv-footer-actions">
            <button type="button" aria-label={isFullscreen ? 'Exit full screen' : 'Enter full screen'} onClick={toggleFullscreen}>{isFullscreen ? 'EXIT FULL SCREEN ⛶' : 'FULL SCREEN ⛶'}</button>
          </div>
        </div>
      </main>
    </div>
  );
}
