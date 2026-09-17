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

export interface MatchConfig {
  bestOf: 1 | 3 | 5;
  pointsToWin: number;
  finalSetPoints: number;
  winBy: number;
  timeoutsPerSet: number;
}

export const DEFAULT_MATCH_CONFIG: MatchConfig = {
  bestOf: 5,
  pointsToWin: 25,
  finalSetPoints: 15,
  winBy: 3,
  timeoutsPerSet: 2,
};

export function normalizeMatchConfig(input?: Partial<MatchConfig> | null): MatchConfig {
  return {
    bestOf: DEFAULT_MATCH_CONFIG.bestOf,
    pointsToWin: DEFAULT_MATCH_CONFIG.pointsToWin,
    finalSetPoints: DEFAULT_MATCH_CONFIG.finalSetPoints,
    winBy: DEFAULT_MATCH_CONFIG.winBy,
    timeoutsPerSet: input?.timeoutsPerSet ?? DEFAULT_MATCH_CONFIG.timeoutsPerSet,
  };
}

export function validateMatchConfig(input?: Partial<MatchConfig> | null): MatchConfig {
  const cfg = normalizeMatchConfig(input);
  if (input?.bestOf !== undefined && input.bestOf !== DEFAULT_MATCH_CONFIG.bestOf) throw new Error('bestOf is fixed at 5');
  if (input?.pointsToWin !== undefined && input.pointsToWin !== DEFAULT_MATCH_CONFIG.pointsToWin) throw new Error('pointsToWin is fixed at 25');
  if (input?.finalSetPoints !== undefined && input.finalSetPoints !== DEFAULT_MATCH_CONFIG.finalSetPoints) throw new Error('finalSetPoints is fixed at 15');
  if (input?.winBy !== undefined && input.winBy !== DEFAULT_MATCH_CONFIG.winBy) throw new Error('winBy is fixed at 3');
  if (!Number.isInteger(cfg.timeoutsPerSet) || cfg.timeoutsPerSet < 0 || cfg.timeoutsPerSet > 10) throw new Error('timeoutsPerSet must be an integer between 0 and 10');
  return cfg;
}

export interface MatchState {
  matchId: string;
  teamAId: string;
  teamBId: string;
  status: MatchStatus;
  currentSet: number;
  setScores: SetScore[];
  setsWon: Record<string, number>;
  leftTeamId: string;
  rightTeamId: string;
  timeoutsRemaining: Record<string, number>;
  activeTimeoutTeamId?: string;
  winnerId?: string;
  version: number;
  lastAction?: string;
  config: MatchConfig;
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

export type SoundId =
  | 'point'
  | 'timeout-start'
  | 'timeout-end'
  | 'set-win'
  | 'match-win'
  | 'match-start'
  | 'next-set'
  | 'undo'
  | 'curtain-open'
  | 'curtain-close'
  | 'horn';

export const SOUND_EVENT_IDS: SoundId[] = [
  'point', 'timeout-start', 'timeout-end', 'set-win',
  'match-win', 'match-start', 'next-set', 'undo', 'curtain-open', 'curtain-close',
  'horn',
];

export interface SoundEffectConfig {
  id: SoundId;
  defaultUrl: string;
  url: string;
  enabled: boolean;
  originalName?: string;
  mimeType?: string;
  size?: number;
}

export interface NetworkInfo {
  host: string;
  port: number;
  controlUrl: string;
}
