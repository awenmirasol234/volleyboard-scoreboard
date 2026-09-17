import { useRef, useState } from 'react';
import { DEFAULT_MATCH_CONFIG, normalizeMatchConfig, validateMatchConfig } from '@volley/shared';
import type { MatchConfig, MatchRecord, Team } from '@volley/shared';
import { createMatch } from '../../match';
import { TeamLogo } from '../../../components/brand';
import { AppIcon } from '../../../components/ui/AppIcon';
import { TeamOption } from './TeamOption';
import { MatchRulesDialog } from './MatchRulesDialog';

export function SetupView({ teams, onCreated }: { teams: Team[]; onCreated: (match: MatchRecord) => void }) {
  const [teamAId, setTeamAId] = useState(teams[0]?.id ?? '');
  const [teamBId, setTeamBId] = useState(teams[1]?.id ?? '');
  const [config, setConfig] = useState<MatchConfig>(DEFAULT_MATCH_CONFIG);
  const [configOpen, setConfigOpen] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const configTriggerRef = useRef<HTMLButtonElement>(null);
  const teamA = teams.find((team) => team.id === teamAId);
  const teamB = teams.find((team) => team.id === teamBId);
  const sameTeams = Boolean(teamAId && teamBId && teamAId === teamBId);
  let configError = '';
  try {
    validateMatchConfig(config);
  } catch (e) {
    configError = e instanceof Error ? e.message : 'Invalid match rules';
  }
  const updateConfig = (patch: Partial<MatchConfig>) => setConfig((prev) => normalizeMatchConfig({ ...prev, ...patch }));

  const openConfig = () => setConfigOpen(true);
  const closeConfig = () => setConfigOpen(false);
  const handleConfigClosed = () => {
    setConfigOpen(false);
    configTriggerRef.current?.focus();
  };

  const create = async () => {
    setBusy(true);
    setError('');
    try {
      onCreated(await createMatch(teamAId, teamBId, config));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to start match');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="setup-shell">
      <section className="setup-intro">
        <span className="eyebrow">MATCH CONTROL</span>
        <h1>Set the court.</h1>
        <p>Choose the two squads, set timeout policy, and send a clean live feed to the screen.</p>
        <div className="venue-note"><span className="court-line" />LAN COURT NETWORK <span className="note-separator">•</span> NO INTERNET REQUIRED</div>
      </section>

      <section className="setup-panel">
        <div className="panel-heading">
          <div><span className="eyebrow">NEW MATCH</span><h2>Who is playing?</h2></div>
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
                  disabled={team.id === teamBId}
                  onClick={() => setTeamAId(team.id)}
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
                  disabled={team.id === teamAId}
                  onClick={() => setTeamBId(team.id)}
                />
              ))}
            </div>
          </div>
        </div>

        <button ref={configTriggerRef} type="button" className="config-trigger" aria-haspopup="dialog" onClick={openConfig}>
          <span className="config-trigger__label"><AppIcon name="tune" size={16} /><span>MATCH RULES</span></span>
          <span className="config-trigger__action">SET TIMEOUTS</span>
        </button>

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

        {(error || configError) && <div className="error-banner" role="alert">{error || configError}</div>}
        {sameTeams && <div className="error-banner" role="alert">Choose two different teams</div>}
        <button className="primary-action" type="button" disabled={busy || !teamA || !teamB || sameTeams || Boolean(configError)} onClick={create}>
          {busy ? 'OPENING COURT…' : (<><AppIcon name="play_arrow" size={20} /><span>OPEN MATCH</span></>)}
        </button>

        <MatchRulesDialog
          open={configOpen}
          config={config}
          configError={configError}
          onChange={updateConfig}
          onClose={closeConfig}
          onClosed={handleConfigClosed}
        />
      </section>
    </main>
  );
}
