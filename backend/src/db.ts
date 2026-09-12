import path from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import type { MatchAction, MatchRecord, MatchState, Team } from '@volley/shared';
import { createDatabase } from './db/connection.js';
import { TeamRepository } from './repositories/team.repository.js';
import { MatchRepository, type MatchRow } from './repositories/match.repository.js';
import { MatchService } from './services/match.service.js';

export class ScoreboardDb {
  private readonly db: DatabaseSync;
  private readonly teamRepo: TeamRepository;
  private readonly matchRepo: MatchRepository;
  private readonly matchService: MatchService;

  constructor(filePath = path.resolve(process.cwd(), 'database', 'scoreboard.db')) {
    this.db = createDatabase(filePath);
    this.teamRepo = new TeamRepository(this.db);
    this.matchRepo = new MatchRepository(this.db);
    this.matchService = new MatchService(this.db);
  }

  close() { this.db.close(); }

  listTeams(): Team[] {
    return this.teamRepo.listTeams();
  }

  private mapRow(row: MatchRow): MatchRecord {
    return this.matchRepo.mapRow(row);
  }

  private findRow(id: string): MatchRow | undefined {
    return this.matchRepo.findRow(id);
  }

  getMatch(id: string): MatchRecord | undefined {
    return this.matchRepo.getMatch(id);
  }

  getActiveMatch(): MatchRecord | undefined {
    return this.matchRepo.getActiveMatch();
  }

  createMatch(teamAId: string, teamBId: string): MatchRecord {
    return this.matchService.createMatch(teamAId, teamBId);
  }

  saveAction(id: string, action: MatchAction, state: MatchState, previousState: MatchState, canUndo = true): MatchRecord {
    return this.matchService.saveAction(id, action, state, previousState, canUndo);
  }

  undo(id: string): MatchRecord {
    return this.matchService.undo(id);
  }

  abortMatch(id: string): MatchRecord {
    return this.matchService.abortMatch(id);
  }
}

export * from './db/connection.js';
export * from './repositories/team.repository.js';
export * from './repositories/match.repository.js';
export * from './services/match.service.js';
