import { useEffect, useState } from 'react';
import { LANGS } from './i18n.js';
import { usePrefs } from './prefs.jsx';
import { getStamps, onStamp } from './stamps.js';
import Noise from '../components/reactbits/Noise.jsx';

const canGoBack = () => {
  try {
    return window.history.length > 1 && document.referrer && new URL(document.referrer).origin === location.origin;
  } catch {
    return false;
  }
};

export default function Shell({ children, showSound = false }) {
  const { t, lang, setLang, calm, toggleCalm, sound, live, toggleSound, phosphor, togglePhosphor, announcement } = usePrefs();
  const [konami, setKonami] = useState(() => getStamps().has('konami'));
  useEffect(() => onStamp(id => id === 'konami' && setKonami(true)), []);
  const [back, setBack] = useState(false);
  useEffect(() => setBack(canGoBack()), []);
  // texture is decoration: start it only once the page has painted and gone idle
  const [noiseReady, setNoiseReady] = useState(false);
  useEffect(() => {
    // phones get the static CSS grain only: the animated texture costs too much CPU there
    if (!window.matchMedia?.('(pointer: fine)').matches) return;
    const idle = window.requestIdleCallback || (cb => setTimeout(cb, 1200));
    const cancel = window.cancelIdleCallback || clearTimeout;
    const id = idle(() => setNoiseReady(true), { timeout: 2500 });
    return () => cancel(id);
  }, []);

  return (
    <>
      <a className="skip" href="#main">
        {t.skip}
      </a>
      {!calm && noiseReady && <Noise opacity={0.07} fps={18} scanlines={0.25} dust={0.15} fixed blendMode="screen" />}

      <header className="topbar">
        <a className="brand" href="/">
          <span className="brand__mark" aria-hidden="true">
            ◐
          </span>
          <span className="brand__text">
            <span className="brand__name">{t.station}</span>
            <span className="brand__call">{t.callsign}</span>
          </span>
          <span className="sr-only"> — {t.homeHint}</span>
        </a>

        <div className="controls">
          <div className="langs" role="group" aria-label={t.language}>
            {LANGS.map(l => (
              <button
                key={l.code}
                type="button"
                className="chip"
                lang={l.code}
                aria-pressed={lang === l.code}
                aria-label={`${l.label} · ${l.name}`}
                onClick={() => setLang(l.code)}
              >
                {l.label}
              </button>
            ))}
          </div>
          {showSound && (
            <button type="button" className="chip chip--sound" aria-pressed={sound} onClick={toggleSound}>
              <span aria-hidden="true">{sound ? '🔊' : '🔇'}</span> {t.sound}: {sound ? t.on : t.off}
              {sound && !live && <span className="chip__hint"> · {t.soundArmed}</span>}
            </button>
          )}
          {(konami || phosphor) && (
            <button type="button" className="chip" aria-pressed={phosphor} onClick={togglePhosphor}>
              {t.phosphor}: {phosphor ? t.on : t.off}
            </button>
          )}
          <button type="button" className="chip" aria-pressed={calm} onClick={toggleCalm}>
            {t.calm}: {calm ? t.on : t.off}
          </button>
        </div>
      </header>

      <nav className="homebar" aria-label={t.wayHome}>
        <a className="btn btn--home" href="/">
          <span aria-hidden="true">⌂</span> {t.home}
        </a>
        {back && (
          <button type="button" className="btn btn--ghost" onClick={() => history.back()}>
            <span aria-hidden="true">←</span> {t.back}
          </button>
        )}
      </nav>

      <main id="main" tabIndex={-1}>
        {children}
      </main>

      <footer className="footer">
        <nav aria-label={t.nav}>
          <a href="/">{t.navHome}</a> · <a href="/weather/moon">{t.navMoon}</a> · <a href="/about">{t.navAbout}</a>
        </nav>
        <p>{t.footer}</p>
      </footer>

      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>
    </>
  );
}
