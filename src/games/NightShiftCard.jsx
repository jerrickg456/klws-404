import { useCallback, useEffect, useRef, useState } from 'react';
import { radio } from '../shared/audio.js';
import { award } from '../shared/stamps.js';
import { store } from '../shared/store.js';
import { fill } from '../shared/i18n.js';

const WIN_TUNE = [
  [523, 1],
  [659, 1],
  [784, 1],
  [1047, 2]
];

export default function NightShiftCard({ t, calm, announce }) {
  const dialogRef = useRef(null);
  const canvasRef = useRef(null);
  const ctrlRef = useRef(null);
  const actionRef = useRef(null);
  const input = useRef({ up: false, down: false });
  const calmRef = useRef(calm);
  calmRef.current = calm;
  const tRef = useRef(t);
  tRef.current = t;
  const [assist, setAssist] = useState(() => store.get('assist', false));
  const assistRef = useRef(assist);
  assistRef.current = assist;
  const [state, setState] = useState('closed'); // closed | loading | ready | playing | win | lose
  const [result, setResult] = useState(null);

  const onEvent = useCallback(
    (type, data) => {
      const tt = tRef.current;
      if (type === 'progress') {
        announce(fill(tt.gameProgress, { n: data.n }));
      } else if (type === 'home') {
        if (award('home')) announce(tt.gameHomeBonus);
      } else if (type === 'win') {
        setResult(data);
        setState('win');
        award('delivered');
        if (data.home) award('home');
        announce(tt.gameWin);
      } else if (type === 'lose') {
        setResult(data);
        setState('lose');
        announce(tt.gameLose);
      }
    },
    [announce]
  );

  const open = async () => {
    dialogRef.current.showModal();
    if (!ctrlRef.current) {
      setState('loading');
      let createNightShift;
      try {
        ({ createNightShift } = await import('./nightShift.js'));
      } catch {
        setState('offline');
        return;
      }
      ctrlRef.current = createNightShift({
        canvas: canvasRef.current,
        input: input.current,
        getCalm: () => calmRef.current,
        getAssist: () => assistRef.current,
        labels: { moon: tRef.current.hudMoon, earth: tRef.current.hudEarth, signal: tRef.current.hudSignal },
        onEvent,
        sfx: {
          blip: (...a) => radio.blip(...a),
          burst: () => radio.burst(),
          win: () => radio.melody(WIN_TUNE, 0.18)
        }
      });
    }
    setState('ready');
  };

  const start = () => {
    setResult(null);
    setState('playing');
    ctrlRef.current?.start();
  };

  const close = () => dialogRef.current?.close();

  // native <dialog> close (button, Esc) → pause the engine
  useEffect(() => {
    const d = dialogRef.current;
    const onClose = () => {
      ctrlRef.current?.pause();
      input.current.up = input.current.down = false;
      setState('closed');
    };
    d.addEventListener('close', onClose);
    return () => d.removeEventListener('close', onClose);
  }, []);

  // focus the overlay's main action whenever an overlay appears
  useEffect(() => {
    if (['ready', 'win', 'lose'].includes(state)) actionRef.current?.focus();
  }, [state]);

  const hold = (dir, v) => ({
    onPointerDown: e => {
      e.preventDefault();
      input.current[dir] = v;
    },
    onPointerUp: () => (input.current[dir] = false),
    onPointerLeave: () => (input.current[dir] = false),
    onPointerCancel: () => (input.current[dir] = false)
  });

  return (
    <article className="game-tile" aria-labelledby="ns-title">
      <h3 id="ns-title">
        <span aria-hidden="true">🛰</span> {t.gameTitle}
      </h3>
      <p>{t.gameTag}</p>
      <button type="button" className="btn btn--red" onClick={open}>
        {t.gamePlay}
      </button>

      <dialog ref={dialogRef} className="game-dialog" aria-labelledby="nsd-title" aria-describedby="nsd-help">
        <div className="game-dialog__head">
          <h2 id="nsd-title">{t.gameTitle}</h2>
          <div className="game-dialog__head-actions">
            <a className="btn btn--ghost btn--sm" href="/">
              <span aria-hidden="true">⌂</span> {t.home}
            </a>
            <button type="button" className="btn btn--sm" onClick={close}>
              {t.gameClose} <span aria-hidden="true">✕</span>
            </button>
          </div>
        </div>
        <p id="nsd-help" className="muted small">
          {t.gameControls}
        </p>

        <div className="game-stage">
          <canvas ref={canvasRef} aria-label={t.gameCanvas} />
          {state !== 'playing' && state !== 'closed' && (
            <div className="game-overlay">
              {state === 'loading' && <p role="status">{t.gameLoading}</p>}
              {state === 'offline' && <p role="status">{t.gameOffline}</p>}
              {state === 'ready' && (
                <>
                  <p className="game-overlay__title">{t.gameTag}</p>
                  <label className="assist">
                    <input
                      type="checkbox"
                      checked={assist}
                      onChange={e => {
                        setAssist(e.target.checked);
                        store.set('assist', e.target.checked);
                      }}
                    />
                    <span>
                      <strong>{t.gameAssist}</strong> — {t.gameAssistHint}
                    </span>
                  </label>
                  <button ref={actionRef} type="button" className="btn btn--red" onClick={start}>
                    {t.gameStart}
                  </button>
                </>
              )}
              {(state === 'win' || state === 'lose') && result && (
                <>
                  <p className="game-overlay__title">{state === 'win' ? t.gameWin : t.gameLose}</p>
                  <p>{state === 'win' ? t.gameWinBody : t.gameLoseBody}</p>
                  <p className="muted">{fill(t.gameScore, { n: result.score })}</p>
                  {result.home && <p className="phosphor-text">{t.gameHomeBonus}</p>}
                  <div className="cta-row">
                    {state === 'win' ? (
                      <a ref={actionRef} className="btn btn--red" href="/">
                        <span aria-hidden="true">⌂</span> {t.home}
                      </a>
                    ) : (
                      <button ref={actionRef} type="button" className="btn btn--red" onClick={start}>
                        {t.gameAgain}
                      </button>
                    )}
                    {state === 'win' ? (
                      <button type="button" className="btn btn--ghost" onClick={start}>
                        {t.gameAgain}
                      </button>
                    ) : (
                      <a className="btn btn--ghost" href="/">
                        <span aria-hidden="true">⌂</span> {t.home}
                      </a>
                    )}
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        <div className="game-pad" aria-hidden="true">
          <button type="button" tabIndex={-1} className="btn btn--ghost" {...hold('up', true)}>
            ▲ {t.gameUp}
          </button>
          <button type="button" tabIndex={-1} className="btn btn--ghost" {...hold('down', true)}>
            ▼ {t.gameDown}
          </button>
        </div>
      </dialog>
    </article>
  );
}
