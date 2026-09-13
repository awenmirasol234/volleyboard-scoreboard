import { useEffect, useRef, useState } from 'react';
import type { MatchRecord, MatchState, SetScore } from '@volley/shared';

export type MatchAnimationType =
  | 'point-left'
  | 'point-right'
  | 'point-removed'
  | 'set-complete'
  | 'timeout-start'
  | 'timeout-end'
  | 'sides-swapped'
  | 'match-complete'
  | 'connection-restored'
  | 'connection-lost';

export interface MatchAnimationEvent {
  type: MatchAnimationType;
  key: string;
  teamId?: string;
}

function currentSet(state: MatchState): SetScore {
  return state.setScores.find((set) => set.set === state.currentSet) ?? { set: state.currentSet, teamA: 0, teamB: 0 };
}

function changedScoreTeam(previous: MatchState, next: MatchState): { teamId: string; delta: number } | null {
  const before = currentSet(previous);
  const after = currentSet(next);
  const teamADelta = after.teamA - before.teamA;
  const teamBDelta = after.teamB - before.teamB;

  if (teamADelta !== 0 && teamBDelta === 0) return { teamId: next.teamAId, delta: teamADelta };
  if (teamBDelta !== 0 && teamADelta === 0) return { teamId: next.teamBId, delta: teamBDelta };
  return null;
}

export function resolveMatchAnimation(previous: MatchState, next: MatchState): Omit<MatchAnimationEvent, 'key'> | null {
  if (previous.leftTeamId !== next.leftTeamId || previous.rightTeamId !== next.rightTeamId) {
    return { type: 'sides-swapped' };
  }

  if (!previous.activeTimeoutTeamId && next.activeTimeoutTeamId) {
    return { type: 'timeout-start', teamId: next.activeTimeoutTeamId };
  }

  if (previous.activeTimeoutTeamId && !next.activeTimeoutTeamId) {
    return { type: 'timeout-end', teamId: previous.activeTimeoutTeamId };
  }

  if (previous.status !== 'completed' && next.status === 'completed') {
    return { type: 'match-complete', teamId: next.winnerId };
  }

  if (previous.status !== 'set-break' && next.status === 'set-break') {
    const completedSet = next.setScores.find((set) => set.set === next.currentSet);
    return { type: 'set-complete', teamId: completedSet?.winnerId };
  }

  const scoreChange = changedScoreTeam(previous, next);
  if (scoreChange) {
    if (scoreChange.delta < 0) return { type: 'point-removed', teamId: scoreChange.teamId };
    return {
      type: scoreChange.teamId === next.leftTeamId ? 'point-left' : 'point-right',
      teamId: scoreChange.teamId,
    };
  }

  return null;
}

function animationDuration(type: MatchAnimationType): number {
  switch (type) {
    case 'set-complete': return 700;
    case 'match-complete': return 1200;
    case 'sides-swapped': return 450;
    case 'timeout-start':
    case 'timeout-end': return 500;
    case 'connection-restored':
    case 'connection-lost': return 900;
    default: return 360;
  }
}

export function useMatchAnimation(match: MatchRecord | null, connected?: boolean): MatchAnimationEvent | null {
  const previousMatchRef = useRef<MatchRecord | null>(null);
  const previousConnectedRef = useRef<boolean | null>(null);
  const eventSequenceRef = useRef(0);
  const [event, setEvent] = useState<MatchAnimationEvent | null>(null);

  useEffect(() => {
    const previousMatch = previousMatchRef.current;
    const previousConnected = previousConnectedRef.current;
    let nextEvent: Omit<MatchAnimationEvent, 'key'> | null = null;

    if (match && previousMatch?.id === match.id && previousMatch.state.version !== match.state.version) {
      nextEvent = resolveMatchAnimation(previousMatch.state, match.state);
    }

    if (match && previousConnected !== null && connected !== undefined && previousConnected !== connected) {
      nextEvent = connected ? { type: 'connection-restored' } : { type: 'connection-lost' };
    }

    previousMatchRef.current = match;
    if (connected !== undefined) previousConnectedRef.current = connected;

    if (!nextEvent) {
      if (!match) setEvent(null);
      return;
    }
    if (!match) return;

    const animatedEvent: MatchAnimationEvent = {
      ...nextEvent,
      key: `${match.id}:${match.state.version}:${nextEvent.type}:${eventSequenceRef.current++}`,
    };
    setEvent(animatedEvent);

    const timer = window.setTimeout(() => {
      setEvent((current) => current?.key === animatedEvent.key ? null : current);
    }, animationDuration(animatedEvent.type));

    return () => window.clearTimeout(timer);
  }, [connected, match]);

  return event;
}
