import Fastify from 'fastify';
import type { ScoreboardDb } from './composition/scoreboard-db.js';
import { databasePath } from './config/env.js';
import { createScoreboardDb } from './composition/composition.js';
import { registerWebsocket } from './interface-adapters/plugins/websocket.js';
import { registerStatic } from './interface-adapters/plugins/static.js';
import { registerTeamRoutes } from './interface-adapters/controllers/team.controller.js';
import { registerNetworkRoutes } from './interface-adapters/controllers/network.controller.js';
import { registerMatchRoutes } from './interface-adapters/controllers/match.controller.js';
import { registerSoundRoutes } from './interface-adapters/controllers/sound.controller.js';
import { registerHealthRoutes } from './interface-adapters/controllers/health.controller.js';
import { createWsHandler } from './interface-adapters/websocket/handler.js';

export async function buildApp(options?: { db?: ScoreboardDb }) {
  const db = options?.db ?? createScoreboardDb(databasePath);
  const app = Fastify({ logger: false });

  await registerWebsocket(app);
  await app.register((await import('@fastify/multipart')).default, { limits: { fileSize: 5 * 1024 * 1024 } });

  registerTeamRoutes(app, db);
  registerNetworkRoutes(app);
  registerMatchRoutes(app, db);
  registerSoundRoutes(app, db);
  registerHealthRoutes(app);

  app.get('/ws', { websocket: true }, createWsHandler(db));

  await registerStatic(app);

  return { app, db };
}
