// Judge's bench test, automated: real pages return 200, invented addresses
// return the custom page with a genuine HTTP 404, and no asset is broken.
// Usage: npm test   (builds first if dist/ is missing)
import { existsSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { createSiteServer } from '../server.js';

if (!existsSync(new URL('../dist/404.html', import.meta.url))) execSync('npm run build', { stdio: 'inherit' });

const base = process.env.BASE_URL; // test a deployed site: BASE_URL=https://your.site npm test
let server;
let origin = base?.replace(/\/$/, '');
if (!origin) {
  server = createSiteServer();
  await new Promise(r => server.listen(0, r));
  origin = `http://localhost:${server.address().port}`;
}

const rand = () => Math.random().toString(36).slice(2, 10);
const cases = [
  ['/', 200],
  ['/weather/moon', 200],
  ['/about', 200],
  ['/favicon.svg', 200],
  ['/sw.js', 200],
  [`/${rand()}`, 404],
  [`/weather/${rand()}/${rand()}`, 404],
  ['/weather/mars', 404],
  ['/wether/mooon', 404],
  ['/%E0%A4%9A%E0%A4%BE%E0%A4%81%E0%A4%A6', 404],
  ...(base ? [] : [['/404.html', 404]]) // hosts may serve the raw file itself with 200
];

let failed = 0;
const check = (ok, msg) => {
  console.log(`${ok ? '  ✓' : '  ✗'} ${msg}`);
  if (!ok) failed++;
};

const assets = new Set();
for (const [path, want] of cases) {
  const res = await fetch(origin + path, { redirect: 'manual' });
  const body = await res.text();
  check(res.status === want, `${path} → ${res.status} (want ${want})`);
  if (want === 404) {
    check(/text\/html/.test(res.headers.get('content-type') || ''), `${path} serves HTML`);
    check(body.includes('Station off air') && body.includes('href="/"'), `${path} is the custom 404 with a link home`);
  }
  for (const m of body.matchAll(/(?:src|href)="(\/[^"]+\.(?:js|css|svg))"/g)) assets.add(m[1]);
}
for (const a of assets) {
  const res = await fetch(origin + a);
  check(res.status === 200, `asset ${a} → ${res.status}`);
}

server?.close();
console.log(failed ? `\n${failed} check(s) failed` : '\nAll status checks passed.');
process.exit(failed ? 1 : 0);
