import { useEffect, useRef, useState } from 'react';
import { play } from '../../../services/sound';


const OPEN_DURATION_MS = 1500;

const HOLD_DURATION_MS = 2000;

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}













export function CurtainIntro() {
  const [hidden, setHidden] = useState(prefersReducedMotion);
  const [open, setOpen] = useState(false);
  const openPlayedRef = useRef(false);
  const closePlayedRef = useRef(false);

  useEffect(() => {
    if (hidden) return;
    const openTimer = window.setTimeout(() => {
      if (openPlayedRef.current) return;
      openPlayedRef.current = true;
      setOpen(true);
      play('curtain-open');
    }, HOLD_DURATION_MS);
    const hideTimer = window.setTimeout(
      () => {
        if (closePlayedRef.current) return;
        closePlayedRef.current = true;
        play('curtain-close');
        setHidden(true);
      },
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
          src="/logos/events/daugsaulog.png"
          alt="Daug-Saulog 2026 logo"
          className="tv-curtain__logo-main"
        />
        <div className="tv-curtain__title"><strong>Daug-Saulog</strong><em>2026</em></div>
        <span className="tv-curtain__rule" />
      </div>
    </div>
  );
}
