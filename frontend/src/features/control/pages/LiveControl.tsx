import { useCallback, useEffect, useState } from 'react';
import type { MatchAction, MatchRecord, Team } from '@volley/shared';
import { abortMatch, deleteMatch, endMatch, sendAction } from '../../../services/match.api';
import { useLiveMatch } from '../../../hooks/useLiveMatch';
import { useMatchSounds } from '../../../hooks/useMatchSounds';
import { toggleMuted, unlockSounds } from '../../../services/sound';
import { Header } from '../../../components/brand';
import { ScorePanel } from '../components/ScorePanel';
import { useControlKeyboard } from '../hooks/useControlKeyboard';

export function LiveControl({ match, teams, onMatch, onNewMatch }: { match: MatchRecord; teams: Team[]; onMatch: (match: MatchRecord) => void; onNewMatch?: () => void }) {
  const [connected, setConnected] = useState(true);
  const [error, setError] = useState('');
  const [muted, setMuted] = useState(() => {
    try { return localStorage.getItem('volley:sound-muted') === 'true'; } catch { return false; }
  });
  useEffect(() => {
    const sync = () => {
      try { setMuted(localStorage.getItem('volley:sound-muted') === 'true'); } catch { /* ignore */ }
    };
    const onStorage = (e: StorageEvent) => { if (e.key === 'volley:sound-muted') sync(); };
    const onCustom = () => sync();
    window.addEventListener('storage', onStorage);
    window.addEventListener('volley:sound-muted-change', onCustom as EventListener);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('volley:sound-muted-change', onCustom as EventListener);
    };
  }, []);
  useMatchSounds(match);
  const state = match.state;
  const team = (id: string) => teams.find((item) => item.id === id)!;
  const left = team(state.leftTeamId);
  const right = team(state.rightTeamId);
  const send = useCallback(async (action: MatchAction, confirmText?: string) => {
    unlockSounds();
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
  // Compact set trajectory: one entry per possible set (best of 5), derived purely from state.
  const setTrajectory = [1, 2, 3, 4, 5].map((setNumber) => {
    const set = state.setScores.find((item) => item.set === setNumber);
    const completed = Boolean(set?.winnerId);
    const live = setNumber === state.currentSet && !completed;
    const counted = set ?? (live ? { teamA: currentScore.teamA, teamB: currentScore.teamB } : undefined);
    const leftScore = counted ? (state.leftTeamId === state.teamAId ? counted.teamA : counted.teamB) : 0;
    const rightScore = counted ? (state.leftTeamId === state.teamAId ? counted.teamB : counted.teamA) : 0;
    return {
      setNumber,
      className: completed ? 'is-won' : live ? 'is-current' : 'is-pending',
      score: completed || live ? `${leftScore}-${rightScore}` : '—',
      label: completed ? `${leftScore} to ${rightScore}, complete` : live ? `in progress, ${leftScore} to ${rightScore}` : 'upcoming',
    };
  });
  const displayUrl = window.location.origin + '/view';
  const locked = state.status === 'completed' || state.status === 'set-break' || state.status === 'setup';
  const winnable = state.status === 'live' || state.status === 'set-break';

  return (
    <div className="control-page">
      <Header mode="control" match={match} connected={connected} />
      <main className="control-shell">
        <div className="control-toolbar">
          <div>
            {state.status !== 'setup' && <h1>{state.status === 'completed' ? 'Final whistle' : state.status === 'set-break' ? 'Set ' + state.currentSet + ' complete' : 'Set ' + state.currentSet + ' in play'}</h1>}
          </div>
          <div className="toolbar-actions">
            <button
              className="utility-button"
              type="button"
              aria-pressed={muted}
              aria-label={muted ? 'Unmute sounds' : 'Mute sounds'}
              title={muted ? 'Sound muted — click to unmute' : 'Sound on — click to mute'}
              onClick={() => {
                unlockSounds();
                const next = toggleMuted();
                setMuted(next);
              }}
            >
              <span aria-hidden="true">{muted ? '🔇' : '🔊'}</span>
              <span>{muted ? 'MUTED' : 'SOUND'}</span>
            </button>
            <button className="utility-button" aria-label="Swap team sides" onClick={() => void send({ type: 'SWAP_SIDES' })}><svg className="utility-button-icon" aria-hidden="true" viewBox="0 -960 960 960" fill="currentColor"><path d="M280-160 80-360l200-200 56 57-103 103h287v80H233l103 103-56 57Zm400-240-56-57 103-103H440v-80h287L624-743l56-57 200 200-200 200Z"/></svg><span>SWAP SIDES</span></button>
            <button className="utility-button" aria-label="Undo last action" onClick={() => void send({ type: 'UNDO' })}><svg className="utility-button-icon" aria-hidden="true" viewBox="0 -960 960 960" fill="currentColor"><path d="M280-200v-80h284q63 0 109.5-40T720-420q0-60-46.5-100T564-560H312l104 104-56 56-200-200 200-200 56 56-104 104h252q97 0 166.5 63T800-420q0 94-69.5 157T564-200H280Z"/></svg><span>UNDO</span></button>
            <button className="utility-button" aria-label="Reset match scores" onClick={() => void send({ type: 'RESET_MATCH' }, 'Reset the match scores to 0? This cannot be undone.')}><svg className="utility-button-icon" aria-hidden="true" viewBox="0 -960 960 960" fill="currentColor"><path d="M440-122q-121-15-200.5-105.5T160-440q0-66 26-126.5T260-672l57 57q-38 34-57.5 79T240-440q0 88 56 155.5T440-202v80Zm80 0v-80q87-16 143.5-83T720-440q0-100-70-170t-170-70h-3l44 44-56 56-140-140 140-140 56 56-44 44h3q134 0 227 93t93 227q0 121-79.5 211.5T520-122Z"/></svg><span>RESET</span></button>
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
            }}><svg className="utility-button-icon" aria-hidden="true" viewBox="0 -960 960 960" fill="currentColor"><path d="M200-120q-33 0-56.5-23.5T120-200v-560q0-33 23.5-56.5T200-840h280v80H200v560h280v80H200Zm440-160-55-58 102-102H360v-80h327L585-622l55-58 200 200-200 200Z"/></svg><span>EXIT</span></button>
          </div>
        </div>

        <div className="control-layout">
          <ScorePanel team={left} score={scoreFor(left.id)} onPoint={() => void send({ type: 'POINT', teamId: left.id })} onRemove={() => void send({ type: 'REMOVE_POINT', teamId: left.id })} disabled={locked} timeoutRemaining={state.timeoutsRemaining[left.id] ?? 0} onTimeout={() => void send({ type: 'START_TIMEOUT', teamId: left.id })} timeoutDisabled={locked || Boolean(state.activeTimeoutTeamId)} onWin={() => void send({ type: 'WIN_MATCH', teamId: left.id }, `Declare ${left.name} as match winner?`)} showWin={winnable} />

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

            <div className="mc-trajectory">
              <ol className="mc-dots" aria-label="Set trajectory">
                {setTrajectory.map((dot) => (
                  <li key={dot.setNumber} className={'mc-dot ' + dot.className} aria-label={'Set ' + dot.setNumber + ': ' + dot.label}>
                    <span className="mc-dot-set" aria-hidden="true">S{dot.setNumber}</span>
                    <span className="mc-dot-marker" aria-hidden="true" />
                    <span className="mc-dot-score" aria-hidden="true">{dot.score}</span>
                  </li>
                ))}
              </ol>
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
              <div className="mc-danger" aria-label="End match">
                <button type="button" className="mc-end-match" onClick={() => void send({ type: 'END_MATCH' }, 'End current match? Current leader will be declared winner.')}>END MATCH</button>
              </div>
            )}
          </section>

          <ScorePanel team={right} score={scoreFor(right.id)} onPoint={() => void send({ type: 'POINT', teamId: right.id })} onRemove={() => void send({ type: 'REMOVE_POINT', teamId: right.id })} disabled={locked} timeoutRemaining={state.timeoutsRemaining[right.id] ?? 0} onTimeout={() => void send({ type: 'START_TIMEOUT', teamId: right.id })} timeoutDisabled={locked || Boolean(state.activeTimeoutTeamId)} onWin={() => void send({ type: 'WIN_MATCH', teamId: right.id }, `Declare ${right.name} as match winner?`)} showWin={winnable} />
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
