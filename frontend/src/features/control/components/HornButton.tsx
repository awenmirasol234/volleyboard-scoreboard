import { useCallback, useEffect, useRef, useState } from 'react';
import { startHorn, stopHorn, unlockSounds } from '../../audio';
import { AppIcon } from '../../../components/ui/AppIcon';

export function HornButton() {
  const [holding, setHolding] = useState(false);
  const holdingRef = useRef(false);
  const start = useCallback(() => {
    unlockSounds();
    if (holdingRef.current) return;
    holdingRef.current = true;
    setHolding(true);
    startHorn();
  }, []);
  const stop = useCallback(() => {
    if (!holdingRef.current) return;
    holdingRef.current = false;
    setHolding(false);
    stopHorn();
  }, []);
  useEffect(() => {
    if (!holding) return;
    window.addEventListener('pointerup', stop);
    window.addEventListener('pointercancel', stop);
    return () => {
      window.removeEventListener('pointerup', stop);
      window.removeEventListener('pointercancel', stop);
    };
  }, [holding, stop]);
  useEffect(() => () => {
    stopHorn();
  }, []);
  return (
    <button
      type="button"
      className={holding ? 'utility-button horn-button is-active' : 'utility-button horn-button'}
      aria-label="Hold for horn"
      aria-pressed={holding}
      onPointerDown={start}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onLostPointerCapture={stop}
      onTouchEnd={stop}
      onBlur={stop}
      onKeyDown={(event) => {
        if ((event.key === ' ' || event.key === 'Enter') && !event.repeat) {
          event.preventDefault();
          start();
        }
      }}
      onKeyUp={(event) => {
        if (event.key === ' ' || event.key === 'Enter') {
          event.preventDefault();
          stop();
        }
      }}
      onContextMenu={(event) => {
        event.preventDefault();
      }}
    >
      <AppIcon name="campaign" size={20} />
      <span>HORN</span>
    </button>
  );
}
