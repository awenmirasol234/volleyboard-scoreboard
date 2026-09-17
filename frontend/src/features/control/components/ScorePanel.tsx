import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { Team } from '@volley/shared';
import { TeamLogo } from '../../../components/brand';
import { AppIcon } from '../../../components/ui/AppIcon';
import type { MatchAnimationEvent } from '../../match';
import { TeamActionsDialog } from './TeamActionsDialog';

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
  pointDisabled = false,
  animation,
  winnerId,
  resultType,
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
  pointDisabled?: boolean;
  animation?: MatchAnimationEvent | null;
  winnerId?: string;
  resultType?: 'set' | 'match';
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
  const hasResult = Boolean(resultType && winnerId);
  const isResultWinner = hasResult && winnerId === team.id;
  const isResultLoser = hasResult && winnerId !== team.id;
  const resultLabel = resultType === 'match' ? 'MATCH' : 'SET';
  const showMotionOverlay = isTeamAnimation || isWinnerAnimation || isTimeoutAnimation || isSideSwapAnimation;
  const panelClassName = [
    'team-panel',
    isTeamAnimation ? 'is-score-changing' : '',
    isWinnerAnimation ? 'is-event-winner' : '',
    isTimeoutAnimation ? 'is-timeout-changing' : '',
    isSideSwapAnimation ? 'is-sides-swapping' : '',
    isResultWinner ? 'is-result-winner' : '',
    isResultLoser ? 'is-result-loser' : '',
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
          {hasResult && <span className={'team-panel-result ' + (isResultWinner ? 'is-winner' : 'is-loser')}>
            {resultLabel} {isResultWinner ? 'WINNER' : 'RUNNER-UP'}
          </span>}
        </div>
      </header>

      <div className="team-score-face">
        <span key={isTeamAnimation ? animation?.key : 'score'} className={scoreClassName} aria-live="polite" aria-atomic="true">{score}</span>
      </div>

      <div className="team-score-actions">
        <button
          className="team-action team-action--plus"
          onClick={onPoint}
          disabled={disabled || pointDisabled}
          type="button"
          aria-label={'Add point for ' + team.name}
        >
          <span className="team-action-icon" aria-hidden="true"><AppIcon name="add" size={22} /></span>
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
          <AppIcon name="more_vert" size={20} />
          <span>TEAM ACTIONS</span>
        </button>
      </div>

      <section className="team-timeout" aria-label={team.name + ' timeouts'}>
        <div className="team-timeout-head">
          <span className="team-timeout-label">TIMEOUTS AVAILABLE</span>
          <strong className="team-timeout-count">{timeoutRemaining}/{timeoutsPerSet}</strong>
        </div>
      </section>

      <TeamActionsDialog
        dialogRef={teamActionsDialogRef}
        team={team}
        score={score}
        disabled={disabled}
        timeoutDisabled={timeoutDisabled}
        onRemove={onRemove}
        onTimeout={onTimeout}
        onClose={closeTeamActions}
        onClosed={handleTeamActionsClosed}
      />
    </article>
  );
}
