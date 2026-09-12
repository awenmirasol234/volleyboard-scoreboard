import type { CSSProperties } from 'react';
import type { Team } from '@volley/shared';
import { TeamLogo } from './Brand';

export function ScorePanel({
  team,
  score,
  sets,
  serving,
  onPoint,
  onRemove,
  disabled,
  timeoutRemaining,
  onTimeout,
  timeoutDisabled,
}: {
  team: Team;
  score: number;
  sets: number;
  serving: boolean;
  onPoint: () => void;
  onRemove: () => void;
  disabled: boolean;
  timeoutRemaining: number;
  onTimeout: () => void;
  timeoutDisabled: boolean;
}) {
  return (
    <article className="score-panel" style={{ '--team-accent': 'var(--accent)' } as CSSProperties}>
      <div className="score-panel-top">
        <TeamLogo team={team} size="large" />
        <div className="team-copy">
          <span className="team-side-label">{serving ? 'SERVING' : 'TEAM'}</span>
          <h2>{team.name}</h2>
          <span className="sets-label">{sets} SETS WON</span>
        </div>
        {serving && <span className="serve-badge" aria-label={team.name + ' is serving'}>●</span>}
      </div>
      <div className="score-actions">
        <div className="score-value">
          <span className="score-number" aria-live="polite" aria-atomic="true">{score}</span>
        </div>
        <div className="score-controls">
          <button className="score-button score-button--plus" onClick={onPoint} disabled={disabled} type="button" aria-label={'Add point to ' + team.name}>
            + ADD POINT
          </button>
          <button className="remove-button score-button--minus" onClick={onRemove} disabled={disabled || score === 0} type="button" aria-label={'Remove last point from ' + team.name}>
            − REMOVE
          </button>
        </div>
      </div>
      <div className="score-timeout"><div className="timeout-row timeout-row--panel"><span>TIMEOUTS</span><strong>{timeoutRemaining}</strong><button onClick={onTimeout} disabled={timeoutDisabled}>CALL TIMEOUT</button></div></div>
    </article>
  );
}
