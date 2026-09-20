import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { tmpdir } from 'node:os';
import { createDatabase } from '../infrastructure/database/connection.js';
import { TeamRepository } from '../infrastructure/persistence/team.repository.js';
import { MatchRepository } from '../infrastructure/persistence/match.repository.js';
import { MatchService } from '../application/services/match.service.js';
import { ScoreboardDb } from './scoreboard-db.js';
import { SoundService } from '../application/services/sound.service.js';

export function createScoreboardDb(filePath = path.resolve(process.cwd(), 'database', 'scoreboard.db')): ScoreboardDb {
  const db = createDatabase(filePath);
  const teamRepo = new TeamRepository(db);
  const matchRepo = new MatchRepository(db);
  const matchService = new MatchService(matchRepo, teamRepo);
  const soundService = new SoundService(db, filePath === ':memory:' ? path.join(tmpdir(), `volleyball-scoreboard-sounds-${randomUUID()}`) : path.resolve(path.dirname(filePath), 'sounds'));
  return new ScoreboardDb(db, teamRepo, matchRepo, matchService, soundService);
}
