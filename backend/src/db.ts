import type { DatabaseSync } from 'node:sqlite';
import type { MatchAction, MatchConfig, MatchRecord, MatchState, Team } from '@volley/shared';
import type { TeamRepository } from './repositories/team.repository.js';
import type { MatchRepository } from './repositories/match.repository.js';
import type { MatchService } from './services/match.service.js';
export class ScoreboardDb {
  constructor(private readonly db: DatabaseSync, private readonly teamRepo: TeamRepository, private readonly matchRepo: MatchRepository, private readonly matchService: MatchService) {}
  close(): void { this.db.close(); }
  listTeams(): Team[] { return this.teamRepo.listTeams(); }
  getMatch(id: string): MatchRecord | undefined { return this.matchRepo.getMatch(id); }
  getActiveMatch(): MatchRecord | undefined { return this.matchRepo.getActiveMatch(); }
  createMatch(teamAId: string, teamBId: string, config?: Partial<MatchConfig>): MatchRecord { return this.matchService.createMatch(teamAId, teamBId, config); }
  saveAction(id: string, action: MatchAction, state: MatchState, previousState: MatchState, canUndo = true): MatchRecord { return this.matchService.saveAction(id, action, state, previousState, canUndo); }
  undo(id: string): MatchRecord { return this.matchService.undo(id); }
  abortMatch(id: string): MatchRecord { return this.matchService.abortMatch(id); }
}
