import type { DatabaseSync } from 'node:sqlite';
import type { MatchAction, MatchConfig, MatchRecord, MatchState, Team } from '@volley/shared';
import type { TeamRepository } from '../infrastructure/persistence/team.repository.js';
import type { MatchRepository } from '../infrastructure/persistence/match.repository.js';
import type { MatchService } from '../application/services/match.service.js';
import type { SoundService } from '../application/services/sound.service.js';
import type { SoundEffectConfig } from '@volley/shared';
export class ScoreboardDb {
  constructor(private readonly db: DatabaseSync, private readonly teamRepo: TeamRepository, private readonly matchRepo: MatchRepository, private readonly matchService: MatchService, private readonly soundService: SoundService) {}
  close(): void { this.db.close(); }
  listTeams(): Team[] { return this.teamRepo.listTeams(); }
  getMatch(id: string): MatchRecord | undefined { return this.matchRepo.getMatch(id); }
  getActiveMatch(): MatchRecord | undefined { return this.matchRepo.getActiveMatch(); }
  getLatestMatch(): MatchRecord | undefined { return this.matchRepo.getLatestMatch(); }
  getDisplayMatch(): MatchRecord | undefined { return this.matchRepo.getDisplayMatch(); }
  createMatch(teamAId: string, teamBId: string, config?: Partial<MatchConfig>): MatchRecord { return this.matchService.createMatch(teamAId, teamBId, config); }
  saveAction(id: string, action: MatchAction, state: MatchState, previousState: MatchState, canUndo = true): MatchRecord { return this.matchService.saveAction(id, action, state, previousState, canUndo); }
  undo(id: string): MatchRecord { return this.matchService.undo(id); }
  abortMatch(id: string): MatchRecord { return this.matchService.abortMatch(id); }
  listSounds(): SoundEffectConfig[] { return this.soundService.list(); }
  uploadSound(id: string, originalName: string, mimeType: string, data: Buffer): SoundEffectConfig[] { return this.soundService.upload(id, originalName, mimeType, data); }
  resetSound(id: string): SoundEffectConfig[] { return this.soundService.reset(id); }
  setSoundEnabled(id: string, enabled: boolean): SoundEffectConfig[] { return this.soundService.setEnabled(id, enabled); }
}
