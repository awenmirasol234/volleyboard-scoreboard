import type { CSSProperties } from 'react';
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
    <article className={panelClassName} style={{ '--team-accent': 'var(--accent)' } as CSSProperties}>
      {showMotionOverlay && animation && <span key={animation.key} className={'team-panel-motion team-panel-motion--' + animation.type} aria-hidden="true" />}
      <header className="team-panel-head">
        <div className="team-panel-logo">
          <TeamLogo team={team} size="large" />
        </div>
        <div className="team-panel-identity">
          <span className="team-side-label">TEAM</span>
          <h2 className="team-panel-name">{team.name}</h2>
        </div>
        {showWin && onWin && (
          <button
            className="team-panel-win"
            type="button"
            onClick={onWin}
            disabled={winDisabled}
            aria-label={`Declare ${team.name} as match winner`}
          >
            WIN MATCH
          </button>
        )}
      </header>

      <div className="team-score-face">
        <span key={isTeamAnimation ? animation?.key : 'score'} className={scoreClassName} aria-live="polite" aria-atomic="true">{score}</span>
      </div>

      <div className="team-score-actions">
        <button
          className="team-action team-action--minus"
          onClick={onRemove}
          disabled={disabled || score === 0}
          type="button"
          aria-label={'Remove last point from ' + team.name}
        >
          <span className="team-action-icon" aria-hidden="true">−</span>
          <span>REMOVE</span>
        </button>
        <button
          className="team-action team-action--plus"
          onClick={onPoint}
          disabled={disabled}
          type="button"
          aria-label={'Add point to ' + team.name}
        >
          <span className="team-action-icon" aria-hidden="true">+</span>
          <span>ADD POINT</span>
        </button>
      </div>

      <section className="team-timeout" aria-label={team.name + ' timeouts'}>
        <div className="team-timeout-head">
          <span className="team-timeout-label">TIMEOUTS</span>
          <strong className="team-timeout-count">{timeoutRemaining}/{timeoutsPerSet}</strong>
        </div>
        <button className="team-timeout-button" onClick={onTimeout} disabled={timeoutDisabled} type="button">
          CALL TIMEOUT
        </button>
      </section>
    </article>
  );
}
