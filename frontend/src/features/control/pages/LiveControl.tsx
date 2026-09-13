import { useCallback, useEffect, useRef, useState } from 'react';
import { DEFAULT_MATCH_CONFIG } from '@volley/shared';
import type { MatchAction, MatchRecord, Team } from '@volley/shared';
import { abortMatch, deleteMatch, endMatch, sendAction, useLiveMatch, useMatchAnimation, useMatchSounds } from '../../match';
import { unlockSounds } from '../../../services/sound';
import { useSoundMuted } from '../../audio';
import { Header } from '../../../components/brand';
import { ScorePanel } from '../components/ScorePanel';
import { useControlKeyboard } from '../hooks/useControlKeyboard';

export function LiveControl({ match, teams, onMatch, onNewMatch }: { match: MatchRecord; teams: Team[]; onMatch: (match: MatchRecord) => void; onNewMatch?: () => void }) {
  const [connected, setConnected] = useState(true);
  const [error, setError] = useState('');
  const [muted, , toggleMuted] = useSoundMuted();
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

  const handleEndMatch = useCallback(async () => {
    unlockSounds();
    if (!window.confirm('End current match? Current leader will be declared winner.')) return;
    setError('');
    try {
      const next = await sendAction(match.id, { type: 'END_MATCH' });
      onMatch(next);
      if (onNewMatch) onNewMatch();
      else window.location.reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Action failed');
    }
  }, [match.id, onMatch, onNewMatch]);

  useLiveMatch(match, (next) => {
    setConnected(true);
    onMatch(next);
  });
  const animation = useMatchAnimation(match, connected);
  useControlKeyboard(left.id, right.id, send);
  useEffect(() => {
    const timer = window.setTimeout(() => setConnected(false), 5000);
    return () => window.clearTimeout(timer);
  }, [match.state.version]);

  const [setsHistoryOpen, setSetsHistoryOpen] = useState(false);
  const dismissError = useCallback(() => setError(''), []);

  useEffect(() => {
    if (!error) return;
    const timer = window.setTimeout(() => setError(''), 5000);
    return () => window.clearTimeout(timer);
  }, [error]);
  const setsHistoryDialogRef = useRef<HTMLDialogElement>(null);
  const setsHistoryTriggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const dialog = setsHistoryDialogRef.current;
    if (!dialog) return;
    if (setsHistoryOpen && !dialog.open) {
      dialog.showModal();
    } else if (!setsHistoryOpen && dialog.open) {
      dialog.close();
    }
  }, [setsHistoryOpen]);

  const openSetsHistory = () => setSetsHistoryOpen(true);
  const closeSetsHistory = () => {
    const dialog = setsHistoryDialogRef.current;
    if (dialog?.open) dialog.close();
    setSetsHistoryOpen(false);
  };
  const handleSetsHistoryClosed = () => {
    setSetsHistoryOpen(false);
    setsHistoryTriggerRef.current?.focus();
  };

  const currentScore = state.setScores.find((item) => item.set === state.currentSet) ?? { teamA: 0, teamB: 0 };
  const scoreFor = (id: string) => id === state.teamAId ? currentScore.teamA : currentScore.teamB;
  const config = state.config ?? DEFAULT_MATCH_CONFIG;
  
  const setTrajectory = Array.from({ length: config.bestOf }, (_, index) => index + 1).map((setNumber) => {
    const set = state.setScores.find((item) => item.set === setNumber);
    const completed = Boolean(set?.winnerId);
    const live = setNumber === state.currentSet && !completed;
    const counted = set ?? (live ? { teamA: currentScore.teamA, teamB: currentScore.teamB } : undefined);
    const leftScore = counted ? (state.leftTeamId === state.teamAId ? counted.teamA : counted.teamB) : 0;
    const rightScore = counted ? (state.leftTeamId === state.teamAId ? counted.teamB : counted.teamA) : 0;
    return {
      setNumber,
      leftScore,
      rightScore,
      status: completed ? 'Complete' : live ? 'Live' : 'Upcoming',
      className: completed ? 'is-won' : live ? 'is-current' : 'is-pending',
      hasScore: completed || live,
    };
  });
  const displayUrl = window.location.origin + '/view';
  const locked = state.status === 'completed' || state.status === 'set-break' || state.status === 'setup';
  const winnable = state.status === 'live';

  return (
    <div className="control-page">
      <Header mode="control" match={match} connected={connected} animation={animation} />
      <main className="control-shell">
        <div className="control-toolbar">
          <div>
            <button
              ref={setsHistoryTriggerRef}
              type="button"
              className="config-trigger sets-history-trigger"
              aria-haspopup="dialog"
              onClick={openSetsHistory}
            >
              <span className="config-trigger__label">SETS HISTORY</span>
              <span className="config-trigger__action">VIEW</span>
            </button>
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
                toggleMuted();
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
          <ScorePanel team={left} score={scoreFor(left.id)} onPoint={() => void send({ type: 'POINT', teamId: left.id })} onRemove={() => void send({ type: 'REMOVE_POINT', teamId: left.id })} disabled={locked} timeoutRemaining={state.timeoutsRemaining[left.id] ?? 0} timeoutsPerSet={config.timeoutsPerSet} onTimeout={() => void send({ type: 'START_TIMEOUT', teamId: left.id })} timeoutDisabled={locked || Boolean(state.activeTimeoutTeamId)} onWin={() => void send({ type: 'WIN_MATCH', teamId: left.id }, `Declare ${left.name} as match winner?`)} showWin={winnable} animation={animation} />

          <section className="match-console" aria-label="Match controls">
            <div className="mc-set" aria-label={`Current set ${state.currentSet}`}>
              <span className="mc-set-label">SET</span>
              <span className="mc-set-number">{state.currentSet}</span>
            </div>
            {state.status === 'setup' && (
              <div className="mc-status">
                <button className="mc-status-primary" onClick={() => void send({ type: 'START_MATCH' })} type="button">START MATCH</button>
              </div>
            )}

            {state.status === 'set-break' && (
              <div className="mc-status">
                <button className="mc-status-primary" onClick={() => void send({ type: 'NEXT_SET' })} type="button">START SET {state.currentSet + 1}</button>
              </div>
            )}

            {state.activeTimeoutTeamId && <button className="mc-end-timeout" aria-label="End current timeout" type="button" onClick={() => void send({ type: 'END_TIMEOUT' })}>END TIMEOUT</button>}

            {state.status !== 'completed' && state.status !== 'setup' && (
              <div className="mc-danger" aria-label="End match">
                <button type="button" className="mc-end-match" onClick={() => void handleEndMatch()}>END MATCH</button>
              </div>
            )}
          </section>

          <ScorePanel team={right} score={scoreFor(right.id)} onPoint={() => void send({ type: 'POINT', teamId: right.id })} onRemove={() => void send({ type: 'REMOVE_POINT', teamId: right.id })} disabled={locked} timeoutRemaining={state.timeoutsRemaining[right.id] ?? 0} timeoutsPerSet={config.timeoutsPerSet} onTimeout={() => void send({ type: 'START_TIMEOUT', teamId: right.id })} timeoutDisabled={locked || Boolean(state.activeTimeoutTeamId)} onWin={() => void send({ type: 'WIN_MATCH', teamId: right.id }, `Declare ${right.name} as match winner?`)} showWin={winnable} animation={animation} />
        </div>

        <dialog
          ref={setsHistoryDialogRef}
          className="config-dialog"
          role="dialog"
          aria-modal="true"
          aria-labelledby="sets-history-title"
          onClose={handleSetsHistoryClosed}
          onClick={(event) => {
            if (event.target === setsHistoryDialogRef.current) closeSetsHistory();
          }}
        >
          <div className="config-dialog__panel">
            <div className="config-dialog__head">
              <div>
                <h3 id="sets-history-title">Sets History</h3>
              </div>
              <button type="button" className="config-dialog__close" aria-label="Close sets history" onClick={closeSetsHistory}>✕</button>
            </div>
            <div className="mc-trajectory">
              <table className="mc-sets-table" aria-label="Sets History">
                <thead>
                  <tr>
                    <th scope="col">Set</th>
                    <th scope="col">{left.name}</th>
                    <th scope="col">{right.name}</th>
                    <th scope="col">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {setTrajectory.map((row) => (
                    <tr key={row.setNumber} className={'mc-sets-row ' + row.className} aria-current={row.className === 'is-current' ? 'true' : undefined}>
                      <th scope="row">{row.setNumber}</th>
                      <td>{row.hasScore ? row.leftScore : '—'}</td>
                      <td>{row.hasScore ? row.rightScore : '—'}</td>
                      <td>{row.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="config-dialog__actions">
              <button type="button" className="config-dialog__done" onClick={closeSetsHistory}>CLOSE</button>
            </div>
          </div>
        </dialog>

        <div className="control-footer">
          <span>KEYS <b>A</b> LEFT <b>L</b> RIGHT <b>SHIFT</b> REMOVE <b>Z</b> UNDO</span>
          <a href={displayUrl} target="_blank" rel="noreferrer">OPEN TV DISPLAY →</a>
        </div>
        {error && (
          <div className="control-toast" role="alert">
            <span className="control-toast__text">{error}</span>
            <button type="button" className="control-toast__dismiss" aria-label="Dismiss error" onClick={dismissError}>✕</button>
          </div>
        )}
      </main>
    </div>
  );
}
