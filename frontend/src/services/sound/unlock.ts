let unlocked = false;
let unlockListenersAttached = false;

export function isUnlocked(): boolean {
  return unlocked;
}

export function unlockSounds(): void {
  unlocked = true;
}

export function attachUnlockListeners(): void {
  if (unlockListenersAttached || typeof window === 'undefined') return;
  unlockListenersAttached = true;
  const handler = () => {
    unlocked = true;
    window.removeEventListener('click', handler);
    window.removeEventListener('keydown', handler);
    window.removeEventListener('touchstart', handler);
    document.removeEventListener('click', handler);
  };
  window.addEventListener('click', handler, { once: true } as AddEventListenerOptions);
  window.addEventListener('keydown', handler, { once: true } as AddEventListenerOptions);
  window.addEventListener('touchstart', handler, { once: true, passive: true } as AddEventListenerOptions);
  document.addEventListener('click', handler, { once: true } as AddEventListenerOptions);
}

attachUnlockListeners();
