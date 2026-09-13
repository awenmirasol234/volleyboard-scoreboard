import type { CSSProperties } from 'react';
import type { Team } from '@volley/shared';
import { TeamLogo } from '../../../components/brand';

export function ScorePanel({
  team,
  score,
  onPoint,
  onRemove,
  disabled,
  timeoutRemaining,
  onTimeout,
  timeoutDisabled,
  onWin,
  showWin = false,
  winDisabled = false,
}: {
  team: Team;
  score: number;
  onPoint: () => void;
  onRemove: () => void;
  disabled: boolean;
  timeoutRemaining: number;
  onTimeout: () => void;
  timeoutDisabled: boolean;
  onWin?: () => void;
  showWin?: boolean;
  winDisabled?: boolean;
}) {
  return (
    <article className="team-panel" style={{ '--team-accent': 'var(--accent)' } as CSSProperties}>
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
        <span className="team-score-number" aria-live="polite" aria-atomic="true">{score}</span>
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
          <strong className="team-timeout-count">{timeoutRemaining}/2</strong>
        </div>
        <button className="team-timeout-button" onClick={onTimeout} disabled={timeoutDisabled} type="button">
          CALL TIMEOUT
        </button>
      </section>
    </article>
  );
}
