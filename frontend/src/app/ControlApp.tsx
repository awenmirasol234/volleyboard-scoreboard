import { useEffect, useState } from 'react';
import type { MatchRecord, Team } from '@volley/shared';
import { loadInitialData } from '../features/match';
import { Header } from '../components/brand';
import { SetupView } from '../features/setup/components/SetupView';
import { LiveControl } from '../features/control/pages/LiveControl';
import { preloadImages } from '../infrastructure/assets/resource-preloader';

export function ControlApp() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [match, setMatch] = useState<MatchRecord | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void loadInitialData()
      .then(([teamData, active]) => {
        return preloadImages(teamData.map((team) => team.logo)).then(() => {
          setTeams(teamData);
          setMatch(active);
        });
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="loading-screen"><span className="brand-mark">▰</span><span>LOADING COURT DATA…</span></div>;
  }

  return (
    <div className="app-root">
      {match ? (
        <LiveControl match={match} teams={teams} onMatch={setMatch} onNewMatch={() => setMatch(null)} />
      ) : (
        <div className="setup-page">
          <Header mode="control" />
          <SetupView teams={teams} onCreated={setMatch} />
        </div>
      )}
    </div>
  );
}
