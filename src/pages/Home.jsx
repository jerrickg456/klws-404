import Shell from '../shared/Shell.jsx';
import { usePrefs, store } from '../shared/prefs.jsx';
import ShinyText from '../components/reactbits/ShinyText.jsx';

const BROKEN = '/weather/mars';

export default function Home() {
  const { t, calm } = usePrefs();
  const hasKey = store.get('key', false);
  return (
    <Shell>
      <section className="hero hero--home" aria-labelledby="home-title">
        <p className="eyebrow">
          <span className="rec" aria-hidden="true" /> KLWS · 40.4 FM
        </p>
        <h1 id="home-title" className="hero__title hero__title--big">
          {calm ? t.homeTitle : <ShinyText text={t.homeTitle} color="#f1e6d6" shineColor="#ffffff" speed={4} />}
        </h1>
        <p className="hero__explain">{t.homeLede}</p>
        <div className="cta-row">
          <a className="btn btn--red" href="/weather/moon">
            {t.homeCta}
          </a>
          <a className="btn btn--ghost" href={BROKEN}>
            {t.homeBroken} <code>{BROKEN}</code>
          </a>
        </div>
        <p className="muted small">{t.homeBrokenHint}</p>
      </section>
      {hasKey && (
        <section className="card logbook" aria-labelledby="key-title">
          <h2 id="key-title">🗝 {t.homeKey}</h2>
          <p>{t.homeKeyBody}</p>
        </section>
      )}
    </Shell>
  );
}
