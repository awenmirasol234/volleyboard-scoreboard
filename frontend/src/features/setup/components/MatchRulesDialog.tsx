import { useEffect, useRef } from 'react';
import type { MatchConfig } from '@volley/shared';
import { ConfigChoice } from './ConfigChoice';

export function MatchRulesDialog({
  open,
  config,
  configError,
  onChange,
  onClose,
  onClosed,
}: {
  open: boolean;
  config: MatchConfig;
  configError: string;
  onChange: (patch: Partial<MatchConfig>) => void;
  onClose: () => void;
  onClosed: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      className="config-dialog"
      role="dialog"
      aria-modal="true"
      aria-labelledby="config-dialog-title"
      onClose={onClosed}
      onClick={(event) => {
        if (event.target === dialogRef.current) onClose();
      }}
    >
      <div className="config-dialog__panel">
        <div className="config-dialog__head">
          <div>
            <span className="eyebrow">MATCH RULES</span>
            <h3 id="config-dialog-title">Configure match rules</h3>
          </div>
          <button type="button" className="config-dialog__close" aria-label="Close match rules" onClick={onClose}>✕</button>
        </div>
        <p className="config-dialog__hint">Applies to this match only</p>
        <div className="config-grid">
          <ConfigChoice label="MATCH FORMAT" value={config.bestOf} options={[3, 5]} onChange={(value) => onChange({ bestOf: value as 3 | 5 })} />
          <ConfigChoice label="SCORING SYSTEM" value={config.scoringSystem ?? 'standard'} options={['standard', 'slide2']} labels={{ standard: 'Standard', slide2: 'Slide 2' }} onChange={(value) => onChange({ scoringSystem: value as 'standard' | 'slide2' })} />
          <div className="config-field">
            <label>FORMAT DETAIL</label>
            <p className="config-dialog__hint">{config.bestOf === 3 ? 'Best of 3 · first to 2 sets' : 'Best of 5 · first to 3 sets'}</p>
          </div>
          <div className="config-field">
            <label>SET TARGETS</label>
            <p className="config-dialog__hint">{config.bestOf === 3 ? 'Sets 1–3: 25' : 'Sets 1–4: 25 · Set 5: 15'}</p>
          </div>
          <div className="config-field">
            <label>WIN BY</label>
            <p className="config-dialog__hint">{config.bestOf === 3 || config.scoringSystem === 'slide2' ? '2 points' : '3 points'}</p>
          </div>
          <ConfigChoice label="TIMEOUTS / SET" value={config.timeoutsPerSet} options={[0, 1, 2, 3]} onChange={(value) => onChange({ timeoutsPerSet: value })} />
        </div>
        {configError && <div className="error-banner" role="alert">{configError}</div>}
        <div className="config-dialog__actions">
          <button type="button" className="config-dialog__done" onClick={onClose}>SAVE RULES</button>
        </div>
      </div>
    </dialog>
  );
}
