import type { MatchConfig, MatchState } from '@volley/shared';

export interface SetTrajectoryRow {
  setNumber: number;
  leftScore: number;
  rightScore: number;
  status: string;
  className: string;
  hasScore: boolean;
  completed: boolean;
  live: boolean;
  winnerId: string | undefined;
  leftWon: boolean;
  rightWon: boolean;
}

export function getSetTrajectory(state: MatchState, config: MatchConfig, leftId: string, rightId: string): SetTrajectoryRow[] {
  const currentScore = state.setScores.find((item) => item.set === state.currentSet) ?? { teamA: 0, teamB: 0 };
  return Array.from({ length: config.bestOf }, (_, index) => index + 1).map((setNumber) => {
    const set = state.setScores.find((item) => item.set === setNumber);
    const completed = Boolean(set?.winnerId);
    const live = setNumber === state.currentSet && !completed;
    const counted = set ?? (live ? { teamA: currentScore.teamA, teamB: currentScore.teamB } : undefined);
    const leftScore = counted ? (state.leftTeamId === state.teamAId ? counted.teamA : counted.teamB) : 0;
    const rightScore = counted ? (state.leftTeamId === state.teamAId ? counted.teamB : counted.teamA) : 0;
    const winnerId = set?.winnerId;
    return {
      setNumber,
      leftScore,
      rightScore,
      status: completed ? 'Complete' : live ? 'Live' : 'Upcoming',
      className: completed ? 'is-won' : live ? 'is-current' : 'is-pending',
      hasScore: completed || live,
      completed,
      live,
      winnerId,
      leftWon: completed && winnerId === leftId,
      rightWon: completed && winnerId === rightId,
    };
  });
}

export function useSetTrajectory(state: MatchState, config: MatchConfig, leftId: string, rightId: string) {
  const setTrajectory = getSetTrajectory(state, config, leftId, rightId);
  const currentEntry = setTrajectory.find((item) => item.setNumber === state.currentSet) ?? setTrajectory[0];
  const completedHistory = setTrajectory.filter((item) => item.completed && item.setNumber !== currentEntry.setNumber);
  return { setTrajectory, currentEntry, completedHistory };
}
