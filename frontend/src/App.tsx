import { useEffect, useState } from 'react';
import type { MatchRecord, Team } from '@volley/shared';
import { loadInitialData } from './lib/api';
import { Header } from './components/Brand';
import { SetupView } from './components/SetupView';
import { LiveControl } from './pages/LiveControl';
import { ViewDisplay } from './pages/ViewDisplay';

export function App() {
  const isView = window.location.pathname.startsWith('/view');
  const token = isView ? window.location.pathname.split('/').filter(Boolean)[1] : undefined;
  if (isView && token) return <ViewDisplay token={token} />;
  const [teams, setTeams] = useState<Team[]>([]); const [match, setMatch] = useState<MatchRecord | null>(null); const [loading, setLoading] = useState(true);
  useEffect(() => { void loadInitialData().then(([teamData, active]) => { setTeams(teamData); setMatch(active); }).finally(() => setLoading(false)); }, []);
  if (loading) return <div className="loading-screen"><span className="brand-mark">▰</span><span>LOADING COURT DATA…</span></div>;
  return <div className="app-root">{match ? <LiveControl match={match} teams={teams} onMatch={setMatch} /> : <><Header mode="control" /><SetupView teams={teams} onCreated={setMatch} /></>}</div>;
}
