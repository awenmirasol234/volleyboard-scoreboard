import test from 'node:test';
import assert from 'node:assert/strict';
import { createScoreboardDb } from './db/composition.js';
import { beginMatch } from '@volley/shared';

test('seeds teams and persists a match', () => {
  const db = createScoreboardDb(':memory:');
  assert.equal(db.listTeams().length, 4);
  const match = db.createMatch('palagsing', 'sakol');
  assert.equal(db.getMatch(match.id)?.state.status, 'setup');
  db.close();
});

test('restores the previous state with undo', () => {
  const db = createScoreboardDb(':memory:');
  const match = db.createMatch('palagsing', 'sakol');
  const previous = beginMatch(match.state);
  db.saveAction(match.id, { type: 'POINT', teamId: 'palagsing' }, { ...previous, version: 2 }, previous);
  assert.equal(db.undo(match.id).state.setScores[0].teamA, 0);
  db.close();
});

test('aborting a completed match clears its winner for the waiting display', () => {
  const db = createScoreboardDb(':memory:');
  const match = db.createMatch('palagsing', 'sakol');
  const completed = { ...match.state, status: 'completed' as const, winnerId: 'palagsing', version: 1 };
  db.saveAction(match.id, { type: 'END_MATCH' }, completed, match.state);

  const cleared = db.abortMatch(match.id);

  assert.equal(cleared.state.status, 'completed');
  assert.equal(cleared.state.winnerId, undefined);
  db.close();
});
