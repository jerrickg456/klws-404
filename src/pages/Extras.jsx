import { useEffect, useState } from 'react';
import { STAMP_IDS, getStamps, onStamp } from '../shared/stamps.js';
import { fill } from '../shared/i18n.js';

/* ---------------- the operator's stamps ---------------- */
export function Stamps({ t }) {
  const [have, setHave] = useState(getStamps);
  useEffect(() => onStamp(() => setHave(getStamps())), []);
  return (
    <details className="card stamps">
      <summary>
        <h2 id="stamps-title">{t.stamps}</h2>
        <span className="stamps__count">{fill(t.stampsCount, { n: have.size, total: STAMP_IDS.length })}</span>
      </summary>
      <p className="muted">{fill(t.stampsIntro, { n: have.size, total: STAMP_IDS.length })}</p>
      <ul className="stamps__grid">
        {STAMP_IDS.map(id => {
          const [name, hint] = t.stampList[id];
          const got = have.has(id);
          return (
            <li key={id} className={`stamp${got ? ' stamp--got' : ''}`}>
              <span className="stamp__seal" aria-hidden="true">
                {got ? '✦' : '?'}
              </span>
              <span className="stamp__text">
                <span className="stamp__name">
                  {got ? (
                    name
                  ) : (
                    <>
                      <span className="sr-only">{t.stampLocked}</span>
                      <span aria-hidden="true">???</span>
                    </>
                  )}
                </span>
                <span className="stamp__hint">{hint}</span>
              </span>
            </li>
          );
        })}
      </ul>
    </details>
  );
}

/* --------------- toast when a stamp is found --------------- */
export function StampToast({ t, announce }) {
  const [msg, setMsg] = useState(null);
  useEffect(() => {
    let timer;
    const off = onStamp(id => {
      const text = fill(t.stampNew, { name: t.stampList[id][0] });
      setMsg(text);
      announce(text);
      clearTimeout(timer);
      timer = setTimeout(() => setMsg(null), 4200);
    });
    return () => {
      off();
      clearTimeout(timer);
    };
  }, [t, announce]);
  if (!msg) return null;
  return (
    <div className="toast" aria-hidden="true">
      <span className="toast__seal">✦</span> {msg}
    </div>
  );
}

/* ---------------- the Moon in the sky ---------------- */
// Tonight's real phase (0 = new … 4 = full … 7), from a known new moon.
export const realMoonPhase = (date = new Date()) => {
  const synodic = 29.530588853;
  const ref = Date.UTC(2000, 0, 6, 18, 14);
  const age = (((date.getTime() - ref) / 86400000) % synodic + synodic) % synodic;
  return Math.round((age / synodic) * 8) % 8;
};

// how far the shadow disc is shifted for each phase (percent of moon width)
const SHADE = [0, 38, 62, 84, 999, -84, -62, -38];

export function Moon({ t, phase, onTurn }) {
  return (
    <button type="button" className="moon" onClick={onTurn} aria-label={fill(t.moonLabel, { p: phase + 1 })}>
      <span className="moon__disc" aria-hidden="true">
        <span className="moon__crater moon__crater--a" />
        <span className="moon__crater moon__crater--b" />
        <span className="moon__crater moon__crater--c" />
        <span className="moon__shade" style={{ transform: `translateX(${SHADE[phase]}%)` }} />
      </span>
    </button>
  );
}

/* ------------- addresses with something to say ------------- */
const PLANETS = ['mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];

export function oddPath(path, t) {
  const p = path.toLowerCase();
  const planet = PLANETS.find(x => p.includes(x));
  if (planet) return fill(t.oddPlanet, { name: planet[0].toUpperCase() + planet.slice(1) });
  if (/admin|wp-|login|\.php|\.env|config|\.git/.test(p)) return t.oddAdmin;
  if (/(^|\/)(home|earth)(\/|$)/.test(p)) return t.oddHome;
  if (/(^|\/)(sun|solar)/.test(p)) return t.oddSun;
  return null;
}
