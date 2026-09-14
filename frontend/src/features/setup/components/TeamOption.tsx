import type { Team } from '@volley/shared';
import { TeamLogo } from '../../../components/brand';
import { AppIcon } from '../../../components/ui/AppIcon';

export function TeamOption({ team, selected, disabled, onClick }: { team: Team; selected: boolean; disabled?: boolean; onClick: () => void }) {
  const isDisabled = Boolean(disabled && !selected);
  return (
    <button
      className={selected ? 'team-option is-selected' : 'team-option'}
      onClick={isDisabled ? undefined : onClick}
      type="button"
      aria-pressed={selected}
      disabled={isDisabled}
      aria-disabled={isDisabled || undefined}
    >
      <TeamLogo team={team} />
      <span>{team.name}</span>
      <span className="select-indicator" aria-hidden="true"><AppIcon name="add" size={20} /></span>
    </button>
  );
}
