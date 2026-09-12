import { useEffect, useState } from 'react';

/** Total time the curtain takes to open and clear out of the way. */
const OPEN_DURATION_MS = 1500;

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
 * Purely event branding: the emblem shows the DaugSaulog logos, the volleyball
 * motif and the DaugSaulog 2026 title. It intentionally carries no per-match
 * team data.
 */
export function CurtainIntro() {
  const [hidden, setHidden] = useState(prefersReducedMotion);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (hidden) return;
    const frame = window.requestAnimationFrame(() => setOpen(true));
    const timer = window.setTimeout(() => setHidden(true), OPEN_DURATION_MS + 150);
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(timer);
    };
  }, [hidden]);

  if (hidden) return null;

  return (
    <div className={'tv-curtain' + (open ? ' is-open' : '')} aria-hidden="true">
      <div className="tv-curtain__panel tv-curtain__panel--left" />
      <div className="tv-curtain__panel tv-curtain__panel--right" />
      <div className="tv-curtain__emblem">
        <svg className="tv-curtain__ball" viewBox="0 0 48 48" focusable="false" aria-hidden="true">
          <circle cx="24" cy="24" r="21" />
          <path d="M24 3c7.5 8.5 9.5 21 5.5 34.5" />
          <path d="M45 24c-10.5 2.5-19.5 9-24.5 18" />
          <path d="M3 24c10.5-2.5 19.5-9 24.5-18" />
        </svg>
        <div className="tv-event-brand tv-event-brand--with-logos">
          <img src="/logos/ctu.png" alt="CTU logo" className="tv-header-logo" />
          <div className="tv-curtain__title"><strong>DaugSaulog</strong><em>2026</em></div>
          <img src="/logos/daugsaulog.png" alt="DaugSaulog 2026 logo" className="tv-header-logo" />
        </div>
        <span className="tv-curtain__rule" />
      </div>
    </div>
  );
}
