import type { RefObject } from 'react';
import type { Team } from '@volley/shared';
import { AppIcon } from '../../../components/ui/AppIcon';

export function TeamActionsDialog({
  dialogRef,
  team,
  score,
  disabled,
  timeoutDisabled,
  onRemove,
  onTimeout,
  onWin,
  showWin,
  winDisabled,
  onClose,
  onClosed,
}: {
  dialogRef: RefObject<HTMLDialogElement | null>;
  team: Team;
  score: number;
  disabled: boolean;
  timeoutDisabled: boolean;
  onRemove: () => void;
  onTimeout: () => void;
  onWin?: () => void;
  showWin: boolean;
  winDisabled: boolean;
  onClose: () => void;
  onClosed: () => void;
}) {
  return (
    <dialog
      ref={dialogRef}
      className="config-dialog team-actions-dialog"
      role="dialog"
      aria-modal="true"
      aria-labelledby={`team-actions-title-${team.id}`}
      onClose={onClosed}
      onClick={(event) => {
        if (event.target === dialogRef.current) onClose();
      }}
    >
      <div className="config-dialog__panel">
        <div className="config-dialog__head">
          <div>
            <span className="eyebrow">TEAM ACTIONS</span>
            <h3 id={`team-actions-title-${team.id}`}>{team.name}</h3>
          </div>
          <button type="button" className="config-dialog__close" aria-label={'Close ' + team.name + ' actions'} onClick={onClose}>×</button>
        </div>
        <p className="config-dialog__hint">Score corrections and match controls</p>
        <div className="team-actions-menu">
          <button type="button" className="team-actions-menu__button" onClick={() => { onRemove(); onClose(); }} disabled={disabled || score === 0}><AppIcon name="remove" size={18} /><span>REMOVE POINT</span></button>
          <button type="button" className="team-actions-menu__button" onClick={() => { onTimeout(); onClose(); }} disabled={timeoutDisabled}><AppIcon name="timer" size={18} /><span>CALL TIMEOUT</span></button>
          {showWin && onWin && <button type="button" className="team-actions-menu__button team-actions-menu__button--warning" onClick={() => { onWin(); onClose(); }} disabled={winDisabled}><AppIcon name="trophy" size={18} /><span>WIN MATCH</span></button>}
        </div>
      </div>
    </dialog>
  );
}
