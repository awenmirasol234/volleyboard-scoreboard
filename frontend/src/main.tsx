import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/index.css';
import { initTheme } from './features/theme/services/storage';
import { App } from './app/App';

initTheme();

createRoot(document.getElementById('root')!).render(
  <StrictMode><App /></StrictMode>,
);
