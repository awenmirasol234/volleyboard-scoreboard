export type MatchStatus = 'setup' | 'live' | 'set-break' | 'completed';

export interface Team {
  id: string;
  name: string;
  logo: string;
}

export interface SetScore {
  set: number;
  teamA: number;
  teamB: number;
  winnerId?: string;
}

export interface MatchState {
  matchId: string;
  teamAId: string;
  teamBId: string;
  status: MatchStatus;
  currentSet: number;
  setScores: SetScore[];
  setsWon: Record<string, number>;
  servingTeamId: string;
  leftTeamId: string;
  rightTeamId: string;
  timeoutsRemaining: Record<string, number>;
  activeTimeoutTeamId?: string;
  winnerId?: string;
  version: number;
  lastAction?: string;
}

export type MatchAction =
  | { type: 'START_MATCH' }
  | { type: 'POINT'; teamId: string }
  | { type: 'REMOVE_POINT'; teamId: string }
  | { type: 'UNDO' }
  | { type: 'START_TIMEOUT'; teamId: string }
  | { type: 'END_TIMEOUT' }
  | { type: 'SWAP_SIDES' }
  | { type: 'NEXT_SET' }
  | { type: 'RESET_MATCH' }
  | { type: 'REMATCH' }
  | { type: 'WIN_MATCH'; teamId: string }
  | { type: 'END_MATCH' };

export interface MatchRecord {
  id: string;
  teamAId: string;
  teamBId: string;
  state: MatchState;
  createdAt: string;
  completedAt?: string;
}

export interface ActionResult {
  state: MatchState;
  label: string;
}
