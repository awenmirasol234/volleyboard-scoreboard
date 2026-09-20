import type { MatchAction, MatchConfig, MatchRecord, Team } from '@volley/shared';
import { api } from '../../../infrastructure/api/api.client';

export type { MatchConfig } from '@volley/shared';

export const fetchTeams = () => api<Team[]>('/api/teams');

export const fetchActiveMatch = () => api<MatchRecord | null>('/api/matches/active');

export const fetchDisplayMatch = () => api<MatchRecord | null>('/api/matches/display');

export const loadInitialData = () => Promise.all([
  fetchTeams(),
  fetchActiveMatch(),
]);

export const createMatch = (teamAId: string, teamBId: string, config?: Partial<MatchConfig>) =>
  api<MatchRecord>('/api/matches', {
    method: 'POST',
    body: JSON.stringify({ teamAId, teamBId, config }),
  });

export const sendAction = (matchId: string, action: MatchAction) =>
  api<MatchRecord>('/api/matches/' + matchId + '/actions', {
    method: 'POST',
    body: JSON.stringify({ action }),
  });

export const endMatch = (matchId: string) =>
  sendAction(matchId, { type: 'END_MATCH' });

export const abortMatch = (matchId: string) =>
  api<MatchRecord>('/api/matches/' + matchId + '/abort', { method: 'POST' });

export const deleteMatch = (matchId: string) =>
  api<MatchRecord>('/api/matches/' + matchId, { method: 'DELETE' });
