import { useEffect, useState } from 'react';
import type { MatchRecord, Team } from '@volley/shared';
import { loadInitialData } from '../services/match.api';
import { Header } from '../components/brand';
import { SetupView } from '../features/setup/components/SetupView';
import { LiveControl } from '../features/control/pages/LiveControl';
import { ViewDisplay } from '../features/view/pages/ViewDisplay';
import { isViewRoute } from './router';

export function App() {
  const isView = isViewRoute();
  if (isView) return <ViewDisplay />;
  const [teams, setTeams] = useState<Team[]>([]); const [match, setMatch] = useState<MatchRecord | null>(null); const [loading, setLoading] = useState(true);
  useEffect(() => { void loadInitialData().then(([teamData, active]) => { setTeams(teamData); setMatch(active); }).finally(() => setLoading(false)); }, []);
  if (loading) return <div className="loading-screen"><span className="brand-mark">▰</span><span>LOADING COURT DATA…</span></div>;
  return <div className="app-root">{match ? <LiveControl match={match} teams={teams} onMatch={setMatch} onNewMatch={() => setMatch(null)} /> : <div className="setup-page"><Header mode="control" /><SetupView teams={teams} onCreated={setMatch} /></div>}</div>;
}
