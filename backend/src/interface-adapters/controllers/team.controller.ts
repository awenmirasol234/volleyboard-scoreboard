import type { FastifyInstance } from 'fastify';
import type { ScoreboardDb } from '../../composition/scoreboard-db.js';

export function registerTeamRoutes(app: FastifyInstance, db: ScoreboardDb) {
  app.get('/api/teams', async () => db.listTeams());
}
