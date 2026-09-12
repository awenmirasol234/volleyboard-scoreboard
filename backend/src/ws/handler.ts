import type { WebSocket } from '@fastify/websocket';
import type { FastifyRequest } from 'fastify';
import type { ScoreboardDb } from '../db.js';
import { viewers } from './broadcast.js';
import { publicMatch } from '../utils/mappers.js';

export function createWsHandler(db: ScoreboardDb) {
  return (socket: WebSocket, request: FastifyRequest) => {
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
  };
}
