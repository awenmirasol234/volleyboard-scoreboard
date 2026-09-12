import type { ActionResult, MatchAction, MatchState, SetScore } from '../contracts/types.js';

const MAX_SETS = 5;
const TIMEOUTS_PER_SET = 2;

const currentScore = (state: MatchState): SetScore => {
  const score = state.setScores.find((item) => item.set === state.currentSet);
  if (!score) throw new Error('Current set is unavailable');
  return score;
};

const teamExists = (state: MatchState, teamId: string) => teamId === state.teamAId || teamId === state.teamBId;

export function createInitialState(matchId: string, teamAId: string, teamBId: string): MatchState {
  return {
    matchId,
    teamAId,
    teamBId,
    status: 'setup',
    currentSet: 1,
    setScores: [{ set: 1, teamA: 0, teamB: 0 }],
    setsWon: { [teamAId]: 0, [teamBId]: 0 },
    leftTeamId: teamAId,
    rightTeamId: teamBId,
    timeoutsRemaining: { [teamAId]: TIMEOUTS_PER_SET, [teamBId]: TIMEOUTS_PER_SET },
    version: 0,
  };
}

export function startMatch(state: MatchState): ActionResult {
  if (state.status !== 'setup') throw new Error('Match has already started');
  return { state: { ...state, status: 'live', version: state.version + 1, lastAction: 'Match started' }, label: 'Match started' };
}

function withScore(state: MatchState, teamId: string, delta: 1 | -1): MatchState {
  const score = currentScore(state);
  const teamA = teamId === state.teamAId ? score.teamA + delta : score.teamA;
  const teamB = teamId === state.teamBId ? score.teamB + delta : score.teamB;
  if (teamA < 0 || teamB < 0) throw new Error('Score cannot be negative');
  return {
    ...state,
    setScores: state.setScores.map((item) => item.set === state.currentSet ? { ...item, teamA, teamB } : item),
  };
}

function maybeCompleteSet(state: MatchState, teamId: string): MatchState {
  const score = currentScore(state);
  const teamScore = teamId === state.teamAId ? score.teamA : score.teamB;
  const otherScore = teamId === state.teamAId ? score.teamB : score.teamA;
  const target = state.currentSet === MAX_SETS ? 15 : 25;
  if (teamScore < target || teamScore - otherScore < 2) return state;

  const setsWon = { ...state.setsWon, [teamId]: (state.setsWon[teamId] ?? 0) + 1 };
  const setScores = state.setScores.map((item) => item.set === state.currentSet ? { ...item, winnerId: teamId } : item);
  return { ...state, setScores, setsWon, status: 'set-break', activeTimeoutTeamId: undefined };
}

function point(state: MatchState, teamId: string): ActionResult {
  if (state.status !== 'live') throw new Error('Match is not accepting points');
  if (!teamExists(state, teamId)) throw new Error('Unknown team');
  if (state.activeTimeoutTeamId) throw new Error('End the timeout before scoring');
  let next = withScore(state, teamId, 1);
  next = maybeCompleteSet(next, teamId);
  const label = next.status === 'completed' ? 'Match complete' : next.status === 'set-break' ? 'Set complete' : `${teamId} scored`;
  return { state: { ...next, version: state.version + 1, lastAction: label }, label };
}

function removePoint(state: MatchState, teamId: string): ActionResult {
  if (state.status !== 'live') throw new Error('Only the active set can be corrected');
  if (!teamExists(state, teamId)) throw new Error('Unknown team');
  const next = withScore(state, teamId, -1);
  return { state: { ...next, version: state.version + 1, lastAction: 'Point removed' }, label: 'Point removed' };
}

export function applyAction(state: MatchState, action: MatchAction): ActionResult {
  switch (action.type) {
    case 'START_MATCH': return startMatch(state);
    case 'POINT': return point(state, action.teamId);
    case 'REMOVE_POINT': return removePoint(state, action.teamId);
    case 'UNDO': throw new Error('Undo is handled by the persistence layer');
    case 'START_TIMEOUT': {
      if (state.status !== 'live') throw new Error('Timeouts are only available during a live set');
      if (!teamExists(state, action.teamId)) throw new Error('Unknown team');
      if (state.activeTimeoutTeamId) throw new Error('A timeout is already active');
      if ((state.timeoutsRemaining[action.teamId] ?? 0) <= 0) throw new Error('No timeouts remaining');
      return {
        state: {
          ...state,
          activeTimeoutTeamId: action.teamId,
          timeoutsRemaining: { ...state.timeoutsRemaining, [action.teamId]: state.timeoutsRemaining[action.teamId] - 1 },
          version: state.version + 1,
          lastAction: 'Timeout started',
        },
        label: 'Timeout started',
      };
    }
    case 'END_TIMEOUT':
      if (!state.activeTimeoutTeamId) throw new Error('No active timeout');
      return { state: { ...state, activeTimeoutTeamId: undefined, version: state.version + 1, lastAction: 'Timeout ended' }, label: 'Timeout ended' };
    case 'SWAP_SIDES':
      return { state: { ...state, leftTeamId: state.rightTeamId, rightTeamId: state.leftTeamId, version: state.version + 1, lastAction: 'Sides swapped' }, label: 'Sides swapped' };
    case 'NEXT_SET': {
      if (state.status !== 'set-break') throw new Error('There is no set break to continue');
      if (state.currentSet >= MAX_SETS) throw new Error('No next set is available');
      const nextSet = state.currentSet + 1;
      return {
        state: {
          ...state,
          status: 'live',
          currentSet: nextSet,
          setScores: [...state.setScores, { set: nextSet, teamA: 0, teamB: 0 }],
          timeoutsRemaining: { [state.teamAId]: TIMEOUTS_PER_SET, [state.teamBId]: TIMEOUTS_PER_SET },
          version: state.version + 1,
          lastAction: `Set ${nextSet} started`,
        },
        label: `Set ${nextSet} started`,
      };
    }
    case 'RESET_MATCH':
      return { state: createInitialState(state.matchId, state.teamAId, state.teamBId), label: 'Match reset' };
    case 'REMATCH': {
      const next = createInitialState(state.matchId, state.teamAId, state.teamBId);
      return { state: { ...next, status: 'live', version: state.version + 1, lastAction: 'Rematch started' }, label: 'Rematch started' };
    }
    case 'WIN_MATCH': {
      if (!teamExists(state, action.teamId)) throw new Error('Unknown team');
      return {
        state: {
          ...state,
          status: 'completed',
          winnerId: action.teamId,
          activeTimeoutTeamId: undefined,
          version: state.version + 1,
          lastAction: `Match won by ${action.teamId}`,
        },
        label: 'Match won',
      };
    }
    case 'END_MATCH': {
      if (state.status === 'completed') throw new Error('Match is already completed');
      if (state.status === 'setup') {
        return {
          state: {
            ...state,
            status: 'completed',
            winnerId: state.teamAId,
            activeTimeoutTeamId: undefined,
            version: state.version + 1,
            lastAction: 'Match ended',
          },
          label: 'Match ended',
        };
      }
      const setsA = state.setsWon[state.teamAId] ?? 0;
      const setsB = state.setsWon[state.teamBId] ?? 0;
      let winnerId: string;
      if (setsA !== setsB) {
        winnerId = setsA > setsB ? state.teamAId : state.teamBId;
      } else {
        const score = currentScore(state);
        if (score.teamA !== score.teamB) winnerId = score.teamA > score.teamB ? state.teamAId : state.teamBId;
        else winnerId = state.teamAId;
      }
      return {
        state: {
          ...state,
          status: 'completed',
          winnerId,
          activeTimeoutTeamId: undefined,
          version: state.version + 1,
          lastAction: 'Match ended',
        },
        label: 'Match ended',
      };
    }
  }
}

export function beginMatch(state: MatchState): MatchState {
  return startMatch(state).state;
}
