import { useCallback, useEffect, useRef, useState } from 'react';
import { DEFAULT_MATCH_CONFIG } from '@volley/shared';
import type { MatchAction, MatchRecord, Team } from '@volley/shared';
import { sendAction, useLiveMatch, useMatchAnimation, useMatchSounds } from '../../match';
import { unlockSounds } from '../../audio';
import { Header } from '../../../components/brand';
import { AppIcon } from '../../../components/ui/AppIcon';
import { ThemeToggle } from '../../theme';
import { HornButton } from '../components/HornButton';
import { ScorePanel } from '../components/ScorePanel';
import { SfxToggle } from '../components/SfxToggle';
import { SoundSettingsDialog } from '../components/SoundSettingsDialog';
import { useControlKeyboard } from '../hooks/useControlKeyboard';
import { useLiveControlExit } from '../hooks/useLiveControlExit';
import { useSetTrajectory } from '../hooks/useSetTrajectory';
import { useFullscreen } from '../../../application/hooks/useFullscreen';

export function LiveControl({ match, teams, onMatch, onNewMatch }: { match: MatchRecord; teams: Team[]; onMatch: (match: MatchRecord) => void; onNewMatch?: () => void }) {
  const [connected, setConnected] = useState(true);
  const [error, setError] = useState('');
  useMatchSounds(match);
  const state = match.state;
  const timeoutActive = Boolean(state.activeTimeoutTeamId);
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

  const guardPoint = useCallback((action: MatchAction) => {
    if (action.type === 'POINT' && timeoutActive) return;
    void send(action);
  }, [send, timeoutActive]);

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

  const handleExit = useLiveControlExit(match.id, state.status, onNewMatch, setError);

  const onStatus = useCallback((status: boolean) => setConnected(status), []);
  useLiveMatch(match, (next) => {
    onMatch(next);
  }, onStatus);
  const animation = useMatchAnimation(match, connected);
  useControlKeyboard(left.id, right.id, guardPoint);

  const [moreOpen, setMoreOpen] = useState(false);
  const { isFullscreen, toggleFullscreen } = useFullscreen();
  const [soundSettingsOpen, setSoundSettingsOpen] = useState(false);
  const dismissError = useCallback(() => setError(''), []);

  useEffect(() => {
    if (!error) return;
    const timer = window.setTimeout(() => setError(''), 5000);
    return () => window.clearTimeout(timer);
  }, [error]);
  const moreDialogRef = useRef<HTMLDialogElement>(null);
  const moreTriggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const dialog = moreDialogRef.current;
    if (!dialog) return;
    if (moreOpen && !dialog.open) {
      dialog.showModal();
    } else if (!moreOpen && dialog.open) {
      dialog.close();
    }
  }, [moreOpen]);

  const closeMore = () => {
    const dialog = moreDialogRef.current;
    if (dialog?.open) dialog.close();
    setMoreOpen(false);
  };
  const handleMoreClosed = () => {
    setMoreOpen(false);
    moreTriggerRef.current?.focus();
  };
  const openSoundSettings = () => {
    closeMore();
    setSoundSettingsOpen(true);
  };

  const currentScore = state.setScores.find((item) => item.set === state.currentSet) ?? { teamA: 0, teamB: 0 };
  const scoreFor = (id: string) => id === state.teamAId ? currentScore.teamA : currentScore.teamB;
  const config = state.config ?? DEFAULT_MATCH_CONFIG;
  const completedSet = state.status === 'set-break' ? state.setScores.find((item) => item.set === state.currentSet) : undefined;
  const resultWinnerId = state.status === 'completed' ? state.winnerId : completedSet?.winnerId;
  const resultType = state.status === 'completed' ? 'match' : state.status === 'set-break' && resultWinnerId ? 'set' : undefined;
  const leftSetsWon = state.setsWon[left.id] ?? 0;
  const rightSetsWon = state.setsWon[right.id] ?? 0;
  
  const { completedHistory } = useSetTrajectory(state, config, left.id, right.id);
  const consoleStatus = state.status === 'completed' ? 'FINAL' : state.status === 'setup' ? 'READY' : state.status === 'set-break' ? 'SET BREAK' : 'LIVE';
  const consoleStatusClass = state.status === 'completed' ? 'is-final' : state.status === 'setup' ? 'is-ready' : state.status === 'set-break' ? 'is-break' : 'is-live';
  const displayUrl = window.location.origin + '/view';
  const locked = state.status === 'completed' || state.status === 'set-break' || state.status === 'setup';

  return (
    <div className="control-page">
      <Header mode="control" match={match} connected={connected} animation={animation} />
      <main className="control-shell">
        <div className="control-toolbar">
          <div className="horn-group">
            <HornButton />
            <SfxToggle />
          </div>
          <div className="toolbar-actions">
            <ThemeToggle />
            <button
              type="button"
              className="utility-button"
              aria-label={isFullscreen ? 'Exit full screen' : 'Enter full screen'}
              onClick={toggleFullscreen}
            >
              <AppIcon name={isFullscreen ? 'fullscreen_exit' : 'fullscreen'} size={16} className="utility-button-icon" />
              <span>{isFullscreen ? 'EXIT FULL SCREEN' : 'FULL SCREEN'}</span>
            </button>
            <button
              ref={moreTriggerRef}
              type="button"
              className="utility-button more-trigger"
              aria-haspopup="dialog"
              aria-expanded={moreOpen}
              onClick={() => setMoreOpen(true)}
            >
              <AppIcon name="more_vert" size={16} className="utility-button-icon" />
              <span>MORE</span>
            </button>
          </div>
        </div>

        <div className="control-layout">
          <ScorePanel team={left} score={scoreFor(left.id)} onPoint={() => guardPoint({ type: 'POINT', teamId: left.id })} onRemove={() => void send({ type: 'REMOVE_POINT', teamId: left.id })} disabled={locked} pointDisabled={timeoutActive} timeoutRemaining={state.timeoutsRemaining[left.id] ?? 0} timeoutsPerSet={config.timeoutsPerSet} onTimeout={() => void send({ type: 'START_TIMEOUT', teamId: left.id })} timeoutDisabled={locked || timeoutActive} animation={animation} winnerId={resultWinnerId} resultType={resultType} />

          <section className="match-console" aria-label="Match controls">
            <span className={'mc-live-pill ' + consoleStatusClass}>{consoleStatus}</span>
            <div className="mc-set" aria-label={`Current set ${state.currentSet} of ${config.bestOf}`}>
              <div className="mc-set-line">
                <span className="mc-set-label">SET</span>
                <span className="mc-set-number">
                  <span className="mc-set-current">{state.currentSet}</span>
                  <span className="mc-set-total">/ {config.bestOf}</span>
                </span>
              </div>
              <div className="mc-series-score" aria-label={`Sets won ${leftSetsWon} to ${rightSetsWon}`}>
                <span className="mc-series-label">SETS</span>
                <span className="mc-series-number">{leftSetsWon} – {rightSetsWon}</span>
              </div>
            </div>
            <div className="mc-history-wrap" aria-label="Completed sets">
              <span className="mc-history-title">SET HISTORY</span>
              {completedHistory.length === 0 ? (
                <p className="mc-history-empty">No completed sets yet</p>
              ) : (
                <ul className="mc-history">
                  {completedHistory.map((row) => (
                    <li key={row.setNumber} className="mc-history-row">
                      <span className="mc-history-set">S{row.setNumber}</span>
                      <span className="mc-history-score">
                        <span className={row.leftWon ? 'is-winner' : undefined}>{row.leftScore}</span>
                        <span aria-hidden="true">–</span>
                        <span className={row.rightWon ? 'is-winner' : undefined}>{row.rightScore}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            {state.status === 'setup' && (
              <div className="mc-status">
                <button className="mc-status-primary" onClick={() => void send({ type: 'START_MATCH' })} type="button"><AppIcon name="play_arrow" size={20} /><span>START MATCH</span></button>
              </div>
            )}

            {state.status === 'set-break' && (
              <div className="mc-status">
                <button className="mc-status-primary" onClick={() => void send({ type: 'NEXT_SET' })} type="button"><AppIcon name="play_arrow" size={20} /><span>START SET {state.currentSet + 1}</span></button>
              </div>
            )}

            {state.activeTimeoutTeamId && <button className="mc-end-timeout" aria-label="End current timeout" type="button" onClick={() => void send({ type: 'END_TIMEOUT' })}><AppIcon name="timer_off" size={18} /><span>END TIMEOUT</span></button>}

          </section>

          <ScorePanel team={right} score={scoreFor(right.id)} onPoint={() => guardPoint({ type: 'POINT', teamId: right.id })} onRemove={() => void send({ type: 'REMOVE_POINT', teamId: right.id })} disabled={locked} pointDisabled={timeoutActive} timeoutRemaining={state.timeoutsRemaining[right.id] ?? 0} timeoutsPerSet={config.timeoutsPerSet} onTimeout={() => void send({ type: 'START_TIMEOUT', teamId: right.id })} timeoutDisabled={locked || timeoutActive} animation={animation} winnerId={resultWinnerId} resultType={resultType} />
        </div>

        <dialog
          ref={moreDialogRef}
          className="config-dialog more-dialog"
          role="dialog"
          aria-modal="true"
          aria-labelledby="more-controls-title"
          onClose={handleMoreClosed}
          onClick={(event) => {
            if (event.target === moreDialogRef.current) closeMore();
          }}
        >
          <div className="config-dialog__panel">
            <div className="config-dialog__head">
              <div>
                <span className="eyebrow">CONTROL MENU</span>
                <h3 id="more-controls-title">More controls</h3>
              </div>
              <button type="button" className="config-dialog__close" aria-label="Close more controls" onClick={closeMore}>×</button>
            </div>
            <p className="config-dialog__hint">Less-used match controls</p>
            <div className="more-actions">
              <button type="button" className="more-action" onClick={openSoundSettings}><AppIcon name="tune" size={18} /><span>SOUND SETTINGS</span></button>
              <button type="button" className="more-action" onClick={() => { closeMore(); void send({ type: 'SWAP_SIDES' }); }}><AppIcon name="swap_horiz" size={18} /><span>SWAP SIDES</span></button>
              <button type="button" className="more-action" onClick={() => { closeMore(); void send({ type: 'UNDO' }); }}><AppIcon name="undo" size={18} /><span>UNDO</span></button>
              <button type="button" className="more-action" onClick={() => { closeMore(); void send({ type: 'RESET_MATCH' }, 'Reset the match scores to 0? This cannot be undone.'); }}><AppIcon name="restart_alt" size={18} /><span>RESET MATCH</span></button>
              {state.status !== 'completed' && state.status !== 'setup' && (
                <button type="button" className="more-action more-action--danger" onClick={() => void handleEndMatch()}><AppIcon name="flag" size={18} /><span>END MATCH</span></button>
              )}
              <button type="button" className="more-action more-action--danger" onClick={() => void handleExit()}><AppIcon name="exit_to_app" size={18} /><span>EXIT TO SETUP</span></button>
            </div>
          </div>
        </dialog>

        <SoundSettingsDialog open={soundSettingsOpen} onClose={() => setSoundSettingsOpen(false)} onClosed={() => setSoundSettingsOpen(false)} />

        <div className="control-footer">
          <span className="keys-hint"><AppIcon name="action_key" size={14} /><span>KEYS <b>A</b> LEFT <b>L</b> RIGHT <b>SHIFT</b> REMOVE <b>Z</b> UNDO <b>H</b> HORN</span></span>
          <a href={displayUrl} target="_blank" rel="noreferrer"><span>OPEN TV DISPLAY</span><AppIcon name="exit_to_app" size={14} /></a>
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
