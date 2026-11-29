// MORSE DESK — a calm, fully accessible game. The operator taps a word; you
// decode it. Works with sound off (the code is always shown as text) and
// with a screen reader (each letter is read as "dit dah").
import { useEffect, useMemo, useRef, useState } from 'react';
import { radio, toMorse } from '../shared/audio.js';
import { award } from '../shared/stamps.js';
import { fill } from '../shared/i18n.js';

const WORDS = ['SOS', 'MOON', 'HOME', 'ECHO', 'STAR', 'TIDE', 'LOST', 'DUST', 'KLWS', 'CALM', 'NIGHT', 'ORBIT', 'LIGHT', 'MARE', '404'];
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
const glyph = code => code.replace(/\./g, '·').replace(/-/g, '–');

const pick = prev => {
  let w;
  do w = WORDS[Math.floor(Math.random() * WORDS.length)];
  while (w === prev);
  return w;
};

export default function MorseDesk({ t, calm, announce }) {
  const [open, setOpen] = useState(false);
  const [word, setWord] = useState(() => pick(''));
  const [answer, setAnswer] = useState('');
  const [streak, setStreak] = useState(0);
  const [feedback, setFeedback] = useState(null); // {ok, msg}
  const [lamp, setLamp] = useState(-1); // index of letter being "tapped"
  const inputRef = useRef(null);
  const timers = useRef([]);
  const codes = useMemo(() => toMorse(word), [word]);

  const tap = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    radio.play(word);
    if (calm) return;
    // light each letter in turn, roughly in time with the audio
    let at = 0;
    codes.forEach((c, i) => {
      timers.current.push(setTimeout(() => setLamp(i), at));
      at += (c.split('').reduce((s, d) => s + (d === '.' ? 2 : 4), 0) + 2) * 80;
    });
    timers.current.push(setTimeout(() => setLamp(-1), at));
  };

  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  useEffect(() => {
    if (open) {
      tap();
      inputRef.current?.focus();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, word]);

  const submit = e => {
    e.preventDefault();
    if (feedback) return next();
    const ok = answer.trim().toUpperCase() === word;
    const n = ok ? streak + 1 : 0;
    setStreak(n);
    const msg = ok ? fill(t.morseRight, { w: word, n }) : fill(t.morseWrong, { w: word });
    setFeedback({ ok, msg });
    announce(msg);
    if (ok) radio.blip(1046, 0.15, 'sine');
    if (ok && n >= 5) award('operator');
  };

  const next = () => {
    setFeedback(null);
    setAnswer('');
    setWord(w => pick(w));
  };

  return (
    <article className="game-tile" aria-labelledby="md-title">
      <h3 id="md-title">
        <span aria-hidden="true">📡</span> {t.morseTitle}
      </h3>
      <p>{t.morseTag}</p>
      <button type="button" className="btn btn--ghost" aria-expanded={open} aria-controls="morse-desk" onClick={() => setOpen(o => !o)}>
        {open ? t.morseHide : t.morsePlay}
      </button>

      {open && (
        <div id="morse-desk" className="morse">
          <ol className="morse__code" aria-label={t.morseTitle}>
            {codes.map((c, i) => (
              <li
                key={i}
                className={lamp === i ? 'is-lit' : ''}
                aria-label={`${fill(t.morseLetter, { n: i + 1 })}: ${c
                  .split('')
                  .map(d => (d === '.' ? t.morseDit : t.morseDah))
                  .join(' ')}`}
              >
                <span aria-hidden="true">{glyph(c)}</span>
              </li>
            ))}
          </ol>
          <form onSubmit={submit} className="search">
            <label htmlFor="morse-answer">{t.morseAnswer}</label>
            <div className="search__row">
              <input
                ref={inputRef}
                id="morse-answer"
                value={answer}
                onChange={e => setAnswer(e.target.value)}
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                readOnly={!!feedback}
              />
              <button type="submit" className="btn">
                {feedback ? t.morseNext : t.morseSubmit}
              </button>
            </div>
          </form>
          <div className="morse__row">
            <button type="button" className="btn btn--ghost btn--sm" onClick={tap}>
              <span aria-hidden="true">↻</span> {t.morseListen}
            </button>
            <span className="morse__streak">{fill(t.morseStreak, { n: streak })}</span>
          </div>
          {feedback && <p className={feedback.ok ? 'phosphor-text' : 'ink-text'}>{feedback.msg}</p>}
          <details className="morse__sheet">
            <summary>{t.morseSheet}</summary>
            <ul>
              {ALPHABET.split('').map(ch => (
                <li key={ch}>
                  <b>{ch}</b> <span>{glyph(toMorse(ch)[0])}</span>
                </li>
              ))}
            </ul>
          </details>
        </div>
      )}
    </article>
  );
}
