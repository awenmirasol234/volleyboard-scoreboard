import type { DatabaseSync } from 'node:sqlite';
import type { Team } from '@volley/shared';

export class TeamRepository {
  constructor(private readonly db: DatabaseSync) {}

  listTeams(): Team[] {
    return this.db.prepare('SELECT id, name, logo FROM teams ORDER BY name').all() as unknown as Team[];
  }
}

export function listTeams(db: DatabaseSync): Team[] {
  return new TeamRepository(db).listTeams();
}
