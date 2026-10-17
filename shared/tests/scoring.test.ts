import { describe, expect, it } from 'vitest';
import { applyAction, beginMatch, createInitialState } from '../src/domain/logic/scoring.js';
import type { MatchState } from '../src/domain/entities/types.js';
import { DEFAULT_MATCH_CONFIG, normalizeMatchConfig, validateMatchConfig } from '../src/domain/entities/types.js';

const live = () => beginMatch(createInitialState('test', 'a', 'b'));
const live5 = () => beginMatch(createInitialState('test-5', 'a', 'b', { bestOf: 5 }));

function points(state: MatchState, teamId: string, count: number): MatchState {
  for (let index = 0; index < count; index += 1) {
    state = applyAction(state, { type: 'POINT', teamId }).state;
  }
  return state;
}

function currentSet(state: MatchState, set: number, teamA: number, teamB: number, setsWon: Record<string, number> = { a: 0, b: 0 }): MatchState {
  return { ...state, currentSet: set, setScores: [{ set, teamA, teamB }], setsWon };
}

describe('volleyball scoring', () => {
  it('uses best-of-3 defaults and derives best-of-5 rules', () => {
    expect(DEFAULT_MATCH_CONFIG).toEqual({ bestOf: 3, pointsToWin: 25, finalSetPoints: 25, winBy: 2, timeoutsPerSet: 2 });
    expect(normalizeMatchConfig(null)).toEqual(DEFAULT_MATCH_CONFIG);
    expect(normalizeMatchConfig({ bestOf: 3, timeoutsPerSet: 1 })).toEqual({
      bestOf: 3,
      pointsToWin: 25,
      finalSetPoints: 25,
      winBy: 2,
      timeoutsPerSet: 1,
    });
    expect(normalizeMatchConfig({ bestOf: 5, timeoutsPerSet: 1 })).toEqual({
      bestOf: 5,
      pointsToWin: 25,
      finalSetPoints: 15,
      winBy: 2,
      timeoutsPerSet: 1,
    });
  });

  it('rejects conflicting scoring configuration while preserving timeout configuration', () => {
    expect(() => validateMatchConfig({ bestOf: 4 } as never)).toThrow('bestOf must be 3 or 5');
    expect(() => validateMatchConfig({ pointsToWin: 21 })).toThrow('pointsToWin must be 25 for best-of-3');
    expect(() => validateMatchConfig({ finalSetPoints: 15 })).toThrow('finalSetPoints must be 25 for best-of-3');
    expect(() => validateMatchConfig({ winBy: 3 })).toThrow('winBy must be 2 for best-of-3');
    expect(() => validateMatchConfig({ bestOf: 3, winBy: 3 })).toThrow('winBy must be 2 for best-of-3');
    expect(() => validateMatchConfig({ bestOf: 3, finalSetPoints: 15 })).toThrow('finalSetPoints must be 25 for best-of-3');
    expect(validateMatchConfig({ bestOf: 3 })).toEqual({
      bestOf: 3,
      pointsToWin: 25,
      finalSetPoints: 25,
      winBy: 2,
      timeoutsPerSet: 2,
    });
    expect(validateMatchConfig({ timeoutsPerSet: 1 })).toEqual({
      ...DEFAULT_MATCH_CONFIG,
      timeoutsPerSet: 1,
    });
  });

  it('derives best-of-3 rules as 25-25-25 targets with win-by-2', () => {
    expect(normalizeMatchConfig({ bestOf: 3 })).toEqual({
      bestOf: 3,
      pointsToWin: 25,
      finalSetPoints: 25,
      winBy: 2,
      timeoutsPerSet: 2,
    });
    expect(validateMatchConfig({ bestOf: 3 })).toMatchObject({
      bestOf: 3,
      pointsToWin: 25,
      finalSetPoints: 25,
      winBy: 2,
    });
  });

  it('derives best-of-5 rules as 25-25-25-25-15 targets with win-by-2', () => {
    expect(normalizeMatchConfig({ bestOf: 5 })).toEqual({
      bestOf: 5,
      pointsToWin: 25,
      finalSetPoints: 15,
      winBy: 2,
      timeoutsPerSet: 2,
    });
    expect(validateMatchConfig({ bestOf: 5 })).toMatchObject({
      bestOf: 5,
      pointsToWin: 25,
      finalSetPoints: 15,
      winBy: 2,
    });
    expect(() => validateMatchConfig({ bestOf: 5, winBy: 3 })).toThrow('winBy must be 2 for best-of-5');
  });

  it('ignores legacy scoringSystem without failing', () => {
    expect(normalizeMatchConfig({ bestOf: 3, scoringSystem: 'slide2' } as never)).toEqual({
      bestOf: 3,
      pointsToWin: 25,
      finalSetPoints: 25,
      winBy: 2,
      timeoutsPerSet: 2,
    });
    expect(normalizeMatchConfig({ bestOf: 5, scoringSystem: 'standard' } as never)).toEqual({
      bestOf: 5,
      pointsToWin: 25,
      finalSetPoints: 15,
      winBy: 2,
      timeoutsPerSet: 2,
    });
    expect(validateMatchConfig({ bestOf: 3, scoringSystem: 'slide2' } as never)).toMatchObject({
      bestOf: 3,
      pointsToWin: 25,
      finalSetPoints: 25,
      winBy: 2,
    });
    expect(validateMatchConfig({ bestOf: 5, scoringSystem: 'slide2' } as never)).toMatchObject({
      bestOf: 5,
      pointsToWin: 25,
      finalSetPoints: 15,
      winBy: 2,
    });
  });

  it('completes best-of-3 sets at 25 with a 2-point lead', () => {
    const live3 = () => beginMatch(createInitialState('final-3', 'a', 'b', { bestOf: 3 }));
    let state = live3();
    expect(state.config).toMatchObject({ bestOf: 3, pointsToWin: 25, finalSetPoints: 25, winBy: 2 });
    expect(points(currentSet(live3(), 1, 24, 20), 'a', 1).status).toBe('set-break');
    expect(points(currentSet(live3(), 1, 24, 20), 'a', 1).setScores[0]).toMatchObject({ teamA: 25, teamB: 20, winnerId: 'a' });
    expect(points(currentSet(live3(), 1, 24, 24), 'a', 1).status).toBe('live');
    expect(points(currentSet(live3(), 1, 24, 25), 'a', 1).status).toBe('live');
    state = points(currentSet(state, 1, 24, 23), 'a', 1);
    expect(state.status).toBe('set-break');
    expect(state.setScores[0]).toMatchObject({ teamA: 25, teamB: 23, winnerId: 'a' });
    let deuce = live3();
    deuce = points(currentSet(deuce, 1, 24, 24), 'a', 1);
    expect(deuce.status).toBe('live');
    deuce = points(deuce, 'a', 1);
    expect(deuce.status).toBe('set-break');
    expect(deuce.setScores[0]).toMatchObject({ teamA: 26, teamB: 24, winnerId: 'a' });
    let extended = live3();
    extended = points(currentSet(extended, 1, 25, 25), 'a', 1);
    expect(extended.status).toBe('live');
    extended = points(extended, 'a', 1);
    expect(extended.status).toBe('set-break');
    expect(extended.setScores[0]).toMatchObject({ teamA: 27, teamB: 25, winnerId: 'a' });
  });

  it('completes best-of-5 regular sets at 25 and set 5 at 15 with win-by-2', () => {
    const live5 = () => beginMatch(createInitialState('final-5', 'a', 'b', { bestOf: 5 }));
    let state = live5();
    expect(state.config).toMatchObject({ bestOf: 5, pointsToWin: 25, finalSetPoints: 15, winBy: 2 });
    expect(points(currentSet(live5(), 1, 24, 20), 'a', 1).status).toBe('set-break');
    state = points(currentSet(state, 1, 24, 20), 'a', 1);
    expect(state.status).toBe('set-break');
    expect(state.setScores[0]).toMatchObject({ teamA: 25, teamB: 20, winnerId: 'a' });
    let narrow = live5();
    narrow = points(currentSet(narrow, 2, 24, 24), 'a', 1);
    expect(narrow.status).toBe('live');
    narrow = points(narrow, 'a', 1);
    expect(narrow.status).toBe('set-break');
    expect(narrow.setScores[0]).toMatchObject({ teamA: 26, teamB: 24, winnerId: 'a' });
    let final = live5();
    final = points(currentSet(final, 5, 14, 13, { a: 2, b: 2 }), 'a', 1);
    expect(final.status).toBe('completed');
    expect(final.setScores[0]).toMatchObject({ teamA: 15, teamB: 13, winnerId: 'a' });
    let finalNarrow = live5();
    finalNarrow = points(currentSet(finalNarrow, 5, 14, 14, { a: 2, b: 2 }), 'a', 1);
    expect(finalNarrow.status).toBe('live');
    finalNarrow = points(finalNarrow, 'a', 1);
    expect(finalNarrow.status).toBe('completed');
    expect(finalNarrow.setScores[0]).toMatchObject({ teamA: 16, teamB: 14, winnerId: 'a' });
  });
  it('completes a regular set at 25 when the lead is at least 2', () => {
    expect(points(live(), 'a', 25).status).toBe('set-break');
    expect(points(currentSet(live(), 1, 24, 21), 'a', 1).status).toBe('set-break');
    const state = points(currentSet(live(), 1, 24, 22), 'a', 1);
    expect(state.status).toBe('set-break');
    expect(state.setScores[0]).toMatchObject({ teamA: 25, teamB: 22, winnerId: 'a' });
  });

  it('continues regular sets beyond 25 until the lead reaches 2', () => {
    let state = points(currentSet(live(), 1, 24, 24), 'a', 1);
    expect(state.status).toBe('live');
    state = points(state, 'b', 1);
    expect(state.status).toBe('live');
    expect(state.setScores[0]).toMatchObject({ teamA: 25, teamB: 25 });
    state = points(state, 'a', 1);
    expect(state.setScores[0]).toMatchObject({ teamA: 26, teamB: 25 });
    expect(state.status).toBe('live');
    state = points(state, 'a', 1);
    expect(state.status).toBe('set-break');
    expect(state.setScores[0]).toMatchObject({ teamA: 27, teamB: 25, winnerId: 'a' });
  });

  it('uses a 15-point target for set 5 with the same 2-point lead', () => {
    let state = currentSet(live5(), 5, 14, 13, { a: 2, b: 2 });
    state = points(state, 'a', 1);
    expect(state.status).toBe('completed');
    expect(state.setScores[0]).toMatchObject({ teamA: 15, teamB: 13, winnerId: 'a' });
    let narrow = currentSet(live5(), 5, 14, 14, { a: 2, b: 2 });
    narrow = points(narrow, 'a', 1);
    expect(narrow.status).toBe('live');
    narrow = points(narrow, 'a', 1);
    expect(narrow.setScores[0]).toMatchObject({ teamA: 16, teamB: 14, winnerId: 'a' });
    expect(narrow.status).toBe('completed');
    expect(narrow.winnerId).toBe('a');
  });

  it('completes a match immediately when a team wins its third set', () => {
    let state = live5();
    state = points(state, 'a', 25);
    expect(state.status).toBe('set-break');
    state = applyAction(state, { type: 'NEXT_SET' }).state;
    state = points(state, 'a', 25);
    expect(state.status).toBe('set-break');
    state = applyAction(state, { type: 'NEXT_SET' }).state;
    state = points(state, 'a', 25);
    expect(state.status).toBe('completed');
    expect(state.winnerId).toBe('a');
    expect(state.endReason).toBe('winner');
    expect(state.setsWon).toEqual({ a: 3, b: 0 });
    expect(state.setScores).toHaveLength(3);
  });

  it('allows a 3-1 match and does not start a fifth set', () => {
    let state = live5();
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
    let state = live5();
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
    let state = points(live5(), 'a', 25);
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
    expect(state.endReason).toBe('manual');
    expect(state.setsWon).toEqual({ a: 0, b: 0 });
  });

  it('rejects the removed manual winner action as an unsupported legacy action', () => {
    expect(() => applyAction(live(), { type: 'WIN_MATCH', teamId: 'a' } as never)).toThrow('Unsupported match action');
  });

  it('completes best-of-3 sets at 25 with a 2-point lead', () => {
    const live3 = () => beginMatch(createInitialState('test3', 'a', 'b', { bestOf: 3 }));
    let state = live3();
    expect(state.config).toMatchObject({ bestOf: 3, pointsToWin: 25, finalSetPoints: 25, winBy: 2 });
    state = points(currentSet(state, 1, 24, 23), 'a', 1);
    expect(state.status).toBe('set-break');
    expect(state.setScores[0]).toMatchObject({ teamA: 25, teamB: 23, winnerId: 'a' });
  });

  it('keeps best-of-3 deciding set 3 at a 25-point target', () => {
    const live3 = () => beginMatch(createInitialState('test3', 'a', 'b', { bestOf: 3 }));
    let state = live3();
    state = points(state, 'a', 25);
    state = applyAction(state, { type: 'NEXT_SET' }).state;
    state = points(state, 'b', 25);
    state = applyAction(state, { type: 'NEXT_SET' }).state;
    expect(state.currentSet).toBe(3);
    state = points(currentSet(state, 3, 14, 14, { a: 1, b: 1 }), 'a', 1);
    expect(state.status).toBe('live');
    state = points(currentSet(state, 3, 23, 23, { a: 1, b: 1 }), 'a', 1);
    expect(state.status).toBe('live');
    state = points(state, 'a', 1);
    expect(state.status).toBe('completed');
    expect(state.winnerId).toBe('a');
    expect(state.setScores[0]).toMatchObject({ teamA: 25, teamB: 23 });
  });

  it('completes a best-of-3 match at two sets and blocks a fourth set', () => {
    const live3 = () => beginMatch(createInitialState('test3', 'a', 'b', { bestOf: 3 }));
    let state = live3();
    state = points(state, 'a', 25);
    expect(state.status).toBe('set-break');
    state = applyAction(state, { type: 'NEXT_SET' }).state;
    state = points(state, 'a', 25);
    expect(state.status).toBe('completed');
    expect(state.winnerId).toBe('a');
    expect(state.setsWon).toEqual({ a: 2, b: 0 });
    expect(state.setScores).toHaveLength(2);
  });

  it('blocks a fourth set in best-of-3 and preserves format through reset', () => {
    const live3 = () => beginMatch(createInitialState('test3', 'a', 'b', { bestOf: 3 }));
    let state = live3();
    state = points(state, 'a', 25);
    state = applyAction(state, { type: 'NEXT_SET' }).state;
    state = points(state, 'b', 25);
    state = applyAction(state, { type: 'NEXT_SET' }).state;
    state = points(state, 'a', 25);
    expect(state.status).toBe('completed');
    expect(state.setsWon).toEqual({ a: 2, b: 1 });
    const reset = applyAction(state, { type: 'RESET_MATCH' }).state;
    expect(reset.config.bestOf).toBe(3);
    expect(reset.config.winBy).toBe(2);
  });

  it('declares a best-of-3 winner on administrative end only at two sets', () => {
    const live3 = () => beginMatch(createInitialState('test3', 'a', 'b', { bestOf: 3 }));
    let state = live3();
    state = points(state, 'a', 25);
    state = applyAction(state, { type: 'NEXT_SET' }).state;
    state = points(state, 'a', 24);
    const ended = applyAction(state, { type: 'END_MATCH' }).state;
    expect(ended.status).toBe('completed');
    expect(ended.winnerId).toBeUndefined();
    let done = live3();
    done = points(done, 'a', 25);
    done = applyAction(done, { type: 'NEXT_SET' }).state;
    done = points(done, 'a', 25);
    expect(done.winnerId).toBe('a');
  });
});
