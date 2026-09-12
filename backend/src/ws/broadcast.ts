import type { WebSocket } from '@fastify/websocket';
import type { MatchRecord } from '@volley/shared';
import { publicMatch } from '../utils/mappers.js';

export const viewers = new Set<WebSocket>();

export function broadcast(record: MatchRecord) {
  const message = JSON.stringify({ type: 'MATCH_STATE', match: publicMatch(record) });
  for (const socket of viewers) {
    if (socket.readyState === 1) socket.send(message);
  }
}
