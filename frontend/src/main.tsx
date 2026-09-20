import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/index.css';
import { initTheme } from './features/theme/services/storage';
import { App } from './app/App';
import { loadSoundConfig } from './features/audio';
import { preloadInitialResources } from './infrastructure/assets/resource-preloader';

initTheme();

const PRELOAD_GATE_TIMEOUT_MS = 3000;

async function bootstrap(): Promise<void> {
  const preload = Promise.allSettled([
    preloadInitialResources(),
    loadSoundConfig(),
  ]);
  await Promise.race([
    preload,
    new Promise<void>((resolve) => window.setTimeout(resolve, PRELOAD_GATE_TIMEOUT_MS)),
  ]);
  createRoot(document.getElementById('root')!).render(
    <StrictMode><App /></StrictMode>,
  );
}

void bootstrap();
