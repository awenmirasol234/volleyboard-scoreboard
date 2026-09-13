import { useEffect, useRef } from 'react';
import type { MatchRecord, MatchState } from '@volley/shared';
import { play } from '../services/sound';
import type { SoundId } from '../services/sound';

function getCurrentSetScore(state: MatchState) {
  return state.setScores.find((s) => s.set === state.currentSet) ?? null;
}






export function resolveSound(prev: MatchState, next: MatchState): SoundId | null {
  if (!prev || !next) return null;
  if (next.version === prev.version) return null;

  
  if (next.version < prev.version) return null;

  
  if (next.status === 'completed' && prev.status !== 'completed') {
    return 'match-win';
  }

  
  if (next.status === 'set-break' && prev.status !== 'set-break') {
    return 'set-win';
  }

  
  if (next.activeTimeoutTeamId && !prev.activeTimeoutTeamId) {
    return 'timeout-start';
  }
  if (!next.activeTimeoutTeamId && prev.activeTimeoutTeamId) {
    return 'timeout-end';
  }

  
  if (prev.status === 'setup' && next.status === 'live') {
    return 'match-start';
  }

  
  if (prev.status === 'set-break' && next.status === 'live') {
    return 'next-set';
  }

  
  const isSwapOnly =
    (prev.leftTeamId !== next.leftTeamId || prev.rightTeamId !== next.rightTeamId) &&
    prev.status === next.status &&
    prev.activeTimeoutTeamId === next.activeTimeoutTeamId &&
    JSON.stringify(prev.setsWon) === JSON.stringify(next.setsWon) &&
    JSON.stringify(prev.setScores) === JSON.stringify(next.setScores) &&
    JSON.stringify(prev.timeoutsRemaining) === JSON.stringify(next.timeoutsRemaining);

  if (isSwapOnly) return null;

  
  if (next.lastAction === 'Point removed' || next.lastAction === 'Last action undone') {
    return 'undo';
  }

  
  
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

  
  
  if (next.status === 'live' && prev.status === 'live' && next.version > prev.version) {
    
    
    return 'point';
  }

  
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

    
    if (!prev || prevId !== match.id) {
      prevRef.current = next;
      idRef.current = match.id;
      return;
    }

    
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
