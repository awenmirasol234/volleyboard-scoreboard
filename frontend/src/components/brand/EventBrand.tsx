export function EventBrand({ sportLabel }: { sportLabel?: string }) {
  return (
    <div className="tv-event-brand tv-event-brand--with-logos">
      <img src="/logos/events/ctu.png" alt="CTU logo" className="tv-header-logo" />
      <div className="tv-event-brand-copy">
        {sportLabel && <span className="tv-event-brand-sport">{sportLabel}</span>}
        <div><strong style={{ color: 'var(--arena-text)' }}>Daug-Saulog</strong><em style={{ color: 'var(--accent-strong)' }}>2026</em></div>
      </div>
      <img src="/logos/events/daugsaulog.png" alt="Daug-Saulog 2026 logo" className="tv-header-logo" />
    </div>
  );
}
