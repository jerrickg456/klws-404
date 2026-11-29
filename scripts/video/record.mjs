// Records the 60-second walkthrough of the LIVE site.
//   node scripts/video/record.mjs            (SITE=https://… to film another deployment)
// Runs headless Chrome capturing ONLY its own tab, plays the script below,
// and saves video-out/KLWS-404-walkthrough.(mp4|webm) with the site's real audio.
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { chromium } from 'playwright-core';

const SITE = (process.env.SITE || 'https://klws-404.vercel.app').replace(/\/$/, '');
const OUT_DIR = fileURLToPath(new URL('../../video-out/', import.meta.url));
await mkdir(OUT_DIR, { recursive: true });

// 1 — real statuses, fetched right now (shown in the "live HTTP check" panel)
const probe = async path => (await fetch(SITE + path, { redirect: 'manual' })).status;
const rows = [
  ['/this-does-not-exist', await probe('/this-does-not-exist'), 'document'],
  ['/a/b/c', await probe('/a/b/c'), 'document'],
  ['/weather/mars', await probe('/weather/mars'), 'document'],
  ['/', await probe('/'), 'document'],
  ['/favicon.svg', await probe('/favicon.svg'), 'svg']
];
console.log('live statuses:', rows.map(r => `${r[0]} ${r[1]}`).join(' · '));
if (rows[0][1] !== 404 || rows[3][1] !== 200) throw new Error('Live site is not returning the expected statuses — not filming.');

// voiceover: generated offline by scripts/video/voice.ps1 (a built-in Windows voice)
const VOICE_DIR = new URL('../../video-out/voice/', import.meta.url);
if (!existsSync(new URL('durations.json', VOICE_DIR))) {
  execFileSync('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', fileURLToPath(new URL('./voice.ps1', import.meta.url))], { stdio: 'inherit' });
}
const VOICE_LINES = JSON.parse(await readFile(new URL('durations.json', VOICE_DIR), 'utf8')).length;

// 2 — serve the director page on localhost (getDisplayMedia needs a secure context)
const html = await readFile(new URL('./director.html', import.meta.url));
// the director, the MP4 muxer, and the site's OWN sound engine + routes (for the echo frequency)
const files = {
  '/director.js': new URL('./director.js', import.meta.url),
  '/mp4-muxer.js': new URL('../../node_modules/mp4-muxer/build/mp4-muxer.js', import.meta.url),
  '/audio.js': new URL('../../src/shared/audio.js', import.meta.url),
  '/routes.js': new URL('../../src/shared/routes.js', import.meta.url)
};
const server = createServer(async (req, res) => {
  if (req.url.startsWith('/voice/')) {
    const name = req.url.slice(7).replace(/[^0-9a-z.]/gi, '');
    res.writeHead(200, { 'Content-Type': 'audio/wav' });
    return res.end(await readFile(new URL(name, VOICE_DIR)));
  }
  const js = files[req.url];
  res.writeHead(200, { 'Content-Type': js ? 'text/javascript; charset=utf-8' : 'text/html; charset=utf-8' });
  res.end(js ? await readFile(js) : html);
});
await new Promise(r => server.listen(0, r));
const DIRECTOR = `http://localhost:${server.address().port}/`;

const browser = await chromium.launch({
  channel: 'chrome',
  // headless: no window on your screen, no screen-size limit, and a REAL 1.5x pixel ratio
  // (viewport emulation breaks iframe layout once tab capture starts)
  headless: true,
  // only "this tab" capture is auto-accepted; the director refuses any other surface
  args: [
    '--auto-accept-this-tab-capture',
    '--autoplay-policy=no-user-gesture-required',
    '--hide-scrollbars',
    '--window-size=1298,816', // → a 1280×720 page
    '--force-device-scale-factor=1.5' // → captured at 1920×1080
  ]
});
const ctx = await browser.newContext({ viewport: null, acceptDownloads: true });
const page = await ctx.newPage();
page.on('pageerror', e => console.log('page error:', e.message));
page.on('console', m => m.type() === 'error' && console.log('console error:', m.text(), m.location().url));
process.on('unhandledRejection', async e => {
  console.log('FAILED:', e.message.split('\n')[0]);
  await page.screenshot({ path: OUT_DIR + 'debug-failure.png' }).catch(() => {});
  await browser.close();
  process.exit(1);
});
await page.goto(DIRECTOR);
await page.waitForFunction(() => window.directorReady);

// ---------- helpers ----------
let voiceEnd = 0;
async function say(i) {
  const left = voiceEnd - Date.now();
  if (left > 0) await page.waitForTimeout(left + 150); // never talk over the previous line
  voiceEnd = Date.now() + (await page.evaluate(n => window.say(n), i));
}
async function voiceDone(pad = 200) {
  const left = voiceEnd - Date.now();
  if (left > 0) await page.waitForTimeout(left + pad);
}
const wait = ms => page.waitForTimeout(ms);
const call = (name, ...args) => page.evaluate(([n, a]) => window[n](...a), [name, args]);
const frame = () => page.frames().find(f => f.url().startsWith(SITE));
const site = page.frameLocator('#site');

async function glide(x, y, ms = 700) {
  await call('cursor', x, y, ms);
  const t0 = Date.now();
  await page.mouse.move(x, y, { steps: Math.max(2, Math.round(ms / 25)) });
  const left = ms - (Date.now() - t0);
  if (left > 0) await wait(left);
}
async function clickAt(x, y, ms = 700) {
  await glide(x, y, ms);
  await call('ripple', x, y);
  await page.mouse.down();
  await page.mouse.up();
}
async function centre(loc) {
  const b = await loc.boundingBox();
  return [b.x + b.width / 2, b.y + b.height / 2];
}
async function clickEl(loc, ms = 700) {
  const [x, y] = await centre(loc);
  await clickAt(x, y, ms);
}
async function press(key, label = key, gap = 160) {
  await call('showKey', label);
  await page.keyboard.press(key);
  await wait(gap);
}
async function scrollTo(selector, block = 'center', ms = 950) {
  await frame().evaluate(
    ([s, b]) => document.querySelector(s)?.scrollIntoView({ behavior: 'smooth', block: b }),
    [selector, block]
  );
  await wait(ms);
}
// x position on the dial for a frequency (native range input, thumb centre inset 8px)
async function dialX(f) {
  const b = await site.locator('#dial').boundingBox();
  return [b.x + 8 + ((f - 38) / 4) * (b.width - 16), b.y + b.height / 2];
}
async function dragDial(from, to, ms = 3200) {
  const [x0, y] = await dialX(from);
  const [x1] = await dialX(to);
  await glide(x0, y, 600);
  await call('ripple', x0, y);
  await page.mouse.down();
  const steps = 16;
  const tStart = Date.now();
  for (let i = 1; i <= steps; i++) {
    const x = x0 + ((x1 - x0) * i) / steps;
    await call('cursor', x, y, ms / steps);
    await page.mouse.move(x, y);
    await call('tune', from + ((to - from) * i) / steps); // the station's sound follows the dial
    const behind = tStart + (ms * i) / steps - Date.now(); // keep to the planned pace despite call overhead
    if (behind > 0) await wait(behind);
  }
  await page.mouse.up();
}

// ---------- start recording (needs a click: user activation) ----------
// title card is already up on the very first frame
await call('card', 'title', true);
await wait(900);
await page.evaluate(() => {
  document.querySelector('#start').onclick = () => (window.__rec = window.startRecording());
});
await page.click('#start');
await page.waitForFunction(() => window.__rec);
const info = await page.evaluate(() => window.__rec);
if (info.surface !== 'browser') throw new Error('not a tab capture — aborting');
console.log('recording:', info);
await call('removeStart');
console.log('voice lines (s):', JSON.stringify(await page.evaluate(n => window.loadVoices(n), VOICE_LINES)));

// ================= THE SCRIPT (~60 s) =================
// 0:00 title card
await call('card', 'title', true);
await call('droneTo', 0.3, 1.2);
await say(0);
await wait(2800);
await voiceDone(100);
await call('card', 'title', false);
await call('droneTo', 0.05, 2.5);

if (process.env.SHORT) { await call('typeUrl', 'short test run', 60); await wait(1500); }
// 0:04 the lost address
if (!process.env.SHORT) {
await call('caption', '01 · THE LOST ADDRESS', 'Someone follows a link that goes <b>nowhere</b>.');
await say(1);
await call('typeUrl', `${new URL(SITE).host}/this-does-not-exist`, 40);
await call('go', `${SITE}/this-does-not-exist`);
await page.waitForFunction(() => document.querySelector('#site').contentWindow !== null);
await site.locator('#hero-title').waitFor({ timeout: 20000 });
await call('setStatus', rows[0][1]);
await wait(1400);
await call('net', true, rows);
await call('caption', '01 · THE LOST ADDRESS', 'It answers with a <b>real HTTP 404</b> — single or nested paths, every time.');
await wait(2800);
await call('net', false);

// 0:13 helpful first
const home = site.locator('a.btn--home');
const [hx, hy] = await centre(home);
await glide(hx, hy, 800);
await call('caption', '02 · HELPFUL FIRST', 'Plain words, the exact missing address, and a big way <b>home</b>.');
await say(2);
await wait(2000);

// 0:17 the receiver
await clickEl(site.locator('#hero-title'), 500); // first gesture: the station's sound fades in
await call('soundOn');
await call('tune', 38.4);
await call('caption', '03 · THE RECEIVER', 'The broken URL is a dead frequency. <b>Tune the dial…</b>', 'top');
await say(3);
await scrollTo('.receiver');
await dragDial(38.4, 40.4, 3400);
await call('caption', '03 · THE RECEIVER', '…and the night operator’s <b>final bulletin</b> comes through.', 'top');
await wait(3500);

// 0:30 night shift
await scrollTo('.desk', 'start');
await clickEl(site.getByRole('button', { name: 'Play Night Shift' }), 600);
const startBtn = site.getByRole('button', { name: 'Start transmission' });
await startBtn.waitFor({ timeout: 20000 }).catch(async e => {
  await page.screenshot({ path: OUT_DIR + 'debug-failure.png' });
  console.log('dialog open:', await site.locator('dialog[open]').count(), '| overlay:', await site.locator('.game-overlay').allInnerTexts());
  throw e;
});
await call('caption', '04 · THE NIGHT DESK', '<b>Night Shift</b>: carry the last signal from the Moon to Earth.');
await say(4);
await clickEl(startBtn, 500);
await call('hideCursor');
setTimeout(() => call('caption', '', '').catch(() => {}), 2200); // clear the HUD once play is under way
for (const [k, ms] of [['ArrowUp', 600], ['ArrowDown', 800], ['ArrowUp', 650], ['ArrowDown', 650]]) {
  await call('showKey', k === 'ArrowUp' ? '↑' : '↓');
  await page.keyboard.down(k);
  await wait(ms);
  await page.keyboard.up(k);
}
await press('Escape', 'Esc', 500);

// 0:39 keyboard only + secrets
await call('caption', '05 · KEYBOARD ONLY', 'Every control works from the keyboard. The dial is a <b>real slider</b>.');
await say(5);
for (let i = 0; i < 8; i++) {
  const onDial = await frame().evaluate(() => document.activeElement?.id === 'dial');
  if (onDial) break;
  await press('Shift+Tab', '⇧ Tab', 170);
}
await frame().evaluate(() => document.querySelector('#dial').scrollIntoView({ behavior: 'smooth', block: 'center' }));
for (const [k, l, f, gap] of [['ArrowRight', '→', 40.5, 260], ['ArrowRight', '→', 40.6, 260], ['ArrowLeft', '←', 40.5, 260], ['ArrowLeft', '←', 40.4, 500]]) {
  await call('showKey', l);
  await page.keyboard.press(k);
  await call('tune', f);
  await wait(gap);
}
await call('caption', '05 · SECRETS FOR THE CURIOUS', 'Signal <b>S·O·S</b> and the operator’s logbook opens.', 'top');
await press('s', 'S', 220);
await press('o', 'O', 220);
await press('s', 'S', 0);
await call('sfx', 'play', 'SOS');
await wait(1500);
await call('caption', '05 · SECRETS FOR THE CURIOUS', '<b>↑ ↑ ↓ ↓ ← → ← → B A</b> — the receiver turns phosphor.');
for (const [k, l] of [['ArrowUp', '↑'], ['ArrowUp', '↑'], ['ArrowDown', '↓'], ['ArrowDown', '↓'], ['ArrowLeft', '←'], ['ArrowRight', '→'], ['ArrowLeft', '←'], ['ArrowRight', '→'], ['b', 'B'], ['a', 'A']])
  await press(k, l, 120);
await frame().evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
await wait(1800);

// 0:48 the moon
await call('caption', '06 · THE MOON', 'The Moon shows <b>tonight’s real phase</b>. Turn it to full…');
await say(6);
for (let i = 0; i < 8; i++) {
  if (await site.locator('.lullaby-mark').count()) break;
  await clickEl(site.locator('button.moon'), i ? 140 : 600);
  const phase = await frame().evaluate(() => Number(localStorage.getItem('klws.moon')));
  await call('sfx', 'blip', 330 + phase * 60, 0.2, 'sine', 0.08);
  await wait(160);
}
await clickEl(site.getByRole('button', { name: /Phosphor/ }), 600); // back to station colours
await scrollTo('.receiver');
await dragDial(40.4, 41.7, 1800);
await call('caption', '06 · THE MOON', '…and a hidden frequency plays a <b>lullaby for satellites</b>.', 'top');
await wait(2600);

// 0:55 for everyone
await frame().evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
await wait(700);
await call('caption', '07 · FOR EVERYONE', 'Three languages · reduced motion · works offline · <b>14 stamps</b> to find.');
await say(7);
await clickEl(site.locator('button[lang="hi"]'), 500);
await wait(950);
await clickEl(site.locator('button[lang="fr"]'), 350);
await wait(850);
await clickEl(site.locator('button[lang="en"]'), 350);
await wait(500);

// 0:59 end card
await call('caption', '', '');
await call('hideCursor');
await call('soundOff', 1.2);
await call('card', 'end', true);
await call('droneTo', 0.3, 1.2);
await say(8);
await voiceDone(600);
await wait(1200);
await call('droneTo', 0, 0.8);
await wait(700);

} // end of full script

// ---------- save ----------
const dl = page.waitForEvent('download', { timeout: 60000 });
const result = await page.evaluate(() => window.stopRecording());
const download = await dl;
const file = OUT_DIR + 'KLWS-404-walkthrough' + (result.type.includes('mp4') ? '.mp4' : '.webm');
await download.saveAs(file);
console.log('stats', JSON.stringify(result.stats), 'errors', JSON.stringify(result.errors));
console.log('saved', file, `${(result.size / 1e6).toFixed(1)} MB`, result.type);

await browser.close();
server.close();
