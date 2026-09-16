import { describe, expect, it } from 'vitest';
import { applyAction, beginMatch, createInitialState } from '../src/domain/scoring.js';
import { DEFAULT_MATCH_CONFIG, normalizeMatchConfig } from '../src/contracts/types.js';

const live = () => beginMatch(createInitialState('test', 'a', 'b'));

describe('volleyball scoring', () => {
  it('requires a two-point lead to finish a set', () => {
    let state = live();
    for (let i = 0; i < 24; i++) state = applyAction(state, { type: 'POINT', teamId: 'a' }).state;
    for (let i = 0; i < 24; i++) state = applyAction(state, { type: 'POINT', teamId: 'b' }).state;
    state = applyAction(state, { type: 'POINT', teamId: 'a' }).state;
    expect(state.status).toBe('live');
    state = applyAction(state, { type: 'POINT', teamId: 'a' }).state;
    expect(state.status).toBe('set-break');
    expect(state.setsWon.a).toBe(1);
  });

  it('WIN_MATCH awards current set and goes to set-break when not match-winning', () => {
    let state = live(); // bestOf: 3, setsToWin: 2
    state = applyAction(state, { type: 'POINT', teamId: 'a' }).state;
    state = applyAction(state, { type: 'POINT', teamId: 'a' }).state;
    state = applyAction(state, { type: 'WIN_MATCH', teamId: 'a' }).state;
    expect(state.status).toBe('set-break');
    expect(state.setsWon.a).toBe(1);
    expect(state.setsWon.b).toBe(0);
    expect(state.setScores[0].winnerId).toBe('a');
    expect(state.activeTimeoutTeamId).toBeUndefined();
  });

  it('WIN_MATCH completes the match when it is the match-winning set', () => {
    let state = live(); // bestOf: 3, setsToWin: 2
    // Win set 1 normally
    for (let i = 0; i < 24; i++) state = applyAction(state, { type: 'POINT', teamId: 'a' }).state;
    for (let i = 0; i < 24; i++) state = applyAction(state, { type: 'POINT', teamId: 'b' }).state;
    state = applyAction(state, { type: 'POINT', teamId: 'a' }).state;
    state = applyAction(state, { type: 'POINT', teamId: 'a' }).state;
    expect(state.status).toBe('set-break');
    expect(state.setsWon.a).toBe(1);
    // Advance to set 2
    state = applyAction(state, { type: 'NEXT_SET' }).state;
    expect(state.status).toBe('live');
    expect(state.currentSet).toBe(2);
    // Win set 2 via WIN_MATCH (match-winning: 2nd set win = 2 sets total = setsToWin)
    state = applyAction(state, { type: 'WIN_MATCH', teamId: 'a' }).state;
    expect(state.status).toBe('completed');
    expect(state.winnerId).toBe('a');
    expect(state.setsWon.a).toBe(2);
    expect(state.setScores[1].winnerId).toBe('a');
  });

  it('WIN_MATCH clears active timeout', () => {
    let state = live();
    state = applyAction(state, { type: 'START_TIMEOUT', teamId: 'a' }).state;
    expect(state.activeTimeoutTeamId).toBe('a');
    state = applyAction(state, { type: 'WIN_MATCH', teamId: 'a' }).state;
    expect(state.activeTimeoutTeamId).toBeUndefined();
  });

  it('END_MATCH does not declare a winner before a team wins enough sets', () => {
    let state = live();
    state = applyAction(state, { type: 'POINT', teamId: 'a' }).state;
    state = applyAction(state, { type: 'END_MATCH' }).state;
    expect(state.status).toBe('completed');
    expect(state.winnerId).toBeUndefined();
    expect(state.setsWon.a).toBe(0);
    expect(state.setsWon.b).toBe(0);
  });

  it('END_MATCH does not declare a winner when the match is ended during setup', () => {
    const state = applyAction(createInitialState('test', 'a', 'b'), { type: 'END_MATCH' }).state;
    expect(state.status).toBe('completed');
    expect(state.winnerId).toBeUndefined();
  });

  it('WIN_MATCH rejects non-live status', () => {
    let state = live();
    expect(() => applyAction(state, { type: 'WIN_MATCH', teamId: 'a' })).not.toThrow();
    // Complete the match
    for (let i = 0; i < 25; i++) state = applyAction(state, { type: 'POINT', teamId: 'a' }).state;
    // state is now completed (bestOf=1? no, bestOf=3 but we won a set)
    // Actually 25-0 wins the set but not the match in bestOf=3
    // Let's test from setup state
    const setup = createInitialState('test', 'a', 'b');
    expect(() => applyAction(setup, { type: 'WIN_MATCH', teamId: 'a' })).toThrow('Match is not in a winnable state');
  });

  it('NEXT_SET works after WIN_MATCH set-break', () => {
    let state = live();
    state = applyAction(state, { type: 'WIN_MATCH', teamId: 'a' }).state;
    expect(state.status).toBe('set-break');
    state = applyAction(state, { type: 'NEXT_SET' }).state;
    expect(state.status).toBe('live');
    expect(state.currentSet).toBe(2);
    expect(state.setScores).toHaveLength(2);
  });

  it('uses 15 points for set five', () => {
    let state = live();
    state = { ...state, currentSet: 5, setScores: [{ set: 5, teamA: 14, teamB: 14 }], config: { ...state.config, bestOf: 5, finalSetPoints: 15 } };
    state = applyAction(state, { type: 'POINT', teamId: 'a' }).state;
    expect(state.status).toBe('live');
    state = applyAction(state, { type: 'POINT', teamId: 'a' }).state;
    expect(state.status).toBe('set-break');
  });

  it('uses 25 points for the default deciding set', () => {
    let state = live();
    state = { ...state, currentSet: 3, setScores: [{ set: 3, teamA: 14, teamB: 0 }] };
    state = applyAction(state, { type: 'POINT', teamId: 'a' }).state;
    expect(state.status).toBe('live');
    for (let i = 0; i < 10; i++) state = applyAction(state, { type: 'POINT', teamId: 'a' }).state;
    expect(state.status).toBe('set-break');
  });

  it('defaults to best-of-3 with 25-25 targets and win-by-2', () => {
    expect(DEFAULT_MATCH_CONFIG).toEqual({ bestOf: 3, pointsToWin: 25, finalSetPoints: 25, winBy: 2, timeoutsPerSet: 2 });
    expect(normalizeMatchConfig(null)).toEqual(DEFAULT_MATCH_CONFIG);
    expect(normalizeMatchConfig({})).toEqual(DEFAULT_MATCH_CONFIG);
    const state = createInitialState('test', 'a', 'b');
    expect(state.config.bestOf).toBe(3);
    expect(state.config.pointsToWin).toBe(25);
    expect(state.config.finalSetPoints).toBe(25);
    expect(state.config.winBy).toBe(2);
  });

  it('requires win-by-2 at 24-24 in the deciding set with default 25 target', () => {
    let state = beginMatch(createInitialState('test', 'a', 'b', { bestOf: 3, pointsToWin: 25, finalSetPoints: 25, winBy: 2 }));
    state = { ...state, currentSet: 3, setScores: [{ set: 3, teamA: 24, teamB: 24 }], setsWon: { a: 1, b: 1 } };
    state = applyAction(state, { type: 'POINT', teamId: 'a' }).state;
    expect(state.status).toBe('live');
    state = applyAction(state, { type: 'POINT', teamId: 'a' }).state;
    expect(state.status).toBe('completed');
    expect(state.winnerId).toBe('a');
  });

  it('respects the selectable 15-point deciding set', () => {
    let state = beginMatch(createInitialState('test', 'a', 'b', { bestOf: 3, pointsToWin: 25, finalSetPoints: 15, winBy: 2 }));
    state = { ...state, currentSet: 3, setScores: [{ set: 3, teamA: 13, teamB: 13 }], setsWon: { a: 1, b: 1 } };
    state = applyAction(state, { type: 'POINT', teamId: 'a' }).state;
    expect(state.status).toBe('live');
    state = applyAction(state, { type: 'POINT', teamId: 'a' }).state;
    expect(state.status).toBe('completed');
    expect(state.winnerId).toBe('a');
  });

  it('does not complete a 15-point deciding set at 15-14', () => {
    let state = beginMatch(createInitialState('test', 'a', 'b', { bestOf: 3, pointsToWin: 25, finalSetPoints: 15, winBy: 2 }));
    state = { ...state, currentSet: 3, setScores: [{ set: 3, teamA: 14, teamB: 13 }], setsWon: { a: 1, b: 1 } };
    state = applyAction(state, { type: 'POINT', teamId: 'b' }).state;
    expect(state.status).toBe('live');
    state = applyAction(state, { type: 'POINT', teamId: 'a' }).state;
    expect(state.status).toBe('live');
    state = applyAction(state, { type: 'POINT', teamId: 'a' }).state;
    expect(state.status).toBe('completed');
  });

  it('completes a best-of-3 match on the second set win', () => {
    let state = live();
    for (let i = 0; i < 25; i++) state = applyAction(state, { type: 'POINT', teamId: 'a' }).state;
    expect(state.status).toBe('set-break');
    expect(state.setsWon.a).toBe(1);
    state = applyAction(state, { type: 'NEXT_SET' }).state;
    expect(state.currentSet).toBe(2);
    for (let i = 0; i < 25; i++) state = applyAction(state, { type: 'POINT', teamId: 'a' }).state;
    expect(state.status).toBe('completed');
    expect(state.winnerId).toBe('a');
    expect(state.setsWon.a).toBe(2);
  });
});
