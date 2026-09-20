import type { WebSocket } from '@fastify/websocket';
import type { FastifyRequest } from 'fastify';
import type { ScoreboardDb } from '../../composition/scoreboard-db.js';
import { addViewer, sendToViewer } from './broadcast.js';
import { publicMatch } from '../presenters/mappers.js';

export function createWsHandler(db: ScoreboardDb) {
  return (socket: WebSocket, request: FastifyRequest) => {
    const query = request.query as { matchId?: string };
    if (query.matchId) {
      const match = db.getMatch(query.matchId);
      if (!match) {
        socket.close(1008, 'Match not found');
        return;
      }
      addViewer(socket);
      sendToViewer(socket, JSON.stringify({ type: 'MATCH_STATE', match: publicMatch(match) }));
      return;
    }
    const display = db.getDisplayMatch();
    addViewer(socket);
    if (display) sendToViewer(socket, JSON.stringify({ type: 'MATCH_STATE', match: publicMatch(display) }));
  };
}
