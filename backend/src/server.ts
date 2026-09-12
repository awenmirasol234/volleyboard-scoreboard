import Fastify from 'fastify';
import fastifyStatic from '@fastify/static';
import fastifyWebsocket from '@fastify/websocket';
import { existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { WebSocket } from '@fastify/websocket';
import { applyAction, type MatchAction, type MatchRecord } from '@volley/shared';
import { ScoreboardDb } from './db.js';

const port = Number(process.env.PORT ?? 3000);
const host = process.env.HOST ?? '0.0.0.0';
const repoRoot = existsSync(path.resolve(process.cwd(), 'frontend')) ? process.cwd() : path.resolve(process.cwd(), '..');
const frontendRoot = path.resolve(repoRoot, 'frontend', 'dist');
const logosRoot = path.resolve(repoRoot, 'logos');
const db = new ScoreboardDb(process.env.DATABASE_PATH ?? path.resolve(repoRoot, 'database', 'scoreboard.db'));
const viewers = new Set<WebSocket>();

function networkAddress() {
  const interfaces = os.networkInterfaces();
  for (const entries of Object.values(interfaces)) {
    for (const entry of entries ?? []) {
      if (entry.family === 'IPv4' && !entry.internal) return entry.address;
    }
  }
  return 'localhost';
}

function publicMatch(record: MatchRecord) {
  return { ...record, displayUrl: `http://${networkAddress()}:${port}/view` };
}

function broadcast(record: MatchRecord) {
  const message = JSON.stringify({ type: 'MATCH_STATE', match: publicMatch(record) });
  for (const socket of viewers) {
    if (socket.readyState === 1) socket.send(message);
  }
}

function actionFromBody(body: unknown): MatchAction {
  if (!body || typeof body !== 'object' || !('action' in body)) throw new Error('Request must include an action');
  return (body as { action: MatchAction }).action;
}

const app = Fastify({ logger: true });
await app.register(fastifyWebsocket);

app.get('/api/teams', async () => db.listTeams());
app.get('/api/network-info', async () => ({ host: networkAddress(), port, controlUrl: `http://localhost:${port}/control` }));
app.get('/api/matches/active', async () => {
  const match = db.getActiveMatch();
  return match ? publicMatch(match) : null;
});
app.get('/api/matches/:id', async (request, reply) => {
  const match = db.getMatch((request.params as { id: string }).id);
  if (!match) return reply.code(404).send({ error: 'Match not found' });
  return publicMatch(match);
});
app.post('/api/matches', async (request, reply) => {
  try {
    const body = request.body as { teamAId?: string; teamBId?: string };
    const match = db.createMatch(body.teamAId ?? '', body.teamBId ?? '');
    const payload = publicMatch(match);
    broadcast(match);
    return reply.code(201).send(payload);
  } catch (error) {
    return reply.code(400).send({ error: error instanceof Error ? error.message : 'Unable to create match' });
  }
});
app.post('/api/matches/:id/actions', async (request, reply) => {
  const id = (request.params as { id: string }).id;
  const current = db.getMatch(id);
  if (!current) return reply.code(404).send({ error: 'Match not found' });
  try {
    const action = actionFromBody(request.body);
    if (action.type === 'UNDO') { const undone = db.undo(id); broadcast(undone); return publicMatch(undone); }
    const previous = current.state;
    const result = applyAction(previous, action);
    const updated = db.saveAction(id, action, result.state, previous, action.type !== 'RESET_MATCH' && action.type !== 'REMATCH');
    broadcast(updated);
    return publicMatch(updated);
  } catch (error) {
    return reply.code(400).send({ error: error instanceof Error ? error.message : 'Unable to apply action' });
  }
});
app.delete('/api/matches/:id', async (request, reply) => {
  const id = (request.params as { id: string }).id;
  const current = db.getMatch(id);
  if (!current) return reply.code(404).send({ error: 'Match not found' });
  try {
    const updated = db.abortMatch(id);
    broadcast(updated);
    return publicMatch(updated);
  } catch (error) {
    return reply.code(400).send({ error: error instanceof Error ? error.message : 'Unable to abort match' });
  }
});
app.post('/api/matches/:id/abort', async (request, reply) => {
  const id = (request.params as { id: string }).id;
  const current = db.getMatch(id);
  if (!current) return reply.code(404).send({ error: 'Match not found' });
  try {
    const updated = db.abortMatch(id);
    broadcast(updated);
    return publicMatch(updated);
  } catch (error) {
    return reply.code(400).send({ error: error instanceof Error ? error.message : 'Unable to abort match' });
  }
});

app.get('/ws', { websocket: true }, (socket, request) => {
  const query = request.query as { matchId?: string };
  if (query.matchId) {
    const match = db.getMatch(query.matchId);
    if (!match) {
      socket.close(1008, 'Match not found');
      return;
    }
    viewers.add(socket);
    socket.send(JSON.stringify({ type: 'MATCH_STATE', match: publicMatch(match) }));
    socket.on('close', () => viewers.delete(socket));
    return;
  }
  const active = db.getActiveMatch();
  viewers.add(socket);
  if (active) socket.send(JSON.stringify({ type: 'MATCH_STATE', match: publicMatch(active) }));
  socket.on('close', () => viewers.delete(socket));
});

if (existsSync(logosRoot)) await app.register(fastifyStatic, { root: logosRoot, prefix: '/logos/', decorateReply: false });
if (existsSync(frontendRoot)) {
  await app.register(fastifyStatic, { root: frontendRoot, prefix: '/' });
  app.setNotFoundHandler((request, reply) => {
    if (request.method === 'GET' && !request.url.startsWith('/api') && !request.url.startsWith('/ws')) return reply.sendFile('index.html');
    return reply.code(404).send({ error: 'Not found' });
  });
}

await app.listen({ port, host });
app.log.info(`Controller: http://localhost:${port}/control`);
app.log.info(`LAN address: http://${networkAddress()}:${port}`);

process.on('SIGINT', () => { db.close(); process.exit(0); });
process.on('SIGTERM', () => { db.close(); process.exit(0); });
