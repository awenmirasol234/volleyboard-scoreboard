import type { MatchRecord, Team } from '@volley/shared';

export const api = async <T,>(url: string, options?: RequestInit): Promise<T> => {
  const response = await fetch(url, { headers: { 'Content-Type': 'application/json' }, ...options });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error ?? 'Request failed');
  return data as T;
};

export const loadInitialData = () => Promise.all([
  api<Team[]>('/api/teams'),
  api<MatchRecord | null>('/api/matches/active'),
]);
