import { useEffect, useRef, useState } from 'react';
import { DEFAULT_MATCH_CONFIG, normalizeMatchConfig, validateMatchConfig } from '@volley/shared';
import type { MatchConfig, MatchRecord, Team } from '@volley/shared';
import { createMatch } from '../../match';
import { TeamLogo } from '../../../components/brand';

function TeamOption({ team, selected, onClick }: { team: Team; selected: boolean; onClick: () => void }) {
  return (
    <button className={selected ? 'team-option is-selected' : 'team-option'} onClick={onClick} type="button" aria-pressed={selected}>
      <TeamLogo team={team} />
      <span>{team.name}</span>
      <span className="select-indicator" aria-hidden="true">{selected ? '✓' : '+'}</span>
    </button>
  );
}

function ConfigChoice({ label, value, options, onChange }: { label: string; value: number; options: number[]; onChange: (value: number) => void }) {
  return (
    <div className="config-field">
      <label>{label}</label>
      <div className="config-options">
        {options.map((option) => (
          <button
            key={option}
            className={value === option ? 'is-active' : ''}
            type="button"
            aria-pressed={value === option}
            onClick={() => onChange(option)}
          >
            {option}
          </button>
        ))}
      </div>
    </div>
  );
}

export function SetupView({ teams, onCreated }: { teams: Team[]; onCreated: (match: MatchRecord) => void }) {
  const [teamAId, setTeamAId] = useState(teams[0]?.id ?? '');
  const [teamBId, setTeamBId] = useState(teams[1]?.id ?? '');
  const [config, setConfig] = useState<MatchConfig>(DEFAULT_MATCH_CONFIG);
  const [configOpen, setConfigOpen] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const configDialogRef = useRef<HTMLDialogElement>(null);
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

  useEffect(() => {
    const dialog = configDialogRef.current;
    if (!dialog) return;
    if (configOpen && !dialog.open) {
      dialog.showModal();
    } else if (!configOpen && dialog.open) {
      dialog.close();
    }
  }, [configOpen]);

  const openConfig = () => setConfigOpen(true);
  const closeConfig = () => {
    const dialog = configDialogRef.current;
    if (dialog?.open) dialog.close();
    setConfigOpen(false);
  };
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
        <p>Choose the two squads, tune the rules, and send a clean live feed to the screen.</p>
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
                  onClick={() => {
                    setTeamAId(team.id);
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
                  }}
                />
              ))}
            </div>
          </div>
        </div>

        <button
          ref={configTriggerRef}
          type="button"
          className="config-trigger"
          aria-haspopup="dialog"
          onClick={openConfig}
        >
          <span className="config-trigger__label">MATCH RULES</span>
          <span className="config-trigger__action">CONFIGURE RULES</span>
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
          <div className="config-summary">
            FIRST TO {config.pointsToWin} <span aria-hidden="true">•</span> FINAL SET {config.finalSetPoints} <span aria-hidden="true">•</span> BEST OF {config.bestOf} <span aria-hidden="true">•</span> WIN BY {config.winBy} <span aria-hidden="true">•</span> {config.timeoutsPerSet} TIMEOUTS
          </div>
        </div>

        {(error || configError) && <div className="error-banner" role="alert">{error || configError}</div>}
        {sameTeams && <div className="error-banner" role="alert">Choose two different teams</div>}
        <button className="primary-action" type="button" disabled={busy || !teamA || !teamB || sameTeams || Boolean(configError)} onClick={create}>
          {busy ? 'OPENING COURT…' : 'OPEN MATCH  →'}
        </button>

        <dialog
          ref={configDialogRef}
          className="config-dialog"
          role="dialog"
          aria-modal="true"
          aria-labelledby="config-dialog-title"
          onClose={handleConfigClosed}
          onClick={(event) => {
            if (event.target === configDialogRef.current) closeConfig();
          }}
        >
          <div className="config-dialog__panel">
            <div className="config-dialog__head">
              <div>
                <span className="eyebrow">MATCH RULES</span>
                <h3 id="config-dialog-title">Configure match rules</h3>
              </div>
              <button type="button" className="config-dialog__close" aria-label="Close match rules" onClick={closeConfig}>✕</button>
            </div>
            <p className="config-dialog__hint">Applies to this match only</p>
            <div className="config-grid">
              <ConfigChoice label="BEST OF" value={config.bestOf} options={[1, 3, 5]} onChange={(value) => updateConfig({ bestOf: value as MatchConfig['bestOf'] })} />
              <ConfigChoice label="POINTS TO WIN" value={config.pointsToWin} options={[15, 21, 25]} onChange={(value) => updateConfig({ pointsToWin: value })} />
              <ConfigChoice label="FINAL SET" value={config.finalSetPoints} options={[11, 15, 25]} onChange={(value) => updateConfig({ finalSetPoints: value })} />
              <ConfigChoice label="WIN BY" value={config.winBy} options={[1, 2]} onChange={(value) => updateConfig({ winBy: value })} />
              <ConfigChoice label="TIMEOUTS / SET" value={config.timeoutsPerSet} options={[0, 1, 2, 3]} onChange={(value) => updateConfig({ timeoutsPerSet: value })} />
            </div>
            {configError && <div className="error-banner" role="alert">{configError}</div>}
            <div className="config-dialog__actions">
              <button type="button" className="config-dialog__done" onClick={closeConfig}>SAVE RULES</button>
            </div>
          </div>
        </dialog>
      </section>
    </main>
  );
}
