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

export type ScoringSystem = 'standard' | 'slide2';

export interface MatchConfig {
  bestOf: 3 | 5;
  scoringSystem: ScoringSystem;
  pointsToWin: number;
  finalSetPoints: number;
  winBy: number;
  timeoutsPerSet: number;
}

export const DEFAULT_MATCH_CONFIG: MatchConfig = {
  bestOf: 5,
  scoringSystem: 'standard',
  pointsToWin: 25,
  finalSetPoints: 15,
  winBy: 3,
  timeoutsPerSet: 2,
};

export function normalizeMatchConfig(input?: Partial<MatchConfig> | null): MatchConfig {
  const bestOf = input?.bestOf === 3 ? 3 : 5;
  const scoringSystem: ScoringSystem = input?.scoringSystem === 'slide2' ? 'slide2' : 'standard';
  if (bestOf === 3) {
    return {
      bestOf,
      scoringSystem,
      pointsToWin: 25,
      finalSetPoints: 25,
      winBy: 2,
      timeoutsPerSet: input?.timeoutsPerSet ?? DEFAULT_MATCH_CONFIG.timeoutsPerSet,
    };
  }
  return {
    bestOf,
    scoringSystem,
    pointsToWin: 25,
    finalSetPoints: 15,
    winBy: scoringSystem === 'slide2' ? 2 : 3,
    timeoutsPerSet: input?.timeoutsPerSet ?? DEFAULT_MATCH_CONFIG.timeoutsPerSet,
  };
}

export function validateMatchConfig(input?: Partial<MatchConfig> | null): MatchConfig {
  const bestOf = input?.bestOf ?? DEFAULT_MATCH_CONFIG.bestOf;
  if (bestOf !== 3 && bestOf !== 5) throw new Error('bestOf must be 3 or 5');
  if (input?.scoringSystem !== undefined && input.scoringSystem !== 'standard' && input.scoringSystem !== 'slide2') throw new Error('scoringSystem must be standard or slide2');
  const cfg = normalizeMatchConfig(input);
  if (input?.pointsToWin !== undefined && input.pointsToWin !== cfg.pointsToWin) throw new Error(`pointsToWin must be ${cfg.pointsToWin} for best-of-${cfg.bestOf}`);
  if (input?.finalSetPoints !== undefined && input.finalSetPoints !== cfg.finalSetPoints) throw new Error(`finalSetPoints must be ${cfg.finalSetPoints} for best-of-${cfg.bestOf}`);
  if (input?.winBy !== undefined && input.winBy !== cfg.winBy) throw new Error(`winBy must be ${cfg.winBy} for best-of-${cfg.bestOf}`);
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
