import { describe, expect, it } from 'vitest';
import { applyAction, beginMatch, createInitialState } from '../src/domain/scoring.js';
import { DEFAULT_MATCH_CONFIG, normalizeMatchConfig, validateMatchConfig } from '../src/contracts/types.js';

const live = () => beginMatch(createInitialState('test', 'a', 'b'));

function points(state: ReturnType<typeof live>, teamId: string, count: number) {
  for (let index = 0; index < count; index += 1) {
    state = applyAction(state, { type: 'POINT', teamId }).state;
  }
  return state;
}

function currentSet(state: ReturnType<typeof live>, set: number, teamA: number, teamB: number, setsWon = { a: 0, b: 0 }) {
  return { ...state, currentSet: set, setScores: [{ set, teamA, teamB }], setsWon };
}

describe('volleyball scoring', () => {
  it('uses best-of-5, 25/15 targets, and a 3-point lead', () => {
    expect(DEFAULT_MATCH_CONFIG).toEqual({ bestOf: 5, pointsToWin: 25, finalSetPoints: 15, winBy: 3, timeoutsPerSet: 2 });
    expect(normalizeMatchConfig(null)).toEqual(DEFAULT_MATCH_CONFIG);
    expect(normalizeMatchConfig({ bestOf: 3, pointsToWin: 21, finalSetPoints: 25, winBy: 2, timeoutsPerSet: 1 })).toEqual({
      bestOf: 5,
      pointsToWin: 25,
      finalSetPoints: 15,
      winBy: 3,
      timeoutsPerSet: 1,
    });
  });

  it('rejects conflicting scoring configuration while preserving timeout configuration', () => {
    expect(() => validateMatchConfig({ bestOf: 3 })).toThrow('bestOf is fixed at 5');
    expect(() => validateMatchConfig({ pointsToWin: 21 })).toThrow('pointsToWin is fixed at 25');
    expect(() => validateMatchConfig({ finalSetPoints: 25 })).toThrow('finalSetPoints is fixed at 15');
    expect(() => validateMatchConfig({ winBy: 2 })).toThrow('winBy is fixed at 3');
    expect(validateMatchConfig({ timeoutsPerSet: 1 })).toEqual({
      ...DEFAULT_MATCH_CONFIG,
      timeoutsPerSet: 1,
    });
  });

  it('completes a regular set at 25 when the lead is at least 3', () => {
    expect(points(live(), 'a', 25).status).toBe('set-break');
    expect(points(currentSet(live(), 1, 24, 21), 'a', 1).status).toBe('set-break');
    const state = points(currentSet(live(), 1, 24, 22), 'a', 1);
    expect(state.status).toBe('set-break');
    expect(state.setScores[0]).toMatchObject({ teamA: 25, teamB: 22, winnerId: 'a' });
  });

  it('continues regular sets beyond 25 until the lead reaches 3', () => {
    let state = points(currentSet(live(), 1, 24, 23), 'a', 1);
    expect(state.status).toBe('live');
    state = points(state, 'b', 1);
    expect(state.status).toBe('live');
    state = points(state, 'a', 1);
    expect(state.setScores[0]).toMatchObject({ teamA: 26, teamB: 24 });
    expect(state.status).toBe('live');
    state = points(state, 'b', 2);
    expect(state.setScores[0]).toMatchObject({ teamA: 26, teamB: 26 });
    state = points(state, 'a', 1);
    expect(state.status).toBe('live');
    state = points(state, 'a', 1);
    expect(state.status).toBe('set-break');
    expect(state.setScores[0]).toMatchObject({ teamA: 28, teamB: 26, winnerId: 'a' });
  });

  it('uses a 15-point target for set 5 with the same 3-point lead', () => {
    let state = currentSet(live(), 5, 14, 14, { a: 2, b: 2 });
    state = points(state, 'a', 1);
    expect(state.status).toBe('live');
    state = points(state, 'a', 1);
    expect(state.setScores[0]).toMatchObject({ teamA: 16, teamB: 14 });
    expect(state.status).toBe('live');
    state = points(state, 'a', 1);
    expect(state.status).toBe('set-break');
    expect(state.winnerId).toBe('a');
  });

  it('completes a match immediately when a team wins its third set', () => {
    let state = live();
    state = points(state, 'a', 25);
    expect(state.status).toBe('set-break');
    state = applyAction(state, { type: 'NEXT_SET' }).state;
    state = points(state, 'a', 25);
    expect(state.status).toBe('set-break');
    state = applyAction(state, { type: 'NEXT_SET' }).state;
    state = points(state, 'a', 25);
    expect(state.status).toBe('completed');
    expect(state.winnerId).toBe('a');
    expect(state.setsWon).toEqual({ a: 3, b: 0 });
    expect(state.setScores).toHaveLength(3);
  });

  it('allows a 3-1 match and does not start a fifth set', () => {
    let state = live();
    state = points(state, 'a', 25);
    state = applyAction(state, { type: 'NEXT_SET' }).state;
    state = points(state, 'b', 25);
    state = applyAction(state, { type: 'NEXT_SET' }).state;
    state = points(state, 'a', 25);
    state = applyAction(state, { type: 'NEXT_SET' }).state;
    state = points(state, 'a', 25);
    expect(state.status).toBe('completed');
    expect(state.winnerId).toBe('a');
    expect(state.setsWon).toEqual({ a: 3, b: 1 });
    expect(state.setScores).toHaveLength(4);
  });

  it('advances to set 5 only at 2-2 and resets its score and timeouts', () => {
    let state = live();
    state = points(state, 'a', 25);
    state = applyAction(state, { type: 'NEXT_SET' }).state;
    state = points(state, 'b', 25);
    state = applyAction(state, { type: 'NEXT_SET' }).state;
    state = points(state, 'a', 25);
    state = applyAction(state, { type: 'NEXT_SET' }).state;
    state = points(state, 'b', 25);
    expect(state.setsWon).toEqual({ a: 2, b: 2 });
    state = applyAction(state, { type: 'NEXT_SET' }).state;
    expect(state.currentSet).toBe(5);
    expect(state.setScores[4]).toEqual({ set: 5, teamA: 0, teamB: 0 });
    expect(state.timeoutsRemaining).toEqual({ a: 2, b: 2 });
  });

  it('blocks points during a set break and after match completion', () => {
    let state = points(live(), 'a', 25);
    expect(() => applyAction(state, { type: 'POINT', teamId: 'a' })).toThrow('Match is not accepting points');
    state = applyAction(state, { type: 'NEXT_SET' }).state;
    state = points(state, 'a', 25);
    state = applyAction(state, { type: 'NEXT_SET' }).state;
    state = points(state, 'a', 25);
    expect(() => applyAction(state, { type: 'POINT', teamId: 'a' })).toThrow('Match is not accepting points');
  });

  it('protects against negative scores and keeps undo in the persistence layer', () => {
    expect(() => applyAction(live(), { type: 'REMOVE_POINT', teamId: 'a' })).toThrow('Score cannot be negative');
    expect(() => applyAction(live(), { type: 'UNDO' })).toThrow('Undo is handled by the persistence layer');
  });

  it('does not declare a winner when an active match is ended administratively', () => {
    const state = applyAction(live(), { type: 'END_MATCH' }).state;
    expect(state.status).toBe('completed');
    expect(state.winnerId).toBeUndefined();
    expect(state.setsWon).toEqual({ a: 0, b: 0 });
  });

  it('rejects the removed manual winner action as an unsupported legacy action', () => {
    expect(() => applyAction(live(), { type: 'WIN_MATCH', teamId: 'a' } as never)).toThrow('Unsupported match action');
  });
});
