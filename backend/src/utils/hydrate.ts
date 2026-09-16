import { normalizeMatchConfig, type MatchConfig, type MatchState } from '@volley/shared';

export function hydrateState(raw: MatchState): MatchState {
  const cfg = (raw as unknown as { config?: unknown }).config as Partial<MatchConfig> | undefined;
  if (!cfg) return { ...raw, config: normalizeMatchConfig(null) } as MatchState;
  return { ...raw, config: normalizeMatchConfig(cfg) } as MatchState;
}
