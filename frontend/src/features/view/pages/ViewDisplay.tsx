import { useCallback, useEffect, useState } from 'react';
import type { MatchRecord, Team } from '@volley/shared';
import { fetchTeams, useLiveMatch, useMatchAnimation, useMatchSounds } from '../../match';
import { useSoundMuted } from '../../audio';
import { useFullscreen } from '../hooks/useFullscreen';
import { useActiveMatchPolling } from '../hooks/useActiveMatchPolling';
import { CurtainIntro } from '../components/CurtainIntro';
import { TvWaitingScreen } from '../components/TvWaitingScreen';
import { TvMatchDisplay } from '../components/TvMatchDisplay';

export function ViewDisplay() {
  const [match, setMatch] = useState<MatchRecord | null>(null);
  const [teams, setTeams] = useState<Team[]>([]);
  const [connected, setConnected] = useState(false);
  const [curtainKey, setCurtainKey] = useState('waiting');
  const [muted, , toggleMuted] = useSoundMuted('tv');
  useEffect(() => { void fetchTeams().then(setTeams); }, []);
  const onMatch = useCallback((next: MatchRecord) => { setMatch(next); setConnected(true); }, []);
  const onStatus = useCallback((next: boolean) => setConnected(next), []);
  useLiveMatch(null, onMatch, onStatus);
  useActiveMatchPolling(match, setMatch, connected);
  useMatchSounds(match);
  const animation = useMatchAnimation(match, connected);
  const { isFullscreen, toggleFullscreen } = useFullscreen();

  const activeMatchId = match?.id ?? null;
  if (activeMatchId && activeMatchId !== curtainKey) setCurtainKey(activeMatchId);
  const hasCompletedWinner = Boolean(
    match?.state.status === 'completed' &&
    match.state.winnerId &&
    teams.some((item) => item.id === match.state.winnerId),
  );

  if (!match || teams.length < 2 || (match.state.status === 'completed' && !hasCompletedWinner)) {
    return (
      <>
        <CurtainIntro key={curtainKey} />
        <TvWaitingScreen connected={connected} animation={animation} />
      </>
    );
  }

  return (
    <>
      <CurtainIntro key={curtainKey} />
      <TvMatchDisplay
        match={match}
        teams={teams}
        animation={animation}
        muted={muted}
        toggleMuted={toggleMuted}
        isFullscreen={isFullscreen}
        toggleFullscreen={toggleFullscreen}
      />
    </>
  );
}
