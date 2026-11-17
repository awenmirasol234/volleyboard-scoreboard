import test from 'node:test';
import assert from 'node:assert/strict';
import { applyAction, beginMatch } from '@volley/shared';
import { buildApp } from '../src/app.js';
import { createScoreboardDb } from '../src/composition/composition.js';

test('display endpoint keeps completed results until explicit abort and then follows the next match', async (t) => {
  const db = createScoreboardDb(':memory:');
  const { app } = await buildApp({ db });
  t.after(async () => {
    await app.close();
    db.close();
  });

  const match = db.createMatch('palagsing', 'sakol');
  const completed = { ...match.state, status: 'completed' as const, winnerId: 'palagsing', endReason: 'winner' as const, version: 1 };
  db.saveAction(match.id, { type: 'END_MATCH' }, completed, match.state);

  const visible = await app.inject({ method: 'GET', url: '/api/matches/display' });
  assert.equal(visible.statusCode, 200);
  assert.equal(visible.json().id, match.id);

  const aborted = db.abortMatch(match.id);
  assert.equal(aborted.state.endReason, 'aborted');

  const waiting = await app.inject({ method: 'GET', url: '/api/matches/display' });
  assert.equal(waiting.statusCode, 200);
  assert.equal(waiting.json(), null);

  const next = db.createMatch('palagsing', 'sakol');
  const nextDisplay = await app.inject({ method: 'GET', url: '/api/matches/display' });
  assert.equal(nextDisplay.json().id, next.id);

  const active = await app.inject({ method: 'GET', url: '/api/matches/active' });
  assert.equal(active.json().id, next.id);
});

test('health endpoint reports ok', async (t) => {
  const db = createScoreboardDb(':memory:');
  const { app } = await buildApp({ db });
  t.after(async () => {
    await app.close();
    db.close();
  });

  const response = await app.inject({ method: 'GET', url: '/health' });
  assert.equal(response.statusCode, 200);
  assert.deepEqual(response.json(), { status: 'ok' });
});

test('administrative match endings are visible through the display endpoint', async (t) => {
  const db = createScoreboardDb(':memory:');
  const { app } = await buildApp({ db });
  t.after(async () => {
    await app.close();
    db.close();
  });

  const match = db.createMatch('palagsing', 'sakol');
  const live = beginMatch(match.state);
  const ended = applyAction(live, { type: 'END_MATCH' }).state;
  db.saveAction(match.id, { type: 'END_MATCH' }, ended, live);

  const response = await app.inject({ method: 'GET', url: '/api/matches/display' });
  assert.equal(response.json().state.endReason, 'manual');
  assert.equal(response.json().state.winnerId, undefined);
});
