import { useEffect, useState } from 'react';
import type { Team } from '@volley/shared';

/** Total time the curtain takes to open and clear out of the way. */
const OPEN_DURATION_MS = 1500;

/** The two sides revealed on the curtain emblem for a freshly opened match. */
export interface CurtainMatchup {
  left: Team;
  right: Team;
}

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
 * When a `matchup` is supplied the center emblem reveals the two sides (names
 * always, logos when available) above the DaugSaulog 2026 branding. Without
 * one it falls back to the generic waiting emblem.
 */
export function CurtainIntro({ matchup }: { matchup?: CurtainMatchup | null }) {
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
        {matchup && (
          <div className="tv-curtain__matchup">
            <div className="tv-curtain__team">
              {matchup.left.logo && <img className="tv-curtain__logo" src={matchup.left.logo} alt="" />}
              <span className="tv-curtain__team-name">{matchup.left.name}</span>
            </div>
            <span className="tv-curtain__vs">VS</span>
            <div className="tv-curtain__team tv-curtain__team--right">
              {matchup.right.logo && <img className="tv-curtain__logo" src={matchup.right.logo} alt="" />}
              <span className="tv-curtain__team-name">{matchup.right.name}</span>
            </div>
          </div>
        )}
        <div className="tv-curtain__title"><strong>DaugSaulog</strong><em>2026</em></div>
        <span className="tv-curtain__rule" />
      </div>
    </div>
  );
}
