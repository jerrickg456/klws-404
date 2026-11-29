import Shell from '../shared/Shell.jsx';
import { usePrefs } from '../shared/prefs.jsx';

export default function About() {
  const { t } = usePrefs();
  return (
    <Shell>
      <section className="hero" aria-labelledby="about-title">
        <p className="eyebrow">/about</p>
        <h1 id="about-title" className="hero__title hero__title--big">
          {t.aboutTitle}
        </h1>
        <p className="hero__explain">{t.aboutBody}</p>
      </section>
      <section className="card" aria-labelledby="credits-title">
        <h2 id="credits-title">Credits</h2>
        <ul className="plain">
          <li>
            UI effects — FuzzyText, DecryptedText, Noise, ShinyText from{' '}
            <a href="https://reactbits.dev/" rel="noopener">
              React Bits
            </a>{' '}
            by David Haz (MIT + Commons Clause).
          </li>
          <li>Built with Preact and Vite. Night Shift runs on the Kaplay game engine. All sound is synthesised live with the Web Audio API — no audio files.</li>
          <li>Written with AI assistance (Claude Code). Details in the README.</li>
        </ul>
      </section>
    </Shell>
  );
}
