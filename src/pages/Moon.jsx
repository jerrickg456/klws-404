import Shell from '../shared/Shell.jsx';
import { usePrefs } from '../shared/prefs.jsx';

const ROWS = [
  { region: 'Mare Tranquillitatis', sky: '☀ / ☾', temp: '+120 °C / −130 °C', wind: '0 km/h', note: 'Clear. Always.' },
  { region: 'Shackleton Crater', sky: '■', temp: '−247 °C', wind: '0 km/h', note: 'Permanent shadow.' },
  { region: 'Oceanus Procellarum', sky: '☀', temp: '+110 °C', wind: '0 km/h', note: 'No storms, despite the name.' },
  { region: 'Tycho', sky: '☾', temp: '−150 °C', wind: '0 km/h', note: 'Micrometeorite drizzle: 0.0001 %.' }
];

export default function Moon() {
  const { t } = usePrefs();
  return (
    <Shell>
      <section className="hero" aria-labelledby="moon-title">
        <p className="eyebrow">/weather/moon</p>
        <h1 id="moon-title" className="hero__title hero__title--big">
          {t.moonTitle}
        </h1>
        <p className="hero__explain">{t.moonLede}</p>
      </section>
      <div className="card">
        <div className="table-wrap">
          <table className="forecast">
            <caption className="sr-only">{t.moonTitle}</caption>
            <thead>
              <tr>
                <th scope="col">Region</th>
                <th scope="col">Sky</th>
                <th scope="col">Temp</th>
                <th scope="col">Wind</th>
                <th scope="col">Note</th>
              </tr>
            </thead>
            <tbody>
              {ROWS.map(r => (
                <tr key={r.region}>
                  <th scope="row">{r.region}</th>
                  <td>{r.sky}</td>
                  <td>{r.temp}</td>
                  <td>{r.wind}</td>
                  <td>{r.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </Shell>
  );
}
