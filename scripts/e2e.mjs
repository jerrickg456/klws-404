// Browser bench test: everything the judges said they would try.
// Uses an installed Chrome or Edge via playwright-core (no browser download).
// Usage: npm run build && npm run test:e2e
import { mkdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { createSiteServer } from '../server.js';

const OUT = new URL('./out/', import.meta.url);
mkdirSync(OUT, { recursive: true });
const shot = name => fileURLToPath(new URL(`${name}.png`, OUT));
const AXE = readFileSync(new URL('../node_modules/axe-core/axe.min.js', import.meta.url), 'utf8');

const server = createSiteServer();
await new Promise(r => server.listen(0, r));
const origin = process.env.BASE_URL?.replace(/\/$/, '') || `http://localhost:${server.address().port}`;

let browser;
for (const channel of ['chrome', 'msedge']) {
  try {
    browser = await chromium.launch({ channel });
    break;
  } catch {
    /* try next */
  }
}
if (!browser) throw new Error('No Chrome or Edge found');

let failed = 0;
const check = (ok, msg, extra = '') => {
  console.log(`${ok ? '  ✓' : '  ✗'} ${msg}${!ok && extra ? `\n      ${extra}` : ''}`);
  if (!ok) failed++;
};
const rand = () => Math.random().toString(36).slice(2, 9);

async function watch(page) {
  const problems = [];
  const docs404 = new Set(); // the 404 document itself is expected; Chrome logs it as a console error
  page.on('response', r => r.request().resourceType() === 'document' && r.status() === 404 && docs404.add(r.url()));
  page.on('console', m => {
    if (m.type() !== 'error') return;
    if (/status of 404/.test(m.text()) && docs404.has(m.location().url)) return;
    problems.push(`console: ${m.text()} @ ${m.location().url}`);
  });
  page.on('pageerror', e => problems.push(`pageerror: ${e.message}`));
  page.on('response', r => {
    if (r.status() >= 400 && r.request().resourceType() !== 'document') problems.push(`${r.status()} ${r.url()}`);
  });
  page.on('requestfailed', r => problems.push(`failed: ${r.url()}`));
  return problems;
}

async function axe(page, label) {
  await page.addScriptTag({ content: AXE });
  const res = await page.evaluate(async () => {
    const r = await window.axe.run(document, { resultTypes: ['violations'] });
    return r.violations.map(v => ({ id: v.id, impact: v.impact, n: v.nodes.length, t: v.nodes[0]?.target }));
  });
  check(res.length === 0, `${label}: axe finds no accessibility violations`, JSON.stringify(res));
}

// 1 — desktop visit to two invented URLs
{
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 } });
  const page = await ctx.newPage();
  const problems = await watch(page);
  for (const path of [`/${rand()}`, `/weather/${rand()}`]) {
    const res = await page.goto(origin + path, { waitUntil: 'networkidle' });
    check(res.status() === 404, `${path}: document status is 404 (got ${res.status()})`);
    await page.locator('#hero-title').waitFor();
    check(await page.locator('a.btn--home[href="/"]').isVisible(), `${path}: "Back to Earth" is visible`);
    check((await page.locator('.hero__explain code').textContent()) === path, `${path}: page names the missing address`);
  }
  await page.screenshot({ path: shot('desktop-404'), fullPage: true });
  await axe(page, 'desktop 404');
  await page.goto(origin + '/', { waitUntil: 'networkidle' });
  await axe(page, 'home');
  await page.goto(origin + '/weather/moon', { waitUntil: 'networkidle' });
  await axe(page, 'moon forecast');
  check(problems.length === 0, 'no console errors or broken assets', problems.join('\n      '));
  await ctx.close();
}

// 2 — "did you mean", search
{
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await page.goto(origin + '/wether/mooon', { waitUntil: 'networkidle' });
  check(await page.locator('.guess a[href="/weather/moon"]').isVisible(), '/wether/mooon suggests /weather/moon');
  await page.fill('#q', 'forecast');
  await page.press('#q', 'Enter');
  check(await page.locator('.search__results a[href="/weather/moon"]').isVisible(), 'search “forecast” finds the moon page');
  await ctx.close();
}

// 3 — keyboard only
{
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  const problems = await watch(page);
  await page.goto(origin + `/${rand()}`, { waitUntil: 'networkidle' });
  await page.keyboard.press('Tab');
  check((await page.evaluate(() => document.activeElement?.className)) === 'skip', 'first Tab reaches the skip link');
  let reachedHome = false;
  for (let i = 0; i < 12 && !reachedHome; i++) {
    await page.keyboard.press('Tab');
    reachedHome = await page.evaluate(() => document.activeElement?.matches('a.btn--home'));
  }
  check(reachedHome, '"Back to Earth" is reachable by Tab within a few presses');
  await page.focus('#dial');
  await page.keyboard.press('Home'); // 38.0
  for (let i = 0; i < 24; i++) await page.keyboard.press('ArrowRight'); // 40.4
  check(await page.locator('.receiver.is-locked').isVisible(), 'arrow keys tune the dial to 40.4 and lock the signal');
  check(await page.locator('#bc-title').innerText().then(s => /Final bulletin/.test(s)), 'final bulletin is received');
  const vt = await page.locator('#dial').getAttribute('aria-valuetext');
  check(/40\.4 MHz, signal locked/.test(vt), `dial announces “${vt}”`);
  await page.keyboard.type('sos');
  check(await page.locator('#log-title').isVisible(), 'typing S-O-S opens the hidden logbook');
  await page.screenshot({ path: shot('locked-and-logbook'), fullPage: true });
  check(problems.length === 0, 'no errors during keyboard play', problems.join('\n      '));
  await ctx.close();
}

// 4 — reduced motion
{
  const ctx = await browser.newContext({ reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  await page.goto(origin + `/${rand()}`, { waitUntil: 'networkidle' });
  check(await page.locator('.static404').isVisible(), 'reduced motion: still 404 text instead of fuzzing canvas');
  check((await page.locator('.noise').count()) === 0, 'reduced motion: no animated noise overlay');
  check((await page.evaluate(() => document.documentElement.dataset.calm)) === 'true', 'reduced motion: calm mode on');
  await ctx.close();
}

// 5 — phone, fresh tab, return visits, language
{
  const ctx = await browser.newContext({ viewport: { width: 375, height: 740 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  const problems = await watch(page);
  await page.goto(origin + `/${rand()}`, { waitUntil: 'networkidle' });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  check(overflow <= 0, `phone: no horizontal scrolling (overflow ${overflow}px)`);
  await page.screenshot({ path: shot('phone-404'), fullPage: true });
  await page.tap('.receiver .btn--red');
  check(await page.locator('.receiver.is-locked').isVisible(), 'phone: “Tune to 40.4 FM” locks the signal');
  await page.reload({ waitUntil: 'networkidle' });
  await page.reload({ waitUntil: 'networkidle' });
  check(/Third time on dead air/.test(await page.locator('#hero-title').innerText()), 'third visit: different message');
  check(await page.locator('.worn--echo').count().then(n => n === 1), 'third visit: dial worn at your own echo too');
  await page.click('button[lang="hi"]');
  check((await page.evaluate(() => document.documentElement.lang)) === 'hi', 'language switch: हिन्दी sets <html lang="hi">');
  check(/पृथ्वी पर वापस/.test(await page.locator('a.btn--home').innerText()), 'language switch: way home is translated');
  check(problems.length === 0, 'phone: no errors', problems.join('\n      '));
  await ctx.close();

  // fresh tab with no history
  const fresh = await browser.newContext();
  const p2 = await fresh.newPage();
  await p2.goto(origin + `/${rand()}`, { waitUntil: 'networkidle' });
  check((await p2.locator('button', { hasText: 'Go back' }).count()) === 0, 'fresh tab: no dead “Go back” button');
  const [nav] = await Promise.all([p2.waitForNavigation(), p2.click('a.btn--home')]);
  check(nav.status() === 200 && new URL(p2.url()).pathname === '/', 'fresh tab: “Back to Earth” lands on home (200)');
  await fresh.close();
}

// 6 — offline
{
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await page.goto(origin + `/${rand()}`, { waitUntil: 'networkidle' });
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload({ waitUntil: 'networkidle' }); // now controlled by the worker
  await page.waitForTimeout(500);
  await ctx.setOffline(true);
  await page.goto(origin + `/${rand()}`, { waitUntil: 'load' }).catch(() => {});
  const ok = await page.locator('#hero-title').isVisible().catch(() => false);
  check(ok, 'offline: the 404 receiver still loads with no network');
  await ctx.close();
}

// 7 — no JavaScript at all
{
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto(origin + `/${rand()}`);
  check(await page.locator('a[href="/"]').first().isVisible(), 'no JS: plain explanation and link home still shown');
  await ctx.close();
}

// 8 — sound: on by default, but silent until the first gesture
{
  const ctx = await browser.newContext();
  await ctx.addInitScript(() => {
    window.__audioCtxs = 0;
    const Real = window.AudioContext;
    window.AudioContext = class extends Real {
      constructor(...a) {
        super(...a);
        window.__audioCtxs++;
      }
    };
  });
  const page = await ctx.newPage();
  await page.goto(origin + `/${rand()}`, { waitUntil: 'networkidle' });
  const chip = await page.locator('.chip--sound').innerText();
  check(/Sound: on/.test(chip), `sound chip says on by default (“${chip.replace(/\s+/g, ' ')}”)`);
  check((await page.locator('.chip--sound').getAttribute('aria-pressed')) === 'true', 'sound toggle is aria-pressed=true');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  check((await page.evaluate(() => window.__audioCtxs)) === 0, 'no audio before a gesture (Tab navigation stays silent)');
  await page.click('#hero-title');
  await page.waitForTimeout(300);
  check((await page.evaluate(() => window.__audioCtxs)) === 1, 'first click starts the receiver audio');
  check(!/first tap/.test(await page.locator('.chip--sound').innerText()), 'sound chip drops the “starts on first tap” hint once live');
  await page.click('.chip--sound');
  check((await page.locator('.chip--sound').getAttribute('aria-pressed')) === 'false', 'visible mute works');
  await page.reload({ waitUntil: 'networkidle' });
  check(/Sound: off/.test(await page.locator('.chip--sound').innerText()), 'mute choice is remembered');
  await ctx.close();
}

// 9 — games and easter eggs
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  const problems = await watch(page);
  await page.goto(origin + '/weather/mars', { waitUntil: 'networkidle' });
  check(/Wrong planet/.test(await page.locator('.station-note').innerText()), '/weather/mars gets a station note (wrong planet)');

  // Night Shift (Kaplay)
  await page.click('text=Play Night Shift');
  await page.locator('.game-overlay button', { hasText: 'Start transmission' }).waitFor({ timeout: 15000 });
  check(await page.locator('dialog.game-dialog[open]').isVisible(), 'Night Shift opens in a modal dialog');
  await page.locator('.assist input').check();
  check(await page.evaluate(() => localStorage.getItem('klws.assist') === 'true'), 'assist mode can be switched on (and is remembered)');
  await page.locator('.game-overlay button', { hasText: 'Start transmission' }).click();
  await page.keyboard.down('ArrowUp');
  await page.waitForTimeout(1200);
  await page.keyboard.up('ArrowUp');
  await page.keyboard.down('ArrowDown');
  await page.waitForTimeout(800);
  await page.keyboard.up('ArrowDown');
  check((await page.locator('.game-overlay').count()) === 0, 'game is running (no overlay)');
  const painted = await page.evaluate(() => {
    const c = document.querySelector('.game-stage canvas');
    return c.width > 0 && c.height > 0;
  });
  check(painted, 'game canvas is sized and drawing');
  await page.screenshot({ path: shot('night-shift') });
  await axe(page, 'game dialog');
  await page.keyboard.press('Escape');
  check(!(await page.locator('dialog.game-dialog[open]').count()), 'Esc closes the game');

  // Morse Desk: decode the glyphs like a real operator would
  await page.click('text=Open the Morse Desk');
  const MORSE = { '.-': 'A', '-...': 'B', '-.-.': 'C', '-..': 'D', '.': 'E', '..-.': 'F', '--.': 'G', '....': 'H', '..': 'I', '.---': 'J', '-.-': 'K', '.-..': 'L', '--': 'M', '-.': 'N', '---': 'O', '.--.': 'P', '--.-': 'Q', '.-.': 'R', '...': 'S', '-': 'T', '..-': 'U', '...-': 'V', '.--': 'W', '-..-': 'X', '-.--': 'Y', '--..': 'Z', '-----': '0', '....-': '4' };
  for (let round = 0; round < 5; round++) {
    const glyphs = await page.locator('.morse__code li').allInnerTexts();
    const word = glyphs.map(g => MORSE[g.replace(/·/g, '.').replace(/–/g, '-')]).join('');
    await page.fill('#morse-answer', word);
    await page.press('#morse-answer', 'Enter');
    if (round === 0) check(/Correct/.test(await page.locator('.morse .phosphor-text').innerText()), `Morse Desk accepts the decoded word “${word}”`);
    await page.press('#morse-answer', 'Enter'); // next word
  }

  // Konami → phosphor
  await page.locator('#hero-title').click();
  for (const k of ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a']) await page.keyboard.press(k);
  check((await page.evaluate(() => document.documentElement.dataset.theme)) === 'phosphor', 'Konami code turns on phosphor mode');
  await page.screenshot({ path: shot('phosphor'), fullPage: true });

  // Moon → full → lullaby
  for (let i = 0; i < 8 && !(await page.locator('.lullaby-mark').count()); i++) await page.click('button.moon');
  check(await page.locator('.lullaby-mark').isVisible(), 'turning the Moon to full reveals a mark at 41.7');
  await page.evaluate(() => window.klws.tune(41.7));
  check(/Lullaby/.test(await page.locator('#bc-title').innerText()), '41.7 plays the lullaby for satellites');
  const hello = await page.evaluate(() => window.klws.hello());
  check(/Hello, listener/.test(hello), 'console egg: klws.hello() answers');

  // typing "home" focuses the way home
  await page.locator('#hero-title').click();
  await page.keyboard.type('home');
  check(await page.evaluate(() => document.activeElement?.matches('a.btn--home')), 'typing “home” focuses Back to Earth');

  const got = await page.evaluate(() => JSON.parse(localStorage.getItem('klws.stamps') || '[]'));
  const want = ['oddpath', 'operator', 'konami', 'fullmoon', 'lullaby', 'console'];
  check(want.every(id => got.includes(id)), `stamps earned: ${got.join(', ')}`, `missing: ${want.filter(id => !got.includes(id))}`);
  check((await page.locator('.stamp--got').count()) === got.length, 'stamps panel shows every stamp earned');
  const summary = await page.locator('.stamps summary').innerText();
  check(summary.includes(`${got.length} of 14 found`), `stamps collapse to a one-line summary (“${summary.replace(/\s+/g, ' ')}”)`);
  await axe(page, '404 with all eggs open');
  check(problems.length === 0, 'no errors while playing', problems.join('\n      '));
  await ctx.close();
}

await browser.close();
server.close();
console.log(failed ? `\n${failed} check(s) failed` : '\nAll browser checks passed. Screenshots in scripts/out/');
process.exit(failed ? 1 : 0);
