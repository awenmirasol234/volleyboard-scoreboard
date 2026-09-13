import { randomUUID } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { createInitialState, type MatchAction, type MatchRecord, type MatchState } from '@volley/shared';
import { MatchRepository } from '../repositories/match.repository.js';
import { TeamRepository } from '../repositories/team.repository.js';

export class MatchService {
  constructor(private readonly db: DatabaseSync, private readonly matchRepo: MatchRepository, private readonly teamRepo: TeamRepository) {}

  createMatch(teamAId: string, teamBId: string): MatchRecord {
    if (teamAId === teamBId) throw new Error('Choose two different teams');
    if (!this.teamRepo.listTeams().some((team) => team.id === teamAId) || !this.teamRepo.listTeams().some((team) => team.id === teamBId)) throw new Error('Unknown team');
    if (this.matchRepo.getActiveMatch()) throw new Error('An active match already exists');
    const id = randomUUID();
    const now = new Date().toISOString();
    const state = createInitialState(id, teamAId, teamBId);
    this.db.prepare(`INSERT INTO matches (id, team_a_id, team_b_id, state_json, undo_json, created_at)
      VALUES (?, ?, ?, ?, ?, ?)`).run(id, teamAId, teamBId, JSON.stringify(state), '[]', now);
    return this.matchRepo.getMatch(id)!;
  }

  saveAction(id: string, action: MatchAction, state: MatchState, previousState: MatchState, canUndo = true): MatchRecord {
    const row = this.matchRepo.findRow(id);
    if (!row) throw new Error('Match not found');
    const undo = JSON.parse(row.undo_json) as MatchState[];
    if (canUndo) undo.push(previousState);
    const completedAt = state.status === 'completed' ? new Date().toISOString() : null;
    this.db.prepare('UPDATE matches SET state_json = ?, undo_json = ?, completed_at = COALESCE(?, completed_at) WHERE id = ?')
      .run(JSON.stringify(state), JSON.stringify(undo), completedAt, id);
    this.db.prepare('INSERT INTO match_events (match_id, action_type, payload_json, created_at) VALUES (?, ?, ?, ?)')
      .run(id, action.type, JSON.stringify(action), new Date().toISOString());
    return this.matchRepo.getMatch(id)!;
  }

  undo(id: string): MatchRecord {
    const row = this.matchRepo.findRow(id);
    if (!row) throw new Error('Match not found');
    const undo = JSON.parse(row.undo_json) as MatchState[];
    const previousState = undo.pop();
    if (!previousState) throw new Error('Nothing to undo');
    const state = { ...previousState, version: JSON.parse(row.state_json).version + 1, lastAction: 'Last action undone' };
    this.db.prepare('UPDATE matches SET state_json = ?, undo_json = ?, completed_at = NULL WHERE id = ?')
      .run(JSON.stringify(state), JSON.stringify(undo), id);
    this.db.prepare('INSERT INTO match_events (match_id, action_type, payload_json, created_at) VALUES (?, ?, ?, ?)')
      .run(id, 'UNDO', '{}', new Date().toISOString());
    return this.matchRepo.getMatch(id)!;
  }

  abortMatch(id: string): MatchRecord {
    const row = this.matchRepo.findRow(id);
    if (!row) throw new Error('Match not found');
    const state = JSON.parse(row.state_json) as MatchState;
    if (state.status === 'completed') return this.matchRepo.getMatch(id)!;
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
    return this.matchRepo.getMatch(id)!;
  }
}
