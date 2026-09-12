import { useCallback, useEffect, useState } from 'react';
import type { MatchAction, MatchRecord, Team } from '@volley/shared';
import { api } from '../lib/api';
import { useLiveMatch } from '../hooks/useLiveMatch';
import { Header, StatusPill } from '../components/Brand';
import { ScorePanel } from '../components/Scoreboard';

export function LiveControl({ match, teams, onMatch }: { match: MatchRecord; teams: Team[]; onMatch: (match: MatchRecord) => void }) {
  const [connected, setConnected] = useState(true);
  const [error, setError] = useState('');
  const state = match.state;
  const team = (id: string) => teams.find((item) => item.id === id)!;
  const left = team(state.leftTeamId);
  const right = team(state.rightTeamId);
  const send = useCallback(async (action: MatchAction, confirmText?: string) => {
    if (confirmText && !window.confirm(confirmText)) return;
    setError('');
    try {
      onMatch(await api<MatchRecord>('/api/matches/' + match.id + '/actions', {
        method: 'POST',
        body: JSON.stringify({ action }),
      }));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Action failed');
    }
  }, [match.id, onMatch]);

  useLiveMatch(match, undefined, (next) => {
    setConnected(true);
    onMatch(next);
  });
  useEffect(() => {
    const timer = window.setTimeout(() => setConnected(false), 5000);
    return () => window.clearTimeout(timer);
  }, [match.state.version]);
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes((event.target as HTMLElement)?.tagName)) return;
      if (event.key.toLowerCase() === 'z') void send({ type: 'UNDO' });
      else if (event.key.toLowerCase() === 's') void send({ type: 'SWAP_SIDES' });
      else if (event.key.toLowerCase() === 'a') void send({ type: event.shiftKey ? 'REMOVE_POINT' : 'POINT', teamId: left.id });
      else if (event.key.toLowerCase() === 'l') void send({ type: event.shiftKey ? 'REMOVE_POINT' : 'POINT', teamId: right.id });
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [left.id, right.id, send]);

  const currentScore = state.setScores.find((item) => item.set === state.currentSet) ?? { teamA: 0, teamB: 0 };
  const scoreFor = (id: string) => id === state.teamAId ? currentScore.teamA : currentScore.teamB;
  const setsFor = (id: string) => state.setsWon[id] ?? 0;
  const displayUrl = window.location.origin + '/view/' + match.displayToken;
  const locked = state.status === 'completed' || state.status === 'set-break' || state.status === 'setup';

  return (
    <div className="control-page">
      <Header mode="control" match={match} connected={connected} />
      <main className="control-shell">
        <div className="control-toolbar">
          <div>
            <span className="eyebrow">COURT 01 / LIVE MATCH</span>
            <h1>{state.status === 'setup' ? 'Ready to serve' : state.status === 'completed' ? 'Final whistle' : state.status === 'set-break' ? 'Set ' + state.currentSet + ' complete' : 'Set ' + state.currentSet + ' in play'}</h1>
          </div>
          <div className="toolbar-actions">
            <button className="utility-button" aria-label="Swap team sides" onClick={() => void send({ type: 'SWAP_SIDES' })}>⇄ <span>SWAP SIDES</span> <kbd>S</kbd></button>
            <button className="utility-button" aria-label="Undo last action" onClick={() => void send({ type: 'UNDO' })}>↶ <span>UNDO</span> <kbd>Z</kbd></button>
            <button className="utility-button" aria-label="Reset match scores" onClick={() => void send({ type: 'RESET_MATCH' }, 'Reset the match scores to 0? This cannot be undone.')}>⟲ <span>RESET</span></button>
          </div>
        </div>

        <div className="control-layout">
          <ScorePanel team={left} score={scoreFor(left.id)} sets={setsFor(left.id)} serving={state.servingTeamId === left.id} onPoint={() => void send({ type: 'POINT', teamId: left.id })} onRemove={() => void send({ type: 'REMOVE_POINT', teamId: left.id })} disabled={locked} />
          <section className="match-rail" aria-label="Match controls">
            <div className="set-badge">SET <strong>{state.currentSet}</strong><span>BEST OF 5</span></div>
            <div className="rail-series" aria-label={'Sets won ' + setsFor(left.id) + ' to ' + setsFor(right.id)}>
              <span>SETS WON</span>
              <strong>{setsFor(left.id)} — {setsFor(right.id)}</strong>
            </div>
            <div className="timeout-box">
              <span className="eyebrow">TIMEOUTS</span>
              {[left, right].map((item) => (
                <div className="timeout-row" key={item.id}>
                  <span>{item.name}</span>
                  <strong aria-label={item.name + ' timeouts remaining'}>{state.timeoutsRemaining[item.id] ?? 0}</strong>
                  <button type="button" aria-label={'Call timeout for ' + item.name} disabled={locked || Boolean(state.activeTimeoutTeamId)} onClick={() => void send({ type: 'START_TIMEOUT', teamId: item.id })}>CALL</button>
                </div>
              ))}
              {state.activeTimeoutTeamId && <button className="end-timeout" aria-label="End current timeout" type="button" onClick={() => void send({ type: 'END_TIMEOUT' })}>END TIMEOUT</button>}
            </div>
            <div className="rail-set-history">
              <span className="eyebrow">SET HISTORY</span>
              {state.setScores.map((set) => <span key={set.set} className={set.set === state.currentSet ? 'is-current' : ''}>{set.set}: {set.teamA} — {set.teamB}</span>)}
            </div>
            <div className="rail-status">
              {state.activeTimeoutTeamId ? <StatusPill tone="warning">TIMEOUT IN PROGRESS</StatusPill> : <StatusPill tone={state.status === 'live' ? 'live' : 'muted'}>{state.lastAction ?? 'Awaiting action'}</StatusPill>}
            </div>
            {state.status === 'setup' && <div className="rail-action"><span>Match ready.</span><button onClick={() => void send({ type: 'START_MATCH' })} type="button">START MATCH</button></div>}
            {state.status === 'set-break' && <div className="rail-action"><span>Set complete.</span><button onClick={() => void send({ type: 'NEXT_SET' })} type="button">START SET {state.currentSet + 1}</button></div>}
            {state.status === 'completed' && <div className="rail-action rail-action-stack"><strong>{team(state.winnerId ?? state.teamAId).name} wins.</strong><button onClick={() => void send({ type: 'REMATCH' }, 'Start a rematch with the same teams?')} type="button">REMATCH</button><button onClick={() => window.location.reload()} type="button">NEW MATCH</button></div>}
          </section>
          <ScorePanel team={right} score={scoreFor(right.id)} sets={setsFor(right.id)} serving={state.servingTeamId === right.id} onPoint={() => void send({ type: 'POINT', teamId: right.id })} onRemove={() => void send({ type: 'REMOVE_POINT', teamId: right.id })} disabled={locked} />
        </div>

        {error && <div className="control-feedback" role="alert">{error}</div>}
        <div className="control-footer">
          <span>KEYS <b>A</b> LEFT <b>L</b> RIGHT <b>SHIFT</b> REMOVE <b>Z</b> UNDO</span>
          <a href={displayUrl} target="_blank" rel="noreferrer">OPEN TV DISPLAY →</a>
        </div>
      </main>
    </div>
  );
}
