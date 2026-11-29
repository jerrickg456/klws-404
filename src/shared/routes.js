// Every page that still broadcasts, plus the logic that guesses where a
// lost visitor meant to go ("It knows the way back").
export const ROUTES = [
  { path: '/', key: 'navHome', words: ['home', 'index', 'start', 'earth', 'station', 'klws', 'accueil', 'होम'] },
  {
    path: '/weather/moon',
    key: 'navMoon',
    words: ['weather', 'moon', 'lunar', 'forecast', 'lune', 'météo', 'meteo', 'चाँद', 'मौसम', 'luna']
  },
  { path: '/about', key: 'navAbout', words: ['about', 'story', 'credits', 'propos', 'info', 'station', 'बारे'] }
];

export const normalizePath = raw => {
  let p = raw || '/';
  try {
    p = decodeURIComponent(p);
  } catch {
    /* keep raw */
  }
  p = p.toLowerCase().replace(/\/index\.html?$/, '/').replace(/\.html?$/, '').replace(/\/+/g, '/');
  if (p.length > 1) p = p.replace(/\/$/, '');
  return p || '/';
};

export const levenshtein = (a, b) => {
  if (a === b) return 0;
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let diag = prev[0];
    prev[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = prev[j];
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1));
      diag = tmp;
    }
  }
  return prev[b.length];
};

const tokens = p => p.split(/[^\p{L}\p{N}]+/u).filter(Boolean);

/** Best guess for where a broken path was meant to go, or null. */
export const suggest = rawPath => {
  const p = normalizePath(rawPath);
  if (p === '/') return null;
  let best = null;
  for (const r of ROUTES) {
    if (r.path === '/') continue;
    const dist = levenshtein(p, r.path);
    const ratio = dist / Math.max(p.length, r.path.length);
    // word-level hint: any token that is close to one of the route's words
    const wordHit = tokens(p).some(t => r.words.some(w => w === t || (t.length > 3 && levenshtein(t, w) <= 2)));
    const score = wordHit ? Math.min(ratio, 0.3) : ratio;
    if (!best || score < best.score) best = { route: r, score };
  }
  return best && best.score <= 0.45 ? best.route : null;
};

/** Plain-text search across pages, in any of the three languages' titles. */
export const searchRoutes = (query, t) => {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return ROUTES.filter(r => {
    const hay = [r.path, t[r.key], ...r.words].join(' ').toLowerCase();
    return hay.includes(q) || tokens(q).some(tok => tok.length > 2 && r.words.some(w => levenshtein(tok, w) <= 1));
  });
};

/** Deterministic dial frequency for a path — each missing page has its own echo. */
export const echoFrequency = path => {
  let h = 2166136261;
  for (const ch of normalizePath(path)) h = Math.imul(h ^ ch.codePointAt(0), 16777619) >>> 0;
  // 38.0 – 42.0, but keep clear of 40.4 (bulletin), 38.6 (numbers) and 41.7 (lullaby)
  const slots = [];
  for (let f = 380; f <= 420; f++) if (Math.abs(f - 404) > 3 && Math.abs(f - 386) > 3 && Math.abs(f - 417) > 3) slots.push(f / 10);
  return slots[h % slots.length];
};
