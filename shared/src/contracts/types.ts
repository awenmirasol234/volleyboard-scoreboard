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
  bestOf: 3,
  pointsToWin: 25,
  finalSetPoints: 25,
  winBy: 2,
  timeoutsPerSet: 2,
};

export function normalizeMatchConfig(input?: Partial<MatchConfig> | null): MatchConfig {
  if (!input) return { ...DEFAULT_MATCH_CONFIG };
  return {
    bestOf: input.bestOf ?? DEFAULT_MATCH_CONFIG.bestOf,
    pointsToWin: input.pointsToWin ?? DEFAULT_MATCH_CONFIG.pointsToWin,
    finalSetPoints: input.finalSetPoints ?? DEFAULT_MATCH_CONFIG.finalSetPoints,
    winBy: input.winBy ?? DEFAULT_MATCH_CONFIG.winBy,
    timeoutsPerSet: input.timeoutsPerSet ?? DEFAULT_MATCH_CONFIG.timeoutsPerSet,
  };
}

export function validateMatchConfig(input?: Partial<MatchConfig> | null): MatchConfig {
  const cfg = normalizeMatchConfig(input);
  if (![1, 3, 5].includes(cfg.bestOf as number)) throw new Error('bestOf must be 1, 3, or 5');
  if (!Number.isInteger(cfg.pointsToWin) || cfg.pointsToWin < 1 || cfg.pointsToWin > 99) throw new Error('pointsToWin must be an integer between 1 and 99');
  if (!Number.isInteger(cfg.finalSetPoints) || cfg.finalSetPoints < 1 || cfg.finalSetPoints > 99) throw new Error('finalSetPoints must be an integer between 1 and 99');
  if (!Number.isInteger(cfg.winBy) || cfg.winBy < 1 || cfg.winBy > 10) throw new Error('winBy must be an integer between 1 and 10');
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
  ssid: string | null;
}
