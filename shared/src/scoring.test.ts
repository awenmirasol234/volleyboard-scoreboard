import { describe, expect, it } from 'vitest';
import { applyAction, beginMatch, createInitialState } from './scoring.js';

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

  it('uses 15 points for set five', () => {
    let state = live();
    state = { ...state, currentSet: 5, setScores: [{ set: 5, teamA: 14, teamB: 14 }] };
    state = applyAction(state, { type: 'POINT', teamId: 'a' }).state;
    expect(state.status).toBe('live');
    state = applyAction(state, { type: 'POINT', teamId: 'a' }).state;
    expect(state.status).toBe('set-break');
  });

  it('changes service to the rally winner', () => {
    const state = applyAction(live(), { type: 'POINT', teamId: 'b' }).state;
    expect(state.servingTeamId).toBe('b');
  });
});
