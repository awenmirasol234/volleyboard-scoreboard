import { applyAction, type MatchAction, type MatchConfig, type MatchRecord } from '@volley/shared';
import type { FastifyInstance } from 'fastify';
import type { ScoreboardDb } from '../db/scoreboard-db.js';
import { broadcast } from '../ws/broadcast.js';
import { publicMatch } from '../utils/mappers.js';

function actionFromBody(body: unknown): MatchAction {
  if (!body || typeof body !== 'object' || !('action' in body)) throw new Error('Request must include an action');
  return (body as { action: MatchAction }).action;
}

type MatchParams = { id: string };
type CreateMatchBody = { teamAId?: string; teamBId?: string; config?: Partial<MatchConfig> };
type ActionBody = { action?: MatchAction };

export function registerMatchRoutes(app: FastifyInstance, db: ScoreboardDb) {
  app.get('/api/matches/active', async () => {
    const match = db.getActiveMatch();
    return match ? publicMatch(match) : null;
  });

  app.get<{ Params: MatchParams }>('/api/matches/:id', async (request, reply) => {
    const match = db.getMatch(request.params.id);
    if (!match) return reply.code(404).send({ error: 'Match not found' });
    return publicMatch(match);
  });

  app.post<{ Body: CreateMatchBody }>('/api/matches', async (request, reply) => {
    try {
      const body = request.body;
      const match = db.createMatch(body.teamAId ?? '', body.teamBId ?? '', body.config);
      const payload = publicMatch(match);
      broadcast(match);
      return reply.code(201).send(payload);
    } catch (error) {
      return reply.code(400).send({ error: error instanceof Error ? error.message : 'Unable to create match' });
    }
  });

  app.post<{ Params: MatchParams; Body: ActionBody }>('/api/matches/:id/actions', async (request, reply) => {
    const id = request.params.id;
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

  app.delete<{ Params: MatchParams }>('/api/matches/:id', async (request, reply) => {
    const id = request.params.id;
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

  app.post<{ Params: MatchParams }>('/api/matches/:id/abort', async (request, reply) => {
    const id = request.params.id;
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
}
