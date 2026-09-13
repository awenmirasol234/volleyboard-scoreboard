import Fastify from 'fastify';
import type { ScoreboardDb } from './db/scoreboard-db.js';
import { databasePath } from './config/env.js';
import { createScoreboardDb } from './db/composition.js';
import { registerWebsocket } from './plugins/websocket.js';
import { registerStatic } from './plugins/static.js';
import { registerTeamRoutes } from './controllers/team.controller.js';
import { registerNetworkRoutes } from './controllers/network.controller.js';
import { registerMatchRoutes } from './controllers/match.controller.js';
import { registerSoundRoutes } from './controllers/sound.controller.js';
import { createWsHandler } from './ws/handler.js';

export async function buildApp(options?: { db?: ScoreboardDb }) {
  const db = options?.db ?? createScoreboardDb(databasePath);
  const app = Fastify({ logger: false });

  await registerWebsocket(app);
  await app.register((await import('@fastify/multipart')).default, { limits: { fileSize: 5 * 1024 * 1024 } });

  registerTeamRoutes(app, db);
  registerNetworkRoutes(app);
  registerMatchRoutes(app, db);
  registerSoundRoutes(app, db);

  app.get('/ws', { websocket: true }, createWsHandler(db));

  await registerStatic(app);

  return { app, db };
}
