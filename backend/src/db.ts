import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { TEAM_SEED, createInitialState, type MatchAction, type MatchRecord, type MatchState, type Team } from '@volley/shared';

interface MatchRow {
  id: string;
  team_a_id: string;
  team_b_id: string;
  state_json: string;
  undo_json: string;
  created_at: string;
  completed_at: string | null;
}

export class ScoreboardDb {
  private readonly db: DatabaseSync;

  constructor(filePath = path.resolve(process.cwd(), 'database', 'scoreboard.db')) {
    if (filePath !== ':memory:') mkdirSync(path.dirname(filePath), { recursive: true });
    this.db = new DatabaseSync(filePath);
    this.db.exec('PRAGMA journal_mode = WAL');
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS teams (id TEXT PRIMARY KEY, name TEXT NOT NULL, logo TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS matches (
        id TEXT PRIMARY KEY,
        team_a_id TEXT NOT NULL,
        team_b_id TEXT NOT NULL,
        state_json TEXT NOT NULL,
        undo_json TEXT NOT NULL,
        created_at TEXT NOT NULL,
        completed_at TEXT
      );
      CREATE TABLE IF NOT EXISTS match_events (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        match_id TEXT NOT NULL,
        action_type TEXT NOT NULL,
        payload_json TEXT NOT NULL,
        created_at TEXT NOT NULL
      );
    `);
    const insert = this.db.prepare('INSERT OR IGNORE INTO teams (id, name, logo) VALUES (@id, @name, @logo)');
    TEAM_SEED.forEach((team) => insert.run({ id: team.id, name: team.name, logo: team.logo }));
  }

  close() { this.db.close(); }

  listTeams(): Team[] {
    return this.db.prepare('SELECT id, name, logo FROM teams ORDER BY name').all() as unknown as Team[];
  }

  private mapRow(row: MatchRow): MatchRecord {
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

  private findRow(id: string): MatchRow | undefined {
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

  createMatch(teamAId: string, teamBId: string): MatchRecord {
    if (teamAId === teamBId) throw new Error('Choose two different teams');
    if (!this.listTeams().some((team) => team.id === teamAId) || !this.listTeams().some((team) => team.id === teamBId)) throw new Error('Unknown team');
    if (this.getActiveMatch()) throw new Error('An active match already exists');
    const id = randomUUID();
    const now = new Date().toISOString();
    const state = createInitialState(id, teamAId, teamBId);
    this.db.prepare(`INSERT INTO matches (id, team_a_id, team_b_id, state_json, undo_json, created_at)
      VALUES (?, ?, ?, ?, ?, ?)`).run(id, teamAId, teamBId, JSON.stringify(state), '[]', now);
    return this.getMatch(id)!;
  }

  saveAction(id: string, action: MatchAction, state: MatchState, previousState: MatchState, canUndo = true): MatchRecord {
    const row = this.findRow(id);
    if (!row) throw new Error('Match not found');
    const undo = JSON.parse(row.undo_json) as MatchState[];
    if (canUndo) undo.push(previousState);
    const completedAt = state.status === 'completed' ? new Date().toISOString() : null;
    this.db.prepare('UPDATE matches SET state_json = ?, undo_json = ?, completed_at = COALESCE(?, completed_at) WHERE id = ?')
      .run(JSON.stringify(state), JSON.stringify(undo), completedAt, id);
    this.db.prepare('INSERT INTO match_events (match_id, action_type, payload_json, created_at) VALUES (?, ?, ?, ?)')
      .run(id, action.type, JSON.stringify(action), new Date().toISOString());
    return this.getMatch(id)!;
  }

  undo(id: string): MatchRecord {
    const row = this.findRow(id);
    if (!row) throw new Error('Match not found');
    const undo = JSON.parse(row.undo_json) as MatchState[];
    const previousState = undo.pop();
    if (!previousState) throw new Error('Nothing to undo');
    const state = { ...previousState, version: JSON.parse(row.state_json).version + 1, lastAction: 'Last action undone' };
    this.db.prepare('UPDATE matches SET state_json = ?, undo_json = ?, completed_at = NULL WHERE id = ?')
      .run(JSON.stringify(state), JSON.stringify(undo), id);
    this.db.prepare('INSERT INTO match_events (match_id, action_type, payload_json, created_at) VALUES (?, ?, ?, ?)')
      .run(id, 'UNDO', '{}', new Date().toISOString());
    return this.getMatch(id)!;
  }

  abortMatch(id: string): MatchRecord {
    const row = this.findRow(id);
    if (!row) throw new Error('Match not found');
    const state = JSON.parse(row.state_json) as MatchState;
    if (state.status === 'completed') return this.getMatch(id)!;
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
    return this.getMatch(id)!;
  }
}
