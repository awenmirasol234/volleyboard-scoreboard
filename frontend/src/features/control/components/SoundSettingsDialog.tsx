import { useEffect, useRef, useState } from 'react';
import type { SoundEffectConfig, SoundId } from '@volley/shared';
import { fetchSoundConfig, play, resetSound, setSoundEnabled, SOUND_LABELS, startHorn, stopHorn, unlockSounds, uploadSound } from '../../audio';
import { AppIcon } from '../../../components/ui/AppIcon';

export function SoundSettingsDialog({ open, onClose, onClosed }: { open: boolean; onClose: () => void; onClosed: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const previewTimer = useRef<number | null>(null);
  const [sounds, setSounds] = useState<SoundEffectConfig[]>([]);
  const [busyId, setBusyId] = useState<SoundId | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      setError('');
      void fetchSoundConfig().then(setSounds).catch((e) => setError(e instanceof Error ? e.message : 'Unable to load sound settings'));
    } else if (!open && dialog.open) dialog.close();
  }, [open]);

  const close = () => {
    if (previewTimer.current !== null) {
      window.clearTimeout(previewTimer.current);
      previewTimer.current = null;
    }
    stopHorn();
    if (dialogRef.current?.open) dialogRef.current.close();
    onClose();
  };

  const preview = (sound: SoundEffectConfig) => {
    unlockSounds();
    if (sound.id === 'horn') {
      startHorn();
      if (previewTimer.current !== null) window.clearTimeout(previewTimer.current);
      previewTimer.current = window.setTimeout(() => {
        stopHorn();
        previewTimer.current = null;
      }, 800);
      return;
    }
    play(sound.id);
  };

  useEffect(() => () => {
    if (previewTimer.current !== null) window.clearTimeout(previewTimer.current);
    stopHorn();
  }, []);

  const run = async (id: SoundId, action: () => Promise<SoundEffectConfig[]>) => {
    setBusyId(id);
    setError('');
    setNotice('');
    try {
      setSounds(await action());
      setNotice('Sound settings saved');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Sound action failed');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <dialog ref={dialogRef} className="config-dialog sound-dialog" role="dialog" aria-modal="true" aria-labelledby="sound-settings-title" onClose={onClosed} onClick={(event) => { if (event.target === dialogRef.current) close(); }}>
      <div className="config-dialog__panel">
        <div className="config-dialog__head">
          <div><span className="eyebrow">AUDIO</span><h3 id="sound-settings-title">Sound settings</h3></div>
          <button type="button" className="config-dialog__close" aria-label="Close sound settings" onClick={close}>×</button>
        </div>
        <p className="config-dialog__hint">Choose the sound used for each match event.</p>
        <div className="sound-settings-list">
          {sounds.map((sound) => {
            const busy = busyId === sound.id;
            return (
              <div className="sound-setting-row" key={sound.id}>
                <div className="sound-setting-copy"><div className="sound-setting-title"><span className="sound-setting-status" aria-hidden="true"><AppIcon name={sound.enabled ? 'volume_down' : 'no_sound'} size={18} /></span><strong>{SOUND_LABELS[sound.id]}</strong></div><span>{sound.originalName ?? 'Default sound'}</span></div>
                <div className="sound-setting-actions">
                  <button type="button" className="sound-setting-button" onClick={() => { preview(sound); }} disabled={busy || !sound.enabled}><AppIcon name="play_arrow" size={16} /><span>PREVIEW</span></button>
                  <label className="sound-setting-button sound-setting-upload"><AppIcon name="add" size={16} /><span>{busy ? 'SAVING…' : 'UPLOAD'}</span><input type="file" accept="audio/mpeg,audio/wav,audio/ogg" disabled={busy} onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ''; if (file) void run(sound.id, () => uploadSound(sound.id, file)); }} /></label>
                  {sound.originalName && <button type="button" className="sound-setting-button sound-setting-button--danger" onClick={() => void run(sound.id, () => resetSound(sound.id))} disabled={busy}>RESET</button>}
                  <button type="button" className={'sound-setting-toggle ' + (sound.enabled ? 'is-enabled' : '')} aria-pressed={sound.enabled} onClick={() => void run(sound.id, () => setSoundEnabled(sound.id, !sound.enabled))} disabled={busy}><AppIcon name={sound.enabled ? 'volume_up' : 'volume_off'} size={16} /><span>{sound.enabled ? 'ON' : 'OFF'}</span></button>
                </div>
              </div>
            );
          })}
        </div>
        {(error || notice) && <p className={error ? 'sound-settings-message is-error' : 'sound-settings-message'} role={error ? 'alert' : 'status'}>{error || notice}</p>}
        <div className="config-dialog__actions"><button type="button" className="config-dialog__done" onClick={close}>DONE</button></div>
      </div>
    </dialog>
  );
}
