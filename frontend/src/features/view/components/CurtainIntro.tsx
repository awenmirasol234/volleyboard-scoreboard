import { useEffect, useState } from 'react';

/** Total time the curtain takes to open and clear out of the way. */
const OPEN_DURATION_MS = 1500;

const HOLD_DURATION_MS = 2000;

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Theatrical curtain reveal for the TV display.
 *
 * Plays on mount and replays whenever the parent remounts it with a new key.
 * ViewDisplay keys it on the active match id, so a newly created match replays
 * the reveal while score updates on the same match do not. The overlay is
 * purely decorative: aria-hidden and pointer-events: none so it can never
 * block the fullscreen button or other TV UI.
 *
 * Purely event branding: the emblem shows the DaugSaulog logo above the
 * DaugSaulog 2026 title. It intentionally carries no per-match team data.
 */
export function CurtainIntro() {
  const [hidden, setHidden] = useState(prefersReducedMotion);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (hidden) return;
    const openTimer = window.setTimeout(() => setOpen(true), HOLD_DURATION_MS);
    const hideTimer = window.setTimeout(
      () => setHidden(true),
      HOLD_DURATION_MS + OPEN_DURATION_MS + 150,
    );
    return () => {
      window.clearTimeout(openTimer);
      window.clearTimeout(hideTimer);
    };
  }, [hidden]);

  if (hidden) return null;

  return (
    <div className={'tv-curtain' + (open ? ' is-open' : '')} aria-hidden="true">
      <div className="tv-curtain__panel tv-curtain__panel--left" />
      <div className="tv-curtain__panel tv-curtain__panel--right" />
      <div className="tv-curtain__emblem">
        <img
          src="/logos/daugsaulog.png"
          alt="DaugSaulog 2026 logo"
          className="tv-curtain__logo-main"
        />
        <div className="tv-curtain__title"><strong>DaugSaulog</strong><em>2026</em></div>
        <span className="tv-curtain__rule" />
      </div>
    </div>
  );
}
