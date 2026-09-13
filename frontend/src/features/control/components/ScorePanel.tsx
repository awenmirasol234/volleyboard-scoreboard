import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { Team } from '@volley/shared';
import { TeamLogo } from '../../../components/brand';
import type { MatchAnimationEvent } from '../../match';

export function ScorePanel({
  team,
  score,
  onPoint,
  onRemove,
  disabled,
  timeoutRemaining,
  timeoutsPerSet,
  onTimeout,
  timeoutDisabled,
  onWin,
  showWin = false,
  winDisabled = false,
  animation,
}: {
  team: Team;
  score: number;
  onPoint: () => void;
  onRemove: () => void;
  disabled: boolean;
  timeoutRemaining: number;
  timeoutsPerSet: number;
  onTimeout: () => void;
  timeoutDisabled: boolean;
  onWin?: () => void;
  showWin?: boolean;
  winDisabled?: boolean;
  animation?: MatchAnimationEvent | null;
}) {
  const [teamActionsOpen, setTeamActionsOpen] = useState(false);
  const teamActionsDialogRef = useRef<HTMLDialogElement>(null);
  const teamActionsTriggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const dialog = teamActionsDialogRef.current;
    if (!dialog) return;
    if (teamActionsOpen && !dialog.open) dialog.showModal();
    if (!teamActionsOpen && dialog.open) dialog.close();
  }, [teamActionsOpen]);

  const closeTeamActions = () => {
    const dialog = teamActionsDialogRef.current;
    if (dialog?.open) dialog.close();
    setTeamActionsOpen(false);
  };

  const handleTeamActionsClosed = () => {
    setTeamActionsOpen(false);
    teamActionsTriggerRef.current?.focus();
  };

  const isPointAnimation = animation?.type === 'point-left' || animation?.type === 'point-right' || animation?.type === 'point-removed';
  const isTeamAnimation = isPointAnimation && animation.teamId === team.id;
  const isWinnerAnimation = (animation?.type === 'set-complete' || animation?.type === 'match-complete') && animation.teamId === team.id;
  const isTimeoutAnimation = (animation?.type === 'timeout-start' || animation?.type === 'timeout-end') && animation.teamId === team.id;
  const isSideSwapAnimation = animation?.type === 'sides-swapped';
  const showMotionOverlay = isTeamAnimation || isWinnerAnimation || isTimeoutAnimation || isSideSwapAnimation;
  const panelClassName = [
    'team-panel',
    isTeamAnimation ? 'is-score-changing' : '',
    isWinnerAnimation ? 'is-event-winner' : '',
    isTimeoutAnimation ? 'is-timeout-changing' : '',
    isSideSwapAnimation ? 'is-sides-swapping' : '',
  ].filter(Boolean).join(' ');
  const scoreClassName = [
    'team-score-number',
    isTeamAnimation ? `is-${animation?.type}` : '',
  ].filter(Boolean).join(' ');

  return (
    <article className={panelClassName} style={{ '--team-accent': 'var(--neon)' } as CSSProperties}>
      {showMotionOverlay && animation && <span key={animation.key} className={'team-panel-motion team-panel-motion--' + animation.type} aria-hidden="true" />}
      <header className="team-panel-head">
        <div className="team-panel-logo">
          <TeamLogo team={team} size="large" />
        </div>
        <div className="team-panel-identity">
          <span className="team-side-label">TEAM</span>
          <h2 className="team-panel-name">{team.name}</h2>
        </div>
      </header>

      <div className="team-score-face">
        <span key={isTeamAnimation ? animation?.key : 'score'} className={scoreClassName} aria-live="polite" aria-atomic="true">{score}</span>
      </div>

      <div className="team-score-actions">
        <button
          className="team-action team-action--plus"
          onClick={onPoint}
          disabled={disabled}
          type="button"
          aria-label={'Add point for ' + team.name}
        >
          <span className="team-action-icon" aria-hidden="true">+</span>
          <span>ADD POINT</span>
        </button>
        <button
          ref={teamActionsTriggerRef}
          className="team-action team-action--more"
          onClick={() => setTeamActionsOpen(true)}
          type="button"
          aria-haspopup="dialog"
          aria-expanded={teamActionsOpen}
          aria-label={'Open actions for ' + team.name}
        >
          <span>TEAM ACTIONS</span>
        </button>
      </div>

      <section className="team-timeout" aria-label={team.name + ' timeouts'}>
        <div className="team-timeout-head">
          <span className="team-timeout-label">TIMEOUTS AVAILABLE</span>
          <strong className="team-timeout-count">{timeoutRemaining}/{timeoutsPerSet}</strong>
        </div>
      </section>

      <dialog
        ref={teamActionsDialogRef}
        className="config-dialog team-actions-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={`team-actions-title-${team.id}`}
        onClose={handleTeamActionsClosed}
        onClick={(event) => {
          if (event.target === teamActionsDialogRef.current) closeTeamActions();
        }}
      >
        <div className="config-dialog__panel">
          <div className="config-dialog__head">
            <div>
              <span className="eyebrow">TEAM ACTIONS</span>
              <h3 id={`team-actions-title-${team.id}`}>{team.name}</h3>
            </div>
            <button type="button" className="config-dialog__close" aria-label={'Close ' + team.name + ' actions'} onClick={closeTeamActions}>×</button>
          </div>
          <p className="config-dialog__hint">Score corrections and match controls</p>
          <div className="team-actions-menu">
            <button type="button" className="team-actions-menu__button" onClick={() => { onRemove(); closeTeamActions(); }} disabled={disabled || score === 0}>REMOVE POINT</button>
            <button type="button" className="team-actions-menu__button" onClick={() => { onTimeout(); closeTeamActions(); }} disabled={timeoutDisabled}>CALL TIMEOUT</button>
            {showWin && onWin && <button type="button" className="team-actions-menu__button team-actions-menu__button--warning" onClick={() => { onWin(); closeTeamActions(); }} disabled={winDisabled}>WIN MATCH</button>}
          </div>
        </div>
      </dialog>
    </article>
  );
}
