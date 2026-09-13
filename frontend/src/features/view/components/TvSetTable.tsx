import type { SetScore } from '@volley/shared';
import type { MatchAnimationEvent } from '../../match';

export function TvSetTable({ sets, leftName, rightName, currentSet, animation }: { sets: SetScore[]; leftName: string; rightName: string; currentSet: number; animation?: MatchAnimationEvent | null }) {
  return (
    <div className="tv-set-table" aria-label="Set scores">
      <div className="tv-table-head"><span>{leftName}</span><span>SET</span><span>{rightName}</span></div>
      {sets.map((set) => (
        <div className={'tv-table-row ' + (set.set === currentSet ? 'current ' : '') + (set.winnerId ? 'winner ' : '') + (animation?.type === 'set-complete' && set.set === currentSet ? 'is-set-complete' : '')} key={set.set}>
          <span>{set.teamA}</span><span>{set.set}</span><span>{set.teamB}</span>
        </div>
      ))}
    </div>
  );
}
