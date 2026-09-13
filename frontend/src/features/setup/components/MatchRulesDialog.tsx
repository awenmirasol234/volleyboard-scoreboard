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
          <ConfigChoice label="BEST OF" value={config.bestOf} options={[1, 3, 5]} onChange={(value) => onChange({ bestOf: value as MatchConfig['bestOf'] })} />
          <ConfigChoice label="POINTS TO WIN" value={config.pointsToWin} options={[15, 21, 25]} onChange={(value) => onChange({ pointsToWin: value })} />
          <ConfigChoice label="FINAL SET" value={config.finalSetPoints} options={[11, 15, 25]} onChange={(value) => onChange({ finalSetPoints: value })} />
          <ConfigChoice label="WIN BY" value={config.winBy} options={[1, 2]} onChange={(value) => onChange({ winBy: value })} />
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
