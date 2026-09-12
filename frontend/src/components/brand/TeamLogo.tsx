import type { Team } from '@volley/shared';

export function TeamLogo({ team, size = 'normal' }: { team: Team; size?: 'normal' | 'large' }) {
  return <div className={size === 'large' ? 'team-logo team-logo-large' : 'team-logo'}><img src={team.logo} alt={team.name + ' logo'} /></div>;
}
