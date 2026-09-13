import type { Team } from '@volley/shared';
import { TeamLogo } from '../../../components/brand';
import type { MatchAnimationEvent } from '../../match';

export function TvTeam({ team, score, hideScore, winner = false, animation }: { team: Team; score: number; hideScore?: boolean; winner?: boolean; animation?: MatchAnimationEvent | null }) {
  const isPointAnimation = animation?.type === 'point-left' || animation?.type === 'point-right' || animation?.type === 'point-removed';
  const isTeamAnimation = isPointAnimation && animation.teamId === team.id;
  const isWinnerAnimation = (animation?.type === 'set-complete' || animation?.type === 'match-complete') && animation.teamId === team.id;
  const isSideSwapAnimation = animation?.type === 'sides-swapped';
  const showMotionOverlay = isTeamAnimation || isWinnerAnimation || isSideSwapAnimation;
  const className = [
    'tv-team',
    winner ? 'is-match-winner' : '',
    isTeamAnimation ? 'is-score-changing' : '',
    isWinnerAnimation ? 'is-event-winner' : '',
    isSideSwapAnimation ? 'is-sides-swapping' : '',
  ].filter(Boolean).join(' ');
  const scoreClassName = [
    'tv-score',
    isTeamAnimation ? `is-${animation?.type}` : '',
  ].filter(Boolean).join(' ');

  return (
    <section className={className}>
      {showMotionOverlay && animation && <span key={animation.key} className={'tv-team-motion tv-team-motion--' + animation.type} aria-hidden="true" />}
      <div className="tv-team-heading">
        <TeamLogo team={team} size="large" />
        <div>
          <span>TEAM</span>
          <h2>{team.name}</h2>
        </div>
      </div>
      {!hideScore && <div key={isTeamAnimation ? animation?.key : 'score'} className={scoreClassName} aria-live="polite" aria-atomic="true" aria-label={team.name + ' score'}>{score}</div>}
    </section>
  );
}
