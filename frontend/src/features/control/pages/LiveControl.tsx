import { useCallback, useEffect, useState } from 'react';
import type { MatchAction, MatchRecord, Team } from '@volley/shared';
import { abortMatch, deleteMatch, endMatch, sendAction } from '../../../services/match.api';
import { useLiveMatch } from '../../../hooks/useLiveMatch';
import { Header } from '../../../components/Brand';
import { ScorePanel } from '../components/ScorePanel';
import { useControlKeyboard } from '../hooks/useControlKeyboard';

export function LiveControl({ match, teams, onMatch, onNewMatch }: { match: MatchRecord; teams: Team[]; onMatch: (match: MatchRecord) => void; onNewMatch?: () => void }) {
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
      onMatch(await sendAction(match.id, action));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Action failed');
    }
  }, [match.id, onMatch]);

  useLiveMatch(match, (next) => {
    setConnected(true);
    onMatch(next);
  });
  useControlKeyboard(left.id, right.id, send);
  useEffect(() => {
    const timer = window.setTimeout(() => setConnected(false), 5000);
    return () => window.clearTimeout(timer);
  }, [match.state.version]);

  const currentScore = state.setScores.find((item) => item.set === state.currentSet) ?? { teamA: 0, teamB: 0 };
  const scoreFor = (id: string) => id === state.teamAId ? currentScore.teamA : currentScore.teamB;
  const setsFor = (id: string) => state.setsWon[id] ?? 0;
  const setScoreFor = (set: { teamA: number; teamB: number }, id: string) => id === state.teamAId ? set.teamA : set.teamB;
  // History only lists sets that actually happened: completed (winner) or a
  // finished/previous set with data. The live current set is shown above.
  const historySets = state.setScores.filter((set) => set.winnerId || (set.set !== state.currentSet && (set.teamA > 0 || set.teamB > 0)));
  const displayUrl = window.location.origin + '/view';
  const locked = state.status === 'completed' || state.status === 'set-break' || state.status === 'setup';

  return (
    <div className="control-page">
      <Header mode="control" match={match} connected={connected} />
      <main className="control-shell">
        <div className="control-toolbar">
          <div>
            {state.status !== 'setup' && <h1>{state.status === 'completed' ? 'Final whistle' : state.status === 'set-break' ? 'Set ' + state.currentSet + ' complete' : 'Set ' + state.currentSet + ' in play'}</h1>}
          </div>
          <div className="toolbar-actions">
            <button className="utility-button" aria-label="Swap team sides" onClick={() => void send({ type: 'SWAP_SIDES' })}><span>SWAP SIDES</span></button>
            <button className="utility-button" aria-label="Undo last action" onClick={() => void send({ type: 'UNDO' })}><span>UNDO</span></button>
            <button className="utility-button" aria-label="Reset match scores" onClick={() => void send({ type: 'RESET_MATCH' }, 'Reset the match scores to 0? This cannot be undone.')}><span>RESET</span></button>
            <button type="button" className="utility-button utility-button--exit" aria-label="Exit to setup" onClick={async () => {
              if (!window.confirm('Exit to setup? The match will be ended and the TV will return to waiting.')) return;
              if (state.status === 'completed') { if (onNewMatch) onNewMatch(); else window.location.reload(); return; }
              setError('');
              try {
                await endMatch(match.id);
                if (onNewMatch) onNewMatch(); else window.location.reload();
              } catch (e) {
                const msg = e instanceof Error ? e.message : 'Action failed';
                if (msg.includes('Match has not started')) {
                  try {
                    // Fallback for setup: END_MATCH was rejected because match never started.
                    // Use abort endpoint which forces completed regardless of status, or WIN_MATCH as secondary fallback.
                    try {
                      await abortMatch(match.id);
                    } catch {
                      await deleteMatch(match.id);
                    }
                    if (onNewMatch) onNewMatch(); else window.location.reload();
                    return;
                  } catch (e2) {
                    try {
                      await sendAction(match.id, { type: 'WIN_MATCH', teamId: state.teamAId });
                      if (onNewMatch) onNewMatch(); else window.location.reload();
                      return;
                    } catch {
                      setError(e2 instanceof Error ? e2.message : 'Action failed');
                      return;
                    }
                  }
                }
                setError(msg);
              }
            }}>EXIT ×</button>
          </div>
        </div>

        <div className="control-layout">
          <ScorePanel team={left} score={scoreFor(left.id)} onPoint={() => void send({ type: 'POINT', teamId: left.id })} onRemove={() => void send({ type: 'REMOVE_POINT', teamId: left.id })} disabled={locked} timeoutRemaining={state.timeoutsRemaining[left.id] ?? 0} onTimeout={() => void send({ type: 'START_TIMEOUT', teamId: left.id })} timeoutDisabled={locked || Boolean(state.activeTimeoutTeamId)} />

          <section className="match-console" aria-label="Match controls">
            <div className="mc-set">
              <span>SET <strong>{state.currentSet}</strong></span>
              <span className="mc-best">BEST OF 5</span>
            </div>

            <div className="mc-series" aria-label={'Sets won ' + setsFor(left.id) + ' to ' + setsFor(right.id)}>
              <strong className="mc-series-value">{setsFor(left.id)} — {setsFor(right.id)}</strong>
              <span className="mc-label">SETS WON</span>
            </div>

            <div className="mc-current" aria-label={'Current set ' + scoreFor(left.id) + ' to ' + scoreFor(right.id)}>
              <span className="mc-label">CURRENT SET</span>
              <strong className="mc-current-value">{scoreFor(left.id)} — {scoreFor(right.id)}</strong>
            </div>

            {state.activeTimeoutTeamId && <button className="mc-end-timeout" aria-label="End current timeout" type="button" onClick={() => void send({ type: 'END_TIMEOUT' })}>END TIMEOUT</button>}

            {state.status === 'setup' && (
              <div className="mc-status">
                <span>Match ready.</span>
                <button className="mc-status-primary" onClick={() => void send({ type: 'START_MATCH' })} type="button">START MATCH</button>
              </div>
            )}

            {state.status === 'set-break' && (
              <div className="mc-status">
                <span>Set complete.</span>
                <button className="mc-status-primary" onClick={() => void send({ type: 'NEXT_SET' })} type="button">START SET {state.currentSet + 1}</button>
              </div>
            )}

            {state.status === 'completed' && (
              <div className="mc-status mc-status--stack" aria-label="Match result">
                <strong>{team(state.winnerId ?? state.teamAId).name} wins.</strong>
                <button className="mc-status-primary" onClick={() => void send({ type: 'REMATCH' }, 'Start a rematch with the same teams?')} type="button">REMATCH</button>
                <button className="mc-status-secondary" onClick={() => { if (onNewMatch) onNewMatch(); else window.location.reload(); }} type="button">NEW MATCH</button>
              </div>
            )}

            {state.status !== 'completed' && state.status !== 'setup' && (
              <div className="mc-controls" aria-label="Manual match win">
                <span className="mc-label">MATCH CONTROLS</span>
                <div className="mc-win-grid">
                  <button className="mc-win" type="button" onClick={() => void send({ type: 'WIN_MATCH', teamId: left.id }, `Declare ${left.name} as match winner?`)}>WIN SET — {left.name.toUpperCase()}</button>
                  <button className="mc-win" type="button" onClick={() => void send({ type: 'WIN_MATCH', teamId: right.id }, `Declare ${right.name} as match winner?`)}>WIN SET — {right.name.toUpperCase()}</button>
                </div>
              </div>
            )}

            {historySets.length > 0 && (
              <div className="mc-history" aria-label="Set history">
                <span className="mc-label">SET HISTORY</span>
                <div className="mc-history-list">
                  {historySets.map((set) => (
                    <div key={set.set} className={'mc-history-row' + (set.set === state.currentSet ? ' is-current' : '')}>
                      <span className="mc-history-set">SET {set.set}</span>
                      <span className="mc-history-team">{left.name}</span>
                      <strong className={set.winnerId === left.id ? 'is-winner' : ''}>{setScoreFor(set, left.id)}</strong>
                      <span className="mc-history-dash">—</span>
                      <strong className={set.winnerId === right.id ? 'is-winner' : ''}>{setScoreFor(set, right.id)}</strong>
                      <span className="mc-history-team">{right.name}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {state.status !== 'completed' && state.status !== 'setup' && (
              <div className="mc-danger" aria-label="End match">
                <button type="button" className="mc-end-match" onClick={() => void send({ type: 'END_MATCH' }, 'End current match? Current leader will be declared winner.')}>END MATCH</button>
              </div>
            )}
          </section>

          <ScorePanel team={right} score={scoreFor(right.id)} onPoint={() => void send({ type: 'POINT', teamId: right.id })} onRemove={() => void send({ type: 'REMOVE_POINT', teamId: right.id })} disabled={locked} timeoutRemaining={state.timeoutsRemaining[right.id] ?? 0} onTimeout={() => void send({ type: 'START_TIMEOUT', teamId: right.id })} timeoutDisabled={locked || Boolean(state.activeTimeoutTeamId)} />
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
