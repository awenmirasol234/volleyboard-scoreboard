import { describe, expect, it } from 'vitest';
import { applyAction, beginMatch, createInitialState } from '../src/domain/scoring.js';
import type { MatchState } from '../src/contracts/types.js';
import { DEFAULT_MATCH_CONFIG, normalizeMatchConfig, validateMatchConfig } from '../src/contracts/types.js';

const live = () => beginMatch(createInitialState('test', 'a', 'b'));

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
  it('uses best-of-5 defaults and derives best-of-3 rules', () => {
    expect(DEFAULT_MATCH_CONFIG).toEqual({ bestOf: 5, scoringSystem: 'standard', pointsToWin: 25, finalSetPoints: 15, winBy: 3, timeoutsPerSet: 2 });
    expect(normalizeMatchConfig(null)).toEqual(DEFAULT_MATCH_CONFIG);
    expect(normalizeMatchConfig({ bestOf: 3, timeoutsPerSet: 1 })).toEqual({
      bestOf: 3,
      scoringSystem: 'standard',
      pointsToWin: 25,
      finalSetPoints: 25,
      winBy: 2,
      timeoutsPerSet: 1,
    });
    expect(normalizeMatchConfig({ bestOf: 5, timeoutsPerSet: 1 })).toEqual({
      bestOf: 5,
      scoringSystem: 'standard',
      pointsToWin: 25,
      finalSetPoints: 15,
      winBy: 3,
      timeoutsPerSet: 1,
    });
  });

  it('rejects conflicting scoring configuration while preserving timeout configuration', () => {
    expect(() => validateMatchConfig({ bestOf: 4 } as never)).toThrow('bestOf must be 3 or 5');
    expect(() => validateMatchConfig({ pointsToWin: 21 })).toThrow('pointsToWin must be 25 for best-of-5');
    expect(() => validateMatchConfig({ finalSetPoints: 25 })).toThrow('finalSetPoints must be 15 for best-of-5');
    expect(() => validateMatchConfig({ winBy: 2 })).toThrow('winBy must be 3 for best-of-5');
    expect(() => validateMatchConfig({ bestOf: 3, winBy: 3 })).toThrow('winBy must be 2 for best-of-3');
    expect(() => validateMatchConfig({ bestOf: 3, finalSetPoints: 15 })).toThrow('finalSetPoints must be 25 for best-of-3');
    expect(validateMatchConfig({ bestOf: 3 })).toEqual({
      bestOf: 3,
      scoringSystem: 'standard',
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

  it('derives Slide 2 rules for best-of-3 with 25-25-25 targets and win-by-2', () => {
    expect(normalizeMatchConfig({ bestOf: 3, scoringSystem: 'slide2' })).toEqual({
      bestOf: 3,
      scoringSystem: 'slide2',
      pointsToWin: 25,
      finalSetPoints: 25,
      winBy: 2,
      timeoutsPerSet: 2,
    });
    expect(validateMatchConfig({ bestOf: 3, scoringSystem: 'slide2' })).toMatchObject({
      bestOf: 3,
      scoringSystem: 'slide2',
      pointsToWin: 25,
      finalSetPoints: 25,
      winBy: 2,
    });
    expect(normalizeMatchConfig({ pointsToWin: 25 } as never)).toMatchObject({ scoringSystem: 'standard' });
  });

  it('derives Slide 2 rules for best-of-5 with 25-25-25-25-15 targets and win-by-2', () => {
    expect(normalizeMatchConfig({ bestOf: 5, scoringSystem: 'slide2' })).toEqual({
      bestOf: 5,
      scoringSystem: 'slide2',
      pointsToWin: 25,
      finalSetPoints: 15,
      winBy: 2,
      timeoutsPerSet: 2,
    });
    expect(validateMatchConfig({ bestOf: 5, scoringSystem: 'slide2' })).toMatchObject({
      bestOf: 5,
      scoringSystem: 'slide2',
      pointsToWin: 25,
      finalSetPoints: 15,
      winBy: 2,
    });
    expect(() => validateMatchConfig({ bestOf: 5, scoringSystem: 'slide2', winBy: 3 })).toThrow('winBy must be 2 for best-of-5');
    expect(() => validateMatchConfig({ scoringSystem: 'fast' } as never)).toThrow('scoringSystem must be standard or slide2');
  });

  it('completes Slide 2 best-of-3 sets at 25 with a 2-point lead', () => {
    const live3 = () => beginMatch(createInitialState('slide2-3', 'a', 'b', { bestOf: 3, scoringSystem: 'slide2' }));
    let state = live3();
    expect(state.config).toMatchObject({ bestOf: 3, scoringSystem: 'slide2', pointsToWin: 25, finalSetPoints: 25, winBy: 2 });
    state = points(currentSet(state, 1, 24, 23), 'a', 1);
    expect(state.status).toBe('set-break');
    expect(state.setScores[0]).toMatchObject({ teamA: 25, teamB: 23, winnerId: 'a' });
    let deuce = live3();
    deuce = points(currentSet(deuce, 1, 24, 24), 'a', 1);
    expect(deuce.status).toBe('live');
    deuce = points(deuce, 'a', 1);
    expect(deuce.status).toBe('set-break');
    expect(deuce.setScores[0]).toMatchObject({ teamA: 26, teamB: 24, winnerId: 'a' });
  });

  it('completes Slide 2 best-of-5 regular sets at 25 and set 5 at 15 with win-by-2', () => {
    const live5 = () => beginMatch(createInitialState('slide2-5', 'a', 'b', { bestOf: 5, scoringSystem: 'slide2' }));
    let state = live5();
    expect(state.config).toMatchObject({ bestOf: 5, scoringSystem: 'slide2', pointsToWin: 25, finalSetPoints: 15, winBy: 2 });
    state = points(currentSet(state, 1, 24, 23), 'a', 1);
    expect(state.status).toBe('set-break');
    expect(state.setScores[0]).toMatchObject({ teamA: 25, teamB: 23, winnerId: 'a' });
    let deuce = live5();
    deuce = points(currentSet(deuce, 2, 24, 24), 'a', 1);
    expect(deuce.status).toBe('live');
    deuce = points(deuce, 'a', 1);
    expect(deuce.status).toBe('set-break');
    expect(deuce.setScores[0]).toMatchObject({ teamA: 26, teamB: 24, winnerId: 'a' });
    let final = live5();
    final = points(currentSet(final, 5, 14, 13, { a: 2, b: 2 }), 'a', 1);
    expect(final.status).toBe('completed');
    expect(final.setScores[0]).toMatchObject({ teamA: 15, teamB: 13, winnerId: 'a' });
    let finalDeuce = live5();
    finalDeuce = points(currentSet(finalDeuce, 5, 14, 14, { a: 2, b: 2 }), 'a', 1);
    expect(finalDeuce.status).toBe('live');
    finalDeuce = points(finalDeuce, 'a', 1);
    expect(finalDeuce.status).toBe('completed');
    expect(finalDeuce.setScores[0]).toMatchObject({ teamA: 16, teamB: 14, winnerId: 'a' });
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
    expect(state.status).toBe('live');
    expect(state.setScores[0]).toMatchObject({ teamA: 28, teamB: 26 });
    state = points(state, 'a', 1);
    expect(state.status).toBe('set-break');
    expect(state.setScores[0]).toMatchObject({ teamA: 29, teamB: 26, winnerId: 'a' });
  });

  it('uses a 15-point target for set 5 with the same 3-point lead', () => {
    let state = currentSet(live(), 5, 14, 14, { a: 2, b: 2 });
    state = points(state, 'a', 1);
    expect(state.status).toBe('live');
    state = points(state, 'a', 1);
    expect(state.setScores[0]).toMatchObject({ teamA: 16, teamB: 14 });
    expect(state.status).toBe('live');
    state = points(state, 'a', 1);
    expect(state.status).toBe('completed');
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
