import type { WebSocket } from '@fastify/websocket';
import type { MatchRecord } from '@volley/shared';
import { publicMatch } from '../presenters/mappers.js';

export const viewers = new Set<WebSocket>();

export function addViewer(socket: WebSocket) {
  const remove = () => viewers.delete(socket);
  viewers.add(socket);
  socket.on('close', remove);
  socket.on('error', remove);
}

export function sendToViewer(socket: WebSocket, message: string) {
  if (socket.readyState !== 1) return false;
  try {
    socket.send(message);
    return true;
  } catch {
    viewers.delete(socket);
    return false;
  }
}

export function broadcast(record: MatchRecord) {
  const message = JSON.stringify({ type: 'MATCH_STATE', match: publicMatch(record) });
  for (const socket of viewers) {
    sendToViewer(socket, message);
  }
}
