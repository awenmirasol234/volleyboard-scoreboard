import { randomUUID } from 'node:crypto';
import { createInitialState, normalizeMatchConfig, validateMatchConfig, type MatchAction, type MatchConfig, type MatchRecord, type MatchState } from '@volley/shared';
import { MatchRepository } from '../repositories/match.repository.js';
import { TeamRepository } from '../repositories/team.repository.js';
import { hydrateState } from '../utils/hydrate.js';

export class MatchService {
  constructor(private readonly matchRepo: MatchRepository, private readonly teamRepo: TeamRepository) {}

  createMatch(teamAId: string, teamBId: string, configInput?: Partial<MatchConfig>): MatchRecord {
    const config = validateMatchConfig(configInput);
    if (teamAId === teamBId) throw new Error('Choose two different teams');
    const teams = this.teamRepo.listTeams();
    if (!teams.some((team) => team.id === teamAId) || !teams.some((team) => team.id === teamBId)) throw new Error('Unknown team');
    if (this.matchRepo.getActiveMatch()) throw new Error('An active match already exists');
    const id = randomUUID();
    const now = new Date().toISOString();
    const state = createInitialState(id, teamAId, teamBId, config);
    this.matchRepo.insertMatch(id, teamAId, teamBId, JSON.stringify(state), '[]', now);
    return this.matchRepo.getMatch(id)!;
  }

  saveAction(id: string, action: MatchAction, state: MatchState, previousState: MatchState, canUndo = true): MatchRecord {
    const row = this.matchRepo.findRow(id);
    if (!row) throw new Error('Match not found');
    const previousConfig = normalizeMatchConfig(previousState.config);
    const nextConfig = normalizeMatchConfig(state.config);
    if (previousConfig.bestOf !== nextConfig.bestOf || previousConfig.scoringSystem !== nextConfig.scoringSystem) throw new Error('Match format cannot be changed after start');
    const undo = (JSON.parse(row.undo_json) as MatchState[]).map(hydrateState);
    if (canUndo) undo.push(hydrateState(previousState));
    const hydratedState = hydrateState(state);
    const completedAt = hydratedState.status === 'completed' ? new Date().toISOString() : null;
    this.matchRepo.updateState(id, JSON.stringify(hydratedState), JSON.stringify(undo), completedAt);
    this.matchRepo.insertEvent(id, action.type, JSON.stringify(action), new Date().toISOString());
    return this.matchRepo.getMatch(id)!;
  }

  undo(id: string): MatchRecord {
    const row = this.matchRepo.findRow(id);
    if (!row) throw new Error('Match not found');
    const undo = (JSON.parse(row.undo_json) as MatchState[]).map(hydrateState);
    const previousState = undo.pop();
    if (!previousState) throw new Error('Nothing to undo');
    const currentState = hydrateState(JSON.parse(row.state_json) as MatchState);
    const state = { ...hydrateState(previousState), version: currentState.version + 1, lastAction: 'Last action undone' };
    this.matchRepo.updateStateWithResetCompletedAt(id, JSON.stringify(state), JSON.stringify(undo));
    this.matchRepo.insertEvent(id, 'UNDO', '{}', new Date().toISOString());
    return this.matchRepo.getMatch(id)!;
  }

  abortMatch(id: string): MatchRecord {
    const row = this.matchRepo.findRow(id);
    if (!row) throw new Error('Match not found');
    const raw = JSON.parse(row.state_json) as MatchState;
    const state = hydrateState(raw);
    const next: MatchState = {
      ...state,
      status: 'completed',
      winnerId: undefined,
      activeTimeoutTeamId: undefined,
      version: state.version + 1,
      lastAction: 'Match aborted',
    };
    if (state.status === 'completed' && !state.winnerId) return this.matchRepo.getMatch(id)!;
    const undo = (JSON.parse(row.undo_json) as MatchState[]).map(hydrateState);
    undo.push(state);
    const completedAt = new Date().toISOString();
    this.matchRepo.updateState(id, JSON.stringify(next), JSON.stringify(undo), completedAt);
    this.matchRepo.insertEvent(id, 'ABORT_MATCH', JSON.stringify({ type: 'END_MATCH' }), new Date().toISOString());
    return this.matchRepo.getMatch(id)!;
  }
}
