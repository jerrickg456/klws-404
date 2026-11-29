import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { STRINGS } from './i18n.js';
import { radio } from './audio.js';
import { store } from './store.js';

export { store };

const detectLang = () => {
  const saved = store.get('lang', null);
  if (saved && STRINGS[saved]) return saved;
  const nav = (navigator.language || 'en').slice(0, 2);
  return STRINGS[nav] ? nav : 'en';
};

const mq = () => window.matchMedia?.('(prefers-reduced-motion: reduce)');

// Keys that move around the page without meaning "I'm here, make noise".
const QUIET_KEYS = new Set(['Tab', 'Shift', 'Escape', 'Alt', 'Control', 'Meta', 'CapsLock']);

const PrefsContext = createContext(null);

export function PrefsProvider({ children, audio = false }) {
  const [lang, setLangState] = useState(detectLang);
  const [osReduced, setOsReduced] = useState(() => mq()?.matches ?? false);
  const [calmChoice, setCalmChoice] = useState(() => store.get('calm', null)); // null = follow OS
  // Sound is ON by default but stays silent until the visitor's first click,
  // tap or key press (house rule: silent until clicked; browsers agree).
  const [sound, setSound] = useState(() => store.get('sound', true));
  const [live, setLive] = useState(false);
  const [phosphor, setPhosphor] = useState(() => store.get('phosphor', false));
  const [announcement, setAnnouncement] = useState('');

  useEffect(() => {
    const m = mq();
    if (!m) return;
    const on = e => setOsReduced(e.matches);
    m.addEventListener?.('change', on);
    return () => m.removeEventListener?.('change', on);
  }, []);

  const calm = calmChoice ?? osReduced;
  const t = STRINGS[lang];

  useEffect(() => {
    const el = document.documentElement;
    el.lang = lang;
    el.dataset.calm = calm ? 'true' : 'false';
    el.dataset.theme = phosphor ? 'phosphor' : 'station';
  }, [lang, calm, phosphor]);

  // Arm: the first real gesture on the page starts the receiver's audio.
  useEffect(() => {
    if (!audio || !sound || live) return;
    const go = e => {
      if (e.type === 'keydown' && QUIET_KEYS.has(e.key)) return;
      radio.start().then(() => setLive(radio.running));
    };
    window.addEventListener('pointerdown', go, { once: false, capture: true });
    window.addEventListener('keydown', go, { capture: true });
    return () => {
      window.removeEventListener('pointerdown', go, { capture: true });
      window.removeEventListener('keydown', go, { capture: true });
    };
  }, [audio, sound, live]);

  const setLang = useCallback(l => {
    setLangState(l);
    store.set('lang', l);
  }, []);

  const toggleCalm = useCallback(() => {
    setCalmChoice(prev => {
      const next = !(prev ?? osReduced);
      store.set('calm', next);
      return next;
    });
  }, [osReduced]);

  const togglePhosphor = useCallback(() => {
    setPhosphor(p => {
      store.set('phosphor', !p);
      return !p;
    });
  }, []);

  const announce = useCallback(msg => {
    // clear then set so repeated identical messages are still read
    setAnnouncement('');
    requestAnimationFrame(() => setAnnouncement(msg));
  }, []);

  const toggleSound = useCallback(async () => {
    const next = !sound;
    setSound(next);
    store.set('sound', next);
    if (next) {
      await radio.start();
      setLive(radio.running);
    } else {
      radio.stop();
      setLive(false);
    }
    announce(next ? t.soundOnMsg : t.soundOffMsg);
  }, [sound, t, announce]);

  const value = useMemo(
    () => ({ lang, setLang, t, calm, toggleCalm, sound, live, toggleSound, phosphor, togglePhosphor, announce, announcement }),
    [lang, setLang, t, calm, toggleCalm, sound, live, toggleSound, phosphor, togglePhosphor, announce, announcement]
  );
  return <PrefsContext.Provider value={value}>{children}</PrefsContext.Provider>;
}

export const usePrefs = () => useContext(PrefsContext);
