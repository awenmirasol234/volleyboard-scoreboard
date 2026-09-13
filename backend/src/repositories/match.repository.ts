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

export class MatchRepository {
  constructor(private readonly db: DatabaseSync) {}

  mapRow(row: MatchRow): MatchRecord {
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

  findRow(id: string): MatchRow | undefined {
    return this.db.prepare('SELECT * FROM matches WHERE id = ?').get(id) as MatchRow | undefined;
  }

  getMatch(id: string): MatchRecord | undefined {
    const row = this.findRow(id);
    return row ? this.mapRow(row) : undefined;
  }

  getActiveMatch(): MatchRecord | undefined {
    const row = this.db.prepare("SELECT * FROM matches WHERE json_extract(state_json, '$.status') != 'completed' ORDER BY created_at DESC LIMIT 1").get() as MatchRow | undefined;
    return row ? this.mapRow(row) : undefined;
  }
}
