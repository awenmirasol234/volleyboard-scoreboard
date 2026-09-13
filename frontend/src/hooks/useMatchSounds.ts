import { useEffect, useRef } from 'react';
import type { MatchRecord, MatchState } from '@volley/shared';
import { play } from '../services/sound';
import type { SoundId } from '../services/sound';

function getCurrentSetScore(state: MatchState) {
  return state.setScores.find((s) => s.set === state.currentSet) ?? null;
}

/**
 * Pure state-diff mapping.
 * Returns the SoundId to play for a transition, or null for no sound.
 * Must not trigger on reconnect/poll when version unchanged.
 */
export function resolveSound(prev: MatchState, next: MatchState): SoundId | null {
  if (!prev || !next) return null;
  if (next.version === prev.version) return null;

  // Version reset (RESET_MATCH) -> no sound
  if (next.version < prev.version) return null;

  // 1) Match completed (highest priority)
  if (next.status === 'completed' && prev.status !== 'completed') {
    return 'match-win';
  }

  // 2) Set break (set win) -> set-win
  if (next.status === 'set-break' && prev.status !== 'set-break') {
    return 'set-win';
  }

  // 3) Timeout boundaries
  if (next.activeTimeoutTeamId && !prev.activeTimeoutTeamId) {
    return 'timeout-start';
  }
  if (!next.activeTimeoutTeamId && prev.activeTimeoutTeamId) {
    return 'timeout-end';
  }

  // 4) Match start: setup -> live
  if (prev.status === 'setup' && next.status === 'live') {
    return 'match-start';
  }

  // 5) Next set: set-break -> live
  if (prev.status === 'set-break' && next.status === 'live') {
    return 'next-set';
  }

  // Ignore pure side-swap (version increments but only left/right swapped)
  const isSwapOnly =
    (prev.leftTeamId !== next.leftTeamId || prev.rightTeamId !== next.rightTeamId) &&
    prev.status === next.status &&
    prev.activeTimeoutTeamId === next.activeTimeoutTeamId &&
    JSON.stringify(prev.setsWon) === JSON.stringify(next.setsWon) &&
    JSON.stringify(prev.setScores) === JSON.stringify(next.setScores) &&
    JSON.stringify(prev.timeoutsRemaining) === JSON.stringify(next.timeoutsRemaining);

  if (isSwapOnly) return null;

  // 6) Undo / Remove point (explicit lastAction)
  if (next.lastAction === 'Point removed' || next.lastAction === 'Last action undone') {
    return 'undo';
  }

  // Fallback score-based detection for undo vs point
  // If setsWon decreased, it's an undo of a set win
  const prevSetsTotal = Object.values(prev.setsWon).reduce((a, b) => a + (b ?? 0), 0);
  const nextSetsTotal = Object.values(next.setsWon).reduce((a, b) => a + (b ?? 0), 0);
  if (nextSetsTotal < prevSetsTotal) return 'undo';

  const prevScore = getCurrentSetScore(prev);
  const nextScore = getCurrentSetScore(next);
  if (prevScore && nextScore && prev.currentSet === next.currentSet) {
    const prevTotal = prevScore.teamA + prevScore.teamB;
    const nextTotal = nextScore.teamA + nextScore.teamB;
    if (nextTotal < prevTotal) return 'undo';
    if (nextScore.teamA < prevScore.teamA || nextScore.teamB < prevScore.teamB) return 'undo';
  }

  // 7) Generic point: version increments but setsWon/status/timeout unchanged -> point
  // Only trigger point when status is live and score increased
  if (next.status === 'live' && prev.status === 'live' && next.version > prev.version) {
    // If already handled above, this is a point
    // Ensure we are not in a timeout transition (already handled) and not a swap
    return 'point';
  }

  // Fallback: if version increased and none of above, treat as point when in live
  if (next.version > prev.version && next.status === 'live') {
    return 'point';
  }

  return null;
}

export function useMatchSounds(match: MatchRecord | null): void {
  const prevRef = useRef<MatchState | null>(null);
  const idRef = useRef<string | null>(null);

  useEffect(() => {
    if (!match) {
      prevRef.current = null;
      idRef.current = null;
      return;
    }

    const next = match.state;
    const prev = prevRef.current;
    const prevId = idRef.current;

    // First observation for this match id -> seed without sound
    if (!prev || prevId !== match.id) {
      prevRef.current = next;
      idRef.current = match.id;
      return;
    }

    // Same version -> reconnect/poll, no sound
    if (prev.version === next.version) return;

    const sid = resolveSound(prev, next);
    if (sid) {
      try {
        play(sid);
      } catch {
        console.warn(`[sound] failed to play ${sid}`);
      }
    }

    prevRef.current = next;
    idRef.current = match.id;
  }, [match]);
}
