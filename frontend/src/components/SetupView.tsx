import { useState } from 'react';
import type { MatchRecord, Team } from '@volley/shared';
import { api } from '../lib/api';
import { TeamLogo } from './Brand';

function TeamOption({ team, selected, onClick }: { team: Team; selected: boolean; onClick: () => void }) {
  return (
    <button className={selected ? 'team-option is-selected' : 'team-option'} onClick={onClick} type="button" aria-pressed={selected}>
      <TeamLogo team={team} />
      <span>{team.name}</span>
      <span className="select-indicator" aria-hidden="true">{selected ? '✓' : '+'}</span>
    </button>
  );
}

export function SetupView({ teams, onCreated }: { teams: Team[]; onCreated: (match: MatchRecord) => void }) {
  const [teamAId, setTeamAId] = useState(teams[0]?.id ?? '');
  const [teamBId, setTeamBId] = useState(teams[1]?.id ?? '');
  const [firstServerId, setFirstServerId] = useState(teams[0]?.id ?? '');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const teamA = teams.find((team) => team.id === teamAId);
  const teamB = teams.find((team) => team.id === teamBId);

  const create = async () => {
    setBusy(true);
    setError('');
    try {
      onCreated(await api<MatchRecord>('/api/matches', {
        method: 'POST',
        body: JSON.stringify({ teamAId, teamBId, firstServerId }),
      }));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to start match');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="setup-shell">
      <section className="setup-intro">
        <span className="eyebrow">MATCH CONTROL / 01</span>
        <h1>Set the court.</h1>
        <p>Choose the two squads, set the first serve, and send a clean live feed to the screen.</p>
        <div className="venue-note"><span className="court-line" />LAN COURT NETWORK <span className="note-separator">•</span> NO INTERNET REQUIRED</div>
      </section>

      <section className="setup-panel">
        <div className="panel-heading">
          <div><span className="eyebrow">NEW MATCH</span><h2>Who is playing?</h2></div>
          <span className="step-count">01 / 01</span>
        </div>

        <div className="team-picker-grid">
          <div>
            <label>LEFT SIDE <span>TEAM A</span></label>
            <div className="team-options">
              {teams.map((team) => (
                <TeamOption
                  key={team.id}
                  team={team}
                  selected={teamAId === team.id}
                  onClick={() => {
                    setTeamAId(team.id);
                    if (firstServerId === teamBId) setFirstServerId(team.id);
                  }}
                />
              ))}
            </div>
          </div>
          <div>
            <label>RIGHT SIDE <span>TEAM B</span></label>
            <div className="team-options">
              {teams.map((team) => (
                <TeamOption
                  key={team.id}
                  team={team}
                  selected={teamBId === team.id}
                  onClick={() => {
                    setTeamBId(team.id);
                    if (firstServerId === teamAId) setFirstServerId(team.id);
                  }}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="setup-divider" />
        <div className="server-choice">
          <div>
            <label>FIRST SERVE</label>
            <p>Rally service takes over after the opening whistle.</p>
          </div>
          <div className="server-buttons" role="group" aria-label="Choose first serving team">
            {[teamA, teamB].filter(Boolean).map((team) => (
              <button
                type="button"
                key={team!.id}
                className={firstServerId === team!.id ? 'is-active' : ''}
                aria-pressed={firstServerId === team!.id}
                onClick={() => setFirstServerId(team!.id)}
              >
                {team!.name}
              </button>
            ))}
          </div>
        </div>

        <div className="match-preview" aria-label="Match preview">
          <span className="eyebrow">MATCH PREVIEW</span>
          <div className="preview-teams">
            <div className="preview-team">
              {teamA ? <TeamLogo team={teamA} /> : <span className="team-logo" aria-hidden="true" />}
              <strong>{teamA?.name ?? 'TEAM A'}</strong>
            </div>
            <span className="preview-vs">VS</span>
            <div className="preview-team">
              {teamB ? <TeamLogo team={teamB} /> : <span className="team-logo" aria-hidden="true" />}
              <strong>{teamB?.name ?? 'TEAM B'}</strong>
            </div>
          </div>
        </div>

        {error && <div className="error-banner" role="alert">{error}</div>}
        <button className="primary-action" type="button" disabled={busy || !teamA || !teamB || teamAId === teamBId} onClick={create}>
          {busy ? 'OPENING COURT…' : 'OPEN MATCH  →'}
        </button>
      </section>
    </main>
  );
}
