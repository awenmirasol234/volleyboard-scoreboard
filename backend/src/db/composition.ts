import path from 'node:path';
import { createDatabase } from './connection.js';
import { TeamRepository } from '../repositories/team.repository.js';
import { MatchRepository } from '../repositories/match.repository.js';
import { MatchService } from '../services/match.service.js';
import { ScoreboardDb } from '../db.js';

export function createScoreboardDb(filePath = path.resolve(process.cwd(), 'database', 'scoreboard.db')): ScoreboardDb {
  const db = createDatabase(filePath);
  const teamRepo = new TeamRepository(db);
  const matchRepo = new MatchRepository(db);
  const matchService = new MatchService(matchRepo, teamRepo);
  return new ScoreboardDb(db, teamRepo, matchRepo, matchService);
}

export function createDatabaseStack(filePath = path.resolve(process.cwd(), 'database', 'scoreboard.db')) {
  const db = createDatabase(filePath);
  const teamRepo = new TeamRepository(db);
  const matchRepo = new MatchRepository(db);
  const matchService = new MatchService(matchRepo, teamRepo);
  const scoreboardDb = new ScoreboardDb(db, teamRepo, matchRepo, matchService);
  return { db, teamRepo, matchRepo, matchService, scoreboardDb };
}
