import Fastify from 'fastify';
import { ScoreboardDb } from './db.js';
import { databasePath } from './config/env.js';
import { registerWebsocket } from './plugins/websocket.js';
import { registerStatic } from './plugins/static.js';
import { registerTeamRoutes } from './controllers/team.controller.js';
import { registerNetworkRoutes } from './controllers/network.controller.js';
import { registerMatchRoutes } from './controllers/match.controller.js';
import { createWsHandler } from './ws/handler.js';

export async function buildApp(options?: { db?: ScoreboardDb }) {
  const db = options?.db ?? new ScoreboardDb(databasePath);
  const app = Fastify({ logger: false });

  await registerWebsocket(app);

  registerTeamRoutes(app, db);
  registerNetworkRoutes(app);
  registerMatchRoutes(app, db);

  app.get('/ws', { websocket: true }, createWsHandler(db));

  await registerStatic(app);

  return { app, db };
}
