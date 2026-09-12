import { randomUUID } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { createInitialState, type MatchAction, type MatchRecord, type MatchState } from '@volley/shared';
import { findRow, getActiveMatch, getMatch } from '../repositories/match.repository.js';
import { listTeams } from '../repositories/team.repository.js';

export class MatchService {
  constructor(private readonly db: DatabaseSync) {}

  createMatch(teamAId: string, teamBId: string): MatchRecord {
    if (teamAId === teamBId) throw new Error('Choose two different teams');
    if (!listTeams(this.db).some((team) => team.id === teamAId) || !listTeams(this.db).some((team) => team.id === teamBId)) throw new Error('Unknown team');
    if (getActiveMatch(this.db)) throw new Error('An active match already exists');
    const id = randomUUID();
    const now = new Date().toISOString();
    const state = createInitialState(id, teamAId, teamBId);
    this.db.prepare(`INSERT INTO matches (id, team_a_id, team_b_id, state_json, undo_json, created_at)
      VALUES (?, ?, ?, ?, ?, ?)`).run(id, teamAId, teamBId, JSON.stringify(state), '[]', now);
    return getMatch(this.db, id)!;
  }

  saveAction(id: string, action: MatchAction, state: MatchState, previousState: MatchState, canUndo = true): MatchRecord {
    const row = findRow(this.db, id);
    if (!row) throw new Error('Match not found');
    const undo = JSON.parse(row.undo_json) as MatchState[];
    if (canUndo) undo.push(previousState);
    const completedAt = state.status === 'completed' ? new Date().toISOString() : null;
    this.db.prepare('UPDATE matches SET state_json = ?, undo_json = ?, completed_at = COALESCE(?, completed_at) WHERE id = ?')
      .run(JSON.stringify(state), JSON.stringify(undo), completedAt, id);
    this.db.prepare('INSERT INTO match_events (match_id, action_type, payload_json, created_at) VALUES (?, ?, ?, ?)')
      .run(id, action.type, JSON.stringify(action), new Date().toISOString());
    return getMatch(this.db, id)!;
  }

  undo(id: string): MatchRecord {
    const row = findRow(this.db, id);
    if (!row) throw new Error('Match not found');
    const undo = JSON.parse(row.undo_json) as MatchState[];
    const previousState = undo.pop();
    if (!previousState) throw new Error('Nothing to undo');
    const state = { ...previousState, version: JSON.parse(row.state_json).version + 1, lastAction: 'Last action undone' };
    this.db.prepare('UPDATE matches SET state_json = ?, undo_json = ?, completed_at = NULL WHERE id = ?')
      .run(JSON.stringify(state), JSON.stringify(undo), id);
    this.db.prepare('INSERT INTO match_events (match_id, action_type, payload_json, created_at) VALUES (?, ?, ?, ?)')
      .run(id, 'UNDO', '{}', new Date().toISOString());
    return getMatch(this.db, id)!;
  }

  abortMatch(id: string): MatchRecord {
    const row = findRow(this.db, id);
    if (!row) throw new Error('Match not found');
    const state = JSON.parse(row.state_json) as MatchState;
    if (state.status === 'completed') return getMatch(this.db, id)!;
    const next: MatchState = {
      ...state,
      status: 'completed',
      winnerId: state.teamAId,
      activeTimeoutTeamId: undefined,
      version: state.version + 1,
      lastAction: 'Match aborted',
    };
    const undo = JSON.parse(row.undo_json) as MatchState[];
    undo.push(state);
    const completedAt = new Date().toISOString();
    this.db.prepare('UPDATE matches SET state_json = ?, undo_json = ?, completed_at = COALESCE(?, completed_at) WHERE id = ?')
      .run(JSON.stringify(next), JSON.stringify(undo), completedAt, id);
    this.db.prepare('INSERT INTO match_events (match_id, action_type, payload_json, created_at) VALUES (?, ?, ?, ?)')
      .run(id, 'ABORT_MATCH', JSON.stringify({ type: 'END_MATCH' }), new Date().toISOString());
    return getMatch(this.db, id)!;
  }
}
