import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialState } from '@volley/shared';
import type { MatchRecord } from '@volley/shared';
import { addViewer, broadcast, sendToViewer, viewers } from '../src/interface-adapters/websocket/broadcast.js';
import { createScoreboardDb } from '../src/composition/composition.js';
import { createWsHandler } from '../src/interface-adapters/websocket/handler.js';

class FakeSocket {
  readyState = 1;
  sent: string[] = [];
  throwOnSend = false;
  private readonly listeners = new Map<string, () => void>();

  on(event: string, listener: () => void) {
    this.listeners.set(event, listener);
    return this;
  }

  send(message: string) {
    if (this.throwOnSend) throw new Error('socket is closed');
    this.sent.push(message);
  }

  emit(event: 'close' | 'error') {
    this.listeners.get(event)?.();
  }
}

function asSocket(socket: FakeSocket) {
  return socket as unknown as Parameters<typeof addViewer>[0];
}

function match(): MatchRecord {
  const state = createInitialState('match-1', 'palagsing', 'sakol');
  return {
    id: 'match-1',
    teamAId: 'palagsing',
    teamBId: 'sakol',
    state,
    createdAt: new Date(0).toISOString(),
  };
}

test.afterEach(() => viewers.clear());

test('removes viewers when they close or error', () => {
  const closeSocket = new FakeSocket();
  const errorSocket = new FakeSocket();
  addViewer(asSocket(closeSocket));
  addViewer(asSocket(errorSocket));

  closeSocket.emit('close');
  errorSocket.emit('error');

  assert.equal(viewers.size, 0);
});

test('removes a viewer when sending fails without interrupting broadcast', () => {
  const failedSocket = new FakeSocket();
  failedSocket.throwOnSend = true;
  const healthySocket = new FakeSocket();
  addViewer(asSocket(failedSocket));
  addViewer(asSocket(healthySocket));

  broadcast(match());

  assert.equal(viewers.has(asSocket(failedSocket)), false);
  assert.equal(healthySocket.sent.length, 1);
  assert.match(healthySocket.sent[0], /MATCH_STATE/);
  assert.equal(sendToViewer(asSocket(healthySocket), 'follow-up'), true);
  assert.equal(healthySocket.sent[1], 'follow-up');
});

test('sends the latest completed visible match as the initial display state', () => {
  const db = createScoreboardDb(':memory:');
  const match = db.createMatch('palagsing', 'sakol');
  const completed = { ...match.state, status: 'completed' as const, winnerId: 'palagsing', endReason: 'winner' as const, version: 1 };
  db.saveAction(match.id, { type: 'END_MATCH' }, completed, match.state);

  const socket = new FakeSocket();
  const handler = createWsHandler(db);
  handler(asSocket(socket), { query: {} } as never);

  assert.equal(socket.sent.length, 1);
  assert.match(socket.sent[0], /MATCH_STATE/);
  assert.match(socket.sent[0], /palagsing/);
  assert.equal(viewers.has(asSocket(socket)), true);
  db.close();
});
