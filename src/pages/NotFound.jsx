import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Shell from '../shared/Shell.jsx';
import Safe from '../shared/Safe.jsx';
import { usePrefs, store } from '../shared/prefs.jsx';
import { fill } from '../shared/i18n.js';
import { ROUTES, suggest, searchRoutes, echoFrequency, normalizePath } from '../shared/routes.js';
import { radio } from '../shared/audio.js';
import { award } from '../shared/stamps.js';
import FuzzyText from '../components/reactbits/FuzzyText/FuzzyText.jsx';
import DecryptedText from '../components/reactbits/DecryptedText/DecryptedText.jsx';
import NightShiftCard from '../games/NightShiftCard.jsx';
import MorseDesk from '../games/MorseDesk.jsx';
import { Stamps, StampToast, Moon, realMoonPhase, oddPath } from './Extras.jsx';

// ---------- visit memory (runs once per page load, outside React) ----------
const PATH = normalizePath(location.pathname);
const DISPLAY_PATH = (() => {
  try {
    return decodeURIComponent(location.pathname);
  } catch {
    return location.pathname;
  }
})();
const VISIT = (() => {
  const n = store.get('visits', 0) + 1;
  store.set('visits', n);
  const lost = store.get('lost', []).filter(p => p !== DISPLAY_PATH);
  store.set('lost', [DISPLAY_PATH, ...lost].slice(0, 6));
  return { n, lostBefore: lost.slice(0, 5), lastFreq: store.get('lastFreq', null) };
})();

const MIN = 38.0;
const MAX = 42.0;
const BULLETIN = 40.4;
const NUMBERS = 38.6;
const LULLABY = 41.7; // only marked on the dial after a full moon
const ECHO = echoFrequency(PATH);
const SOS = '...---...';
const KONAMI = ['arrowup', 'arrowup', 'arrowdown', 'arrowdown', 'arrowleft', 'arrowright', 'arrowleft', 'arrowright', 'b', 'a'];
const NIGHT = new Date().getHours() < 5; // the operator's shift: midnight to five
const round = f => Math.round(f * 10) / 10;

const STATIONS = [
  { id: 'bulletin', f: BULLETIN },
  { id: 'echo', f: ECHO },
  { id: 'numbers', f: NUMBERS },
  { id: 'lullaby', f: LULLABY, hidden: true }
];

// "Hush, Little Baby", slowly — for satellites
const LULLABY_TUNE = [
  [392, 1], [523, 1], [523, 1], [587, 1], [659, 1], [659, 1], [587, 1], [523, 2],
  [0, 1], [440, 1], [494, 1], [523, 1], [494, 1], [440, 1], [392, 3]
];

// for curious developers (a console.log, not an error)
console.log(
  '%c KLWS 40.4 FM %c Night operator here. You found the panel. Say hello: klws.hello()',
  'background:#ff5c61;color:#12090c;font-weight:bold;padding:2px 6px',
  'color:#9dff7a'
);

const nearest = f =>
  STATIONS.reduce(
    (best, s) => {
      const d = Math.abs(f - s.f);
      return d < best.d ? { s, d } : best;
    },
    { s: null, d: Infinity }
  );

const strengthAt = f => {
  const { d } = nearest(f);
  return Math.max(0, 1 - d / 0.35);
};

// seeded garble so the static only changes when the dial moves
const GLYPHS = '░▒▓█▌▐■□▪~≈#%*+/\\|:;.';
const garble = (text, strength, seed) => {
  let x = Math.floor(seed * 1000) + 7;
  const rnd = () => ((x = (x * 9301 + 49297) % 233280) / 233280);
  return Array.from(text)
    .map(ch => (ch === ' ' ? ' ' : rnd() < strength * 0.9 ? ch : GLYPHS[Math.floor(rnd() * GLYPHS.length)]))
    .join('');
};

// ---------------------------------------------------------------------------

function Hero({ strength, locked, calm, t, moonPhase, onMoon, whisper }) {
  const title = VISIT.n >= 3 ? t.title3 : VISIT.n === 2 ? t.title2 : t.title1;
  const note = oddPath(PATH, t);
  return (
    <section className="hero hero--404" aria-labelledby="hero-title">
      <Moon t={t} phase={moonPhase} onTurn={onMoon} />
      <p className="eyebrow">
        <span className="rec" aria-hidden="true" /> {t.offAir}
      </p>
      {NIGHT && <p className="eyebrow eyebrow--live">{t.nightLive}</p>}
      <div className="hero__404" aria-hidden="true">
        {calm ? (
          <span className="static404">404</span>
        ) : (
          <FuzzyText
            fontSize="clamp(6.5rem, 30vw, 13rem)"
            fontWeight={900}
            fontFamily='"Courier New", ui-monospace, monospace'
            color="#f1e6d6"
            baseIntensity={locked ? 0.015 : 0.05 + 0.4 * (1 - strength)}
            hoverIntensity={0.55}
            fuzzRange={26}
            fps={30}
            colorSplit={locked ? 0 : 0.6}
          >
            404
          </FuzzyText>
        )}
      </div>
      <h1 id="hero-title" className="hero__title">
        {title}
      </h1>
      <p className="hero__explain">
        {t.explainA} <code className="path">{DISPLAY_PATH}</code> {t.explainB}
      </p>
      {note && (
        <p className="station-note">
          <strong>{t.stationNote}:</strong> {note}
        </p>
      )}
      {VISIT.n > 1 && <p className="visits">{fill(t.visitCount, { n: VISIT.n })}</p>}
      {whisper && <p className="whisper">{t.whisper}</p>}
    </section>
  );
}

function WayHome({ t, onSecret }) {
  const guess = useMemo(() => suggest(PATH), []);
  const [q, setQ] = useState('');
  const [results, setResults] = useState(null);

  const submit = e => {
    e.preventDefault();
    if (q.trim().toLowerCase() === 'sos') onSecret();
    setResults(searchRoutes(q, t));
  };

  return (
    <section className="card wayhome" aria-labelledby="wayhome-title">
      <h2 id="wayhome-title">{t.wayHome}</h2>
      {guess && (
        <p className="guess">
          {t.didYouMean}{' '}
          <a href={guess.path}>
            <code>{guess.path}</code> — {t[guess.key]}
          </a>
          ?
        </p>
      )}
      <h3 className="minihead">{t.allPages}</h3>
      <ul className="routes">
        {ROUTES.map(r => (
          <li key={r.path}>
            <a href={r.path}>
              <code>{r.path}</code> <span>{t[r.key]}</span>
            </a>
          </li>
        ))}
      </ul>
      <form className="search" role="search" onSubmit={submit}>
        <label htmlFor="q">{t.search}</label>
        <div className="search__row">
          <input id="q" type="search" value={q} onChange={e => setQ(e.target.value)} placeholder={t.searchPlaceholder} autoComplete="off" />
          <button type="submit" className="btn">
            {t.searchGo}
          </button>
        </div>
      </form>
      {results && (
        <div className="search__results" role="status">
          {results.length ? (
            <>
              <span className="sr-only">{t.searchResults}: </span>
              <ul className="routes">
                {results.map(r => (
                  <li key={r.path}>
                    <a href={r.path}>
                      <code>{r.path}</code> <span>{t[r.key]}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p>{t.searchNone}</p>
          )}
        </div>
      )}
    </section>
  );
}

function Scale({ freq, t, showLullaby }) {
  const ticks = [];
  for (let i = 0; i <= (MAX - MIN) * 10; i++) {
    const f = round(MIN + i / 10);
    const major = i % 5 === 0;
    ticks.push(
      <span key={i} className={`tick${major ? ' tick--major' : ''}${i % 10 === 0 ? ' tick--int' : ''}`} style={{ left: `${(i / ((MAX - MIN) * 10)) * 100}%` }}>
        {major && <span className="tick__label">{f.toFixed(1)}</span>}
      </span>
    );
  }
  const pos = f => `${((f - MIN) / (MAX - MIN)) * 100}%`;
  return (
    <div className="scale" aria-hidden="true">
      <span className="worn" style={{ left: pos(BULLETIN) }} title={t.worn} />
      {VISIT.n >= 3 && <span className="worn worn--echo" style={{ left: pos(ECHO) }} />}
      {showLullaby && (
        <span className="lullaby-mark" style={{ left: pos(LULLABY) }}>
          ♪
        </span>
      )}
      {ticks}
      <span className="needle" style={{ left: pos(freq) }} />
    </div>
  );
}

function Meter({ strength }) {
  const bars = Math.round(strength * 5);
  return (
    <span className="meter" aria-hidden="true">
      {[0, 1, 2, 3, 4].map(i => (
        <span key={i} className={i < bars ? 'on' : ''} style={{ height: `${30 + i * 17}%` }} />
      ))}
    </span>
  );
}

function Broadcast({ station, t, calm }) {
  const lines =
    station.id === 'bulletin'
      ? [...t.bulletin, ...(VISIT.n >= 3 ? [t.ps] : [])]
      : station.id === 'echo'
        ? t.echo.map(l => fill(l, { path: DISPLAY_PATH, freq: `${ECHO.toFixed(1)} ${t.mhz}` }))
        : station.id === 'lullaby'
          ? t.lullaby
          : t.numbers;
  const name = t[`${station.id}Name`];
  return (
    <article className={`broadcast broadcast--${station.id}`} aria-labelledby="bc-title">
      <h3 id="bc-title">
        <span className="broadcast__label">{t.nowPlaying}</span> {name}
      </h3>
      {lines.map((line, i) =>
        calm ? (
          <p key={i}>{line}</p>
        ) : (
          <p key={i}>
            <DecryptedText
              text={line}
              animateOn="view"
              sequential
              speed={i === 0 ? 30 : 12}
              revealDirection="start"
              characters="░▒▓█▌▐■□~≈#%*+"
              encryptedClassName="enc"
            />
          </p>
        )
      )}
    </article>
  );
}

function Receiver({ t, calm, live, announce, freq, setFreq, showLullaby }) {
  const { s: near, d } = nearest(freq);
  const strength = strengthAt(freq);
  const locked = d < 0.05;
  const status = locked ? t.locked : strength > 0.15 ? t.faint : t.searching;
  const lastLock = useRef(null);
  const firstFreq = useRef(true);

  // tactile detent click on every step (not on first render)
  useEffect(() => {
    if (firstFreq.current) firstFreq.current = false;
    else radio.tick();
  }, [freq]);

  useEffect(() => {
    store.set('lastFreq', freq);
    radio.setStrength(strength, locked && near.id !== 'lullaby');
    if (locked && lastLock.current !== near.id) {
      announce(fill(t.lockMsg, { name: t[`${near.id}Name`] }));
      award(near.id === 'bulletin' ? 'lock' : near.id);
      if (near.id === 'lullaby') radio.melody(LULLABY_TUNE);
    }
    lastLock.current = locked ? near.id : null;
  }, [freq, strength, locked, near, announce, t, live]);

  const seek = dir => {
    const sorted = STATIONS.filter(s => !s.hidden || showLullaby).sort((a, b) => a.f - b.f);
    const next = dir > 0 ? sorted.find(s => s.f > freq + 0.01) ?? sorted[0] : [...sorted].reverse().find(s => s.f < freq - 0.01) ?? sorted.at(-1);
    setFreq(next.f);
  };

  const preview = !locked && strength > 0.15 ? t[`${near.id === 'bulletin' ? 'bulletin' : near.id}`] : null;
  const previewText = preview ? fill(Array.isArray(preview) ? preview[0] : preview, { path: DISPLAY_PATH, freq: '' }) : '';

  return (
    <section className={`card receiver${locked ? ' is-locked' : ''}`} aria-labelledby="rx-title">
      <div className="receiver__head">
        <h2 id="rx-title">{t.receiver}</h2>
        <p className="readout" aria-hidden="true">
          <span className="readout__freq">{freq.toFixed(1)}</span> <span className="readout__unit">{t.mhz}</span>
          <Meter strength={strength} />
        </p>
      </div>
      <p className="muted">{t.receiverIntro}</p>

      <div className="dial">
        <Scale freq={freq} t={t} showLullaby={showLullaby} />
        <label htmlFor="dial" className="sr-only">
          {t.dial}
        </label>
        <input
          id="dial"
          type="range"
          min={MIN}
          max={MAX}
          step={0.1}
          value={freq}
          aria-valuetext={`${freq.toFixed(1)} ${t.mhz}, ${status}`}
          onChange={e => setFreq(round(parseFloat(e.target.value)))}
        />
      </div>

      <div className="receiver__actions">
        <button type="button" className="btn btn--ghost" onClick={() => seek(-1)}>
          <span aria-hidden="true">⏮</span> {t.seekDown}
        </button>
        <button type="button" className="btn btn--red" onClick={() => setFreq(BULLETIN)}>
          {t.tuneTo}
        </button>
        <button type="button" className="btn btn--ghost" onClick={() => seek(1)}>
          {t.seekUp} <span aria-hidden="true">⏭</span>
        </button>
      </div>

      <p className="status">
        {t.signal}: <strong>{status}</strong>
      </p>

      <div className="tuner-output">
        {locked ? (
          <Broadcast key={near.id + t.offAir} station={near} t={t} calm={calm} />
        ) : preview ? (
          <p className="garble" aria-hidden="true">
            {garble(previewText, strength, freq)}
          </p>
        ) : (
          <p className="muted static-msg">{t.staticOnly}</p>
        )}
      </div>
    </section>
  );
}

function TelegraphKey({ t, onSecret }) {
  const [seq, setSeq] = useState('');
  const downAt = useRef(0);
  const timer = useRef(null);

  const press = () => {
    downAt.current = performance.now();
    radio.key(true);
  };
  const release = () => {
    if (!downAt.current) return;
    const held = performance.now() - downAt.current;
    downAt.current = 0;
    radio.key(false);
    const next = (seq + (held < 220 ? '.' : '-')).slice(-9);
    setSeq(next);
    if (next === SOS) onSecret();
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setSeq(''), 2500);
  };

  return (
    <div className="telegraph">
      <button
        type="button"
        className="telegraph__key"
        aria-describedby="tk-hint"
        onPointerDown={e => {
          e.currentTarget.setPointerCapture?.(e.pointerId);
          press();
        }}
        onPointerUp={release}
        onPointerCancel={release}
        onKeyDown={e => {
          if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
            e.preventDefault();
            press();
          }
        }}
        onKeyUp={e => {
          if (e.key === ' ' || e.key === 'Enter') {
            e.preventDefault();
            release();
          }
        }}
        onClick={e => e.preventDefault()}
      >
        <span aria-hidden="true">⏺</span> {t.morseKey}
      </button>
      <span className="telegraph__seq" aria-live="polite">
        {seq.replace(/\./g, '·').replace(/-/g, '–') || ' '}
      </span>
      <p id="tk-hint" className="muted small">
        {t.secretHint}
      </p>
    </div>
  );
}

function Logbook({ t, focus }) {
  const ref = useRef(null);
  useEffect(() => {
    if (focus) ref.current?.focus();
  }, [focus]);
  return (
    <section className="card logbook" aria-labelledby="log-title" tabIndex={-1} ref={ref}>
      <h2 id="log-title">{t.secretTitle}</h2>
      <p className="logbook__body">{t.secretBody}</p>
      <p className="logbook__key">{t.secretKey}</p>
    </section>
  );
}

function LostBefore({ t }) {
  if (!VISIT.lostBefore.length) return null;
  return (
    <section className="card lost" aria-labelledby="lost-title">
      <h2 id="lost-title">{t.lostBefore}</h2>
      <ul>
        {VISIT.lostBefore.map(p => (
          <li key={p}>
            <code>{p}</code> <span className="muted">· {echoFrequency(p).toFixed(1)} {t.mhz}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Guestbook({ t, announce }) {
  const [notes, setNotes] = useState(() => store.get('notes', []));
  const [text, setText] = useState('');
  const send = e => {
    e.preventDefault();
    const v = text.trim().slice(0, 140);
    if (!v) return;
    const next = [{ v, at: Date.now() }, ...notes].slice(0, 12);
    setNotes(next);
    store.set('notes', next);
    setText('');
    announce(t.guestbookSent);
  };
  return (
    <section className="card guestbook" aria-labelledby="gb-title">
      <h2 id="gb-title">{t.guestbook}</h2>
      <p className="muted">{t.guestbookIntro}</p>
      <form onSubmit={send} className="search">
        <label htmlFor="note">{t.guestbookLabel}</label>
        <div className="search__row">
          <input id="note" value={text} maxLength={140} onChange={e => setText(e.target.value)} placeholder={t.guestbookPlaceholder} />
          <button type="submit" className="btn">
            {t.guestbookSend}
          </button>
        </div>
      </form>
      <ul className="notes">
        {notes.map(n => (
          <li key={n.at} className="note note--mine">
            {n.v}
          </li>
        ))}
        {t.guestbookSeed.map(s => (
          <li key={s} className="note">
            {s}
          </li>
        ))}
      </ul>
    </section>
  );
}

function Receiver404() {
  const { t, calm, live, announce, togglePhosphor, phosphor } = usePrefs();
  const [freq, setFreqState] = useState(() => {
    const last = VISIT.lastFreq;
    return typeof last === 'number' && last >= MIN && last <= MAX ? last : 38.4;
  });
  const setFreq = useCallback(f => setFreqState(Math.min(MAX, Math.max(MIN, round(f)))), []);
  const [secret, setSecret] = useState(() => store.get('key', false));
  const [justUnlocked, setJustUnlocked] = useState(false);
  const [moonPhase, setMoonPhase] = useState(() => store.get('moon', realMoonPhase()));
  const [fullMoonSeen, setFullMoonSeen] = useState(() => store.get('fullmoon', false));

  const unlock = useCallback(() => {
    setSecret(true);
    setJustUnlocked(true);
    store.set('key', true);
    award('sos');
    announce(t.secretTitle);
    radio.play('SOS');
  }, [announce, t]);

  const turnMoon = () => {
    const next = (moonPhase + 1) % 8;
    setMoonPhase(next);
    store.set('moon', next);
    radio.blip(330 + next * 60, 0.2, 'sine', 0.08);
    if (next === 4) {
      setFullMoonSeen(true);
      store.set('fullmoon', true);
      award('fullmoon');
      announce(t.moonFull);
    }
  };

  // keyboard eggs: S-O-S, the Konami code, and typing "home"
  const phosphorRef = useRef(phosphor);
  phosphorRef.current = phosphor;
  useEffect(() => {
    let buf = '';
    let seq = [];
    const onKey = e => {
      const key = (e.key || '').toLowerCase();
      seq = [...seq, key].slice(-KONAMI.length);
      if (seq.join() === KONAMI.join()) {
        seq = [];
        togglePhosphor();
        award('konami');
        if (!phosphorRef.current) announce(t.phosphorMsg);
      }
      if (e.target.closest?.('input:not([type="range"]), textarea, [contenteditable], dialog')) return;
      if (key.length !== 1) return; // "Home", "ArrowUp"… are keys, not typing
      buf = (buf + key).slice(-4);
      if (buf.endsWith('sos')) unlock();
      if (buf === 'home') {
        document.querySelector('a.btn--home')?.focus();
        announce(t.beaconMsg);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [unlock, togglePhosphor, announce, t]);

  // stamps you earn just by being here
  useEffect(() => {
    if (VISIT.n >= 3) award('regular');
    if (NIGHT) award('nightowl');
    if (oddPath(PATH, t)) award('oddpath');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // silence does part of the storytelling: after a quiet minute, the operator whispers once
  const [whisper, setWhisper] = useState(false);
  useEffect(() => {
    let timer;
    const arm = () => {
      clearTimeout(timer);
      setWhisper(false); // any sign of life and she goes quiet again
      timer = setTimeout(() => setWhisper(true), 40000);
    };
    const events = ['pointerdown', 'keydown', 'scroll'];
    events.forEach(e => window.addEventListener(e, arm, { passive: true }));
    arm();
    return () => {
      clearTimeout(timer);
      events.forEach(e => window.removeEventListener(e, arm));
    };
  }, []);

  // leave the tab and the station keeps broadcasting; come back and it notices
  useEffect(() => {
    const original = document.title;
    let timer;
    const onVis = () => {
      clearTimeout(timer);
      if (document.hidden) document.title = t.tabAway;
      else {
        document.title = t.tabBack;
        timer = setTimeout(() => (document.title = original), 2500);
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVis);
      document.title = original;
    };
  }, [t]);

  // the developer console panel
  useEffect(() => {
    window.klws = {
      hello() {
        award('console');
        return 'Hello, listener. The way home is location.assign("/"). The dial answers to klws.tune(40.4).';
      },
      tune(f) {
        setFreq(Number(f));
        return `Tuned to ${Number(f).toFixed(1)} MHz.`;
      }
    };
    return () => delete window.klws;
  }, [setFreq]);

  const { d } = nearest(freq);
  const strength = strengthAt(freq);

  return (
    <Shell showSound>
      <Hero strength={strength} locked={d < 0.05} calm={calm} t={t} moonPhase={moonPhase} onMoon={turnMoon} whisper={whisper} />
      <div className="grid">
        <WayHome t={t} onSecret={unlock} />
        <Safe>
          <Receiver t={t} calm={calm} live={live} announce={announce} freq={freq} setFreq={setFreq} showLullaby={fullMoonSeen} />
        </Safe>
      </div>
      {secret && <Logbook t={t} focus={justUnlocked} />}

      <Safe>
      <section className="card desk" aria-labelledby="desk-title">
        <h2 id="desk-title">{t.desk}</h2>
        <p className="muted">{t.deskIntro}</p>
        <div className="desk__games">
          <NightShiftCard t={t} calm={calm} announce={announce} />
          <MorseDesk t={t} calm={calm} announce={announce} />
        </div>
        {!secret && <TelegraphKey t={t} onSecret={unlock} />}
      </section>
      </Safe>

      <div className="grid grid--even">
        <Safe>
          <Stamps t={t} />
        </Safe>
        <div className="stack">
          <Guestbook t={t} announce={announce} />
          <LostBefore t={t} />
        </div>
      </div>
      <Safe>
        <StampToast t={t} announce={announce} />
      </Safe>
    </Shell>
  );
}

export default Receiver404;
