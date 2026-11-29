import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { PrefsProvider } from './prefs.jsx';
import '../styles.css';

export function boot(Page, { audio = false } = {}) {
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <PrefsProvider audio={audio}>
        <Page />
      </PrefsProvider>
    </StrictMode>
  );

  // Offline support: the service worker keeps a copy of the 404 receiver so a
  // lost visitor still gets the page (and a way home) with no network.
  if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    });
  }
}
