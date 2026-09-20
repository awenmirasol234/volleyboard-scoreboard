import test from 'node:test';
import assert from 'node:assert/strict';
import { createScoreboardDb } from '../src/composition/composition.js';
import { beginMatch, TEAM_SEED } from '@volley/shared';

test('seeds teams and persists a match', () => {
  const db = createScoreboardDb(':memory:');
  assert.equal(db.listTeams().length, TEAM_SEED.length);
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
  const completed = { ...match.state, status: 'completed' as const, winnerId: 'palagsing', endReason: 'winner' as const, version: 1 };
  db.saveAction(match.id, { type: 'END_MATCH' }, completed, match.state);

  assert.equal(db.getActiveMatch(), undefined);
  assert.equal(db.getDisplayMatch()?.id, match.id);

  const cleared = db.abortMatch(match.id);

  assert.equal(cleared.state.status, 'completed');
  assert.equal(cleared.state.winnerId, undefined);
  assert.equal(cleared.state.endReason, 'aborted');
  assert.equal(cleared.state.version, 2);
  assert.equal(db.getActiveMatch(), undefined);
  assert.equal(db.getDisplayMatch(), undefined);

  const next = db.createMatch('palagsing', 'sakol');
  assert.notEqual(next.id, match.id);
  assert.equal(db.getActiveMatch()?.id, next.id);
  db.close();
});

test('keeps an administrative match ending visible until it is aborted', () => {
  const db = createScoreboardDb(':memory:');
  const match = db.createMatch('palagsing', 'sakol');
  const ended = { ...match.state, status: 'completed' as const, endReason: 'manual' as const, version: 1, lastAction: 'Match ended' };
  db.saveAction(match.id, { type: 'END_MATCH' }, ended, match.state);

  assert.equal(db.getDisplayMatch()?.id, match.id);

  const aborted = db.abortMatch(match.id);
  assert.equal(aborted.state.endReason, 'aborted');
  assert.equal(aborted.state.lastAction, 'Match aborted');
  assert.equal(db.getDisplayMatch(), undefined);
  db.close();
});

test('persists custom sound metadata and restores the default on reset', () => {
  const db = createScoreboardDb(':memory:');
  const uploaded = db.uploadSound('point', 'crowd.mp3', 'audio/mpeg', Buffer.from('audio'));
  const point = uploaded.find((sound) => sound.id === 'point')!;
  assert.equal(point.originalName, 'crowd.mp3');
  assert.match(point.url, /\/sounds\/custom\//);

  const disabled = db.setSoundEnabled('point', false).find((sound) => sound.id === 'point')!;
  assert.equal(disabled.enabled, false);

  const reset = db.resetSound('point').find((sound) => sound.id === 'point')!;
  assert.equal(reset.enabled, true);
  assert.equal(reset.url, '/sounds/point.mp3');
  assert.equal(reset.originalName, undefined);
  db.close();
});

test('rejects unsupported sound uploads', () => {
  const db = createScoreboardDb(':memory:');
  assert.throws(() => db.uploadSound('point', 'alert.txt', 'text/plain', Buffer.from('not audio')), /Only MP3, WAV, and OGG/);
  assert.throws(() => db.uploadSound('unknown', 'alert.mp3', 'audio/mpeg', Buffer.from('audio')), /Unknown sound event/);
  assert.throws(() => db.uploadSound('point', 'alert.mp3', 'audio/mpeg', Buffer.alloc(5 * 1024 * 1024 + 1)), /between 1 byte and 5 MB/);
  db.close();
});
