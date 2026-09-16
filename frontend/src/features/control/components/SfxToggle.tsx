import { AppIcon } from '../../../components/ui/AppIcon';
import { unlockSounds } from '../../audio';
import { useSfxMuted } from '../../audio/hooks/useSfxMuted';

export function SfxToggle() {
  const [muted, , toggleMuted] = useSfxMuted();
  return (
    <button
      type="button"
      className={muted ? 'utility-button sfx-toggle is-active' : 'utility-button sfx-toggle'}
      aria-pressed={muted}
      aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
      title={muted ? 'Sound effects off — unmute' : 'Sound effects on — mute'}
      onClick={() => {
        unlockSounds();
        toggleMuted();
      }}
    >
      <AppIcon name={muted ? 'volume_off' : 'volume_up'} size={20} />
      <span>{muted ? 'SFX OFF' : 'SFX ON'}</span>
    </button>
  );
}
