import type { ScoreboardDb } from '../db.js';

export function createTeamHandlers(db: ScoreboardDb) {
  return {
    listTeams: async () => db.listTeams(),
  };
}

export function registerTeamRoutes(app: any, db: ScoreboardDb) {
  app.get('/api/teams', async () => db.listTeams());
}
