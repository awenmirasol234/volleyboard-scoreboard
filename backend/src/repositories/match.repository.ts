import type { DatabaseSync } from 'node:sqlite';
import type { MatchRecord, MatchState } from '@volley/shared';

export interface MatchRow {
  id: string;
  team_a_id: string;
  team_b_id: string;
  state_json: string;
  undo_json: string;
  created_at: string;
  completed_at: string | null;
}

export function mapRow(row: MatchRow): MatchRecord {
  const state = JSON.parse(row.state_json) as MatchState;
  return {
    id: row.id,
    teamAId: row.team_a_id,
    teamBId: row.team_b_id,
    state,
    createdAt: row.created_at,
    ...(row.completed_at ? { completedAt: row.completed_at } : {}),
  };
}

export function findRow(db: DatabaseSync, id: string): MatchRow | undefined {
  return db.prepare('SELECT * FROM matches WHERE id = ?').get(id) as MatchRow | undefined;
}

export function getMatch(db: DatabaseSync, id: string): MatchRecord | undefined {
  const row = findRow(db, id);
  return row ? mapRow(row) : undefined;
}

export function getActiveMatch(db: DatabaseSync): MatchRecord | undefined {
  const row = db.prepare("SELECT * FROM matches WHERE json_extract(state_json, '$.status') != 'completed' ORDER BY created_at DESC LIMIT 1").get() as MatchRow | undefined;
  return row ? mapRow(row) : undefined;
}

export class MatchRepository {
  constructor(private readonly db: DatabaseSync) {}

  mapRow(row: MatchRow): MatchRecord {
    return mapRow(row);
  }

  findRow(id: string): MatchRow | undefined {
    return findRow(this.db, id);
  }

  getMatch(id: string): MatchRecord | undefined {
    return getMatch(this.db, id);
  }

  getActiveMatch(): MatchRecord | undefined {
    return getActiveMatch(this.db);
  }
}
