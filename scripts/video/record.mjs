// Records the (under) 60-second walkthrough of the LIVE site.
//   npm run video            (SITE=https://… to film another deployment)
// Headless Chrome captures ONLY its own tab while this script plays the walkthrough;
// narration is Kokoro TTS (scripts/video/voice.mjs), sound is the site's own engine.
// Output: video-out/KLWS-404-walkthrough.mp4 (1080p H.264/AAC).
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const SITE = (process.env.SITE || 'https://klws-404.vercel.app').replace(/\/$/, '');
const OUT_DIR = fileURLToPath(new URL('../../video-out/', import.meta.url));
const MAX_SECONDS = 59.5;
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
if (rows[0][1] !== 404 || rows[1][1] !== 404 || rows[3][1] !== 200) throw new Error('Live site is not returning the expected statuses — not filming.');

// 2 — narration (Kokoro, generated once and cached in video-out/voice)
const VOICE_DIR = new URL('../../video-out/voice/', import.meta.url);
if (!existsSync(new URL('durations.json', VOICE_DIR))) {
  execFileSync(process.execPath, [fileURLToPath(new URL('./voice.mjs', import.meta.url))], { stdio: 'inherit' });
}
const VOICE_LINES = JSON.parse(await readFile(new URL('durations.json', VOICE_DIR), 'utf8')).length;

// 3 — serve the director page on localhost (getDisplayMedia needs a secure context)
const html = await readFile(new URL('./director.html', import.meta.url));
const files = {
  '/director.js': new URL('./director.js', import.meta.url),
  '/mp4-muxer.js': new URL('../../node_modules/mp4-muxer/build/mp4-muxer.js', import.meta.url),
  '/audio.js': new URL('../../src/shared/audio.js', import.meta.url), // the site's own sound engine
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

const browser = await chromium.launch({
  channel: 'chrome',
  // headless: no window on your screen, no screen-size limit, and a REAL 1.5x pixel ratio
  // (viewport emulation breaks iframe layout once tab capture starts)
  headless: true,
  args: [
    '--auto-accept-this-tab-capture', // only "this tab" is auto-accepted; the director refuses anything else
    '--autoplay-policy=no-user-gesture-required',
    '--hide-scrollbars',
    '--window-size=1298,816', // → a 1280×720 page
    '--force-device-scale-factor=1.5' // → captured at 1920×1080
  ]
});
const ctx = await browser.newContext({ viewport: null, acceptDownloads: true });
const page = await ctx.newPage();
page.on('pageerror', e => console.log('page error:', e.message));
await page.goto(`http://localhost:${server.address().port}/`);
await page.waitForFunction(() => window.directorReady);

// ---------- helpers ----------
const wait = ms => page.waitForTimeout(ms);
const call = (name, ...args) => page.evaluate(([n, a]) => window[n](...a), [name, args]);
const frame = () => page.frames().find(f => f.url().startsWith(SITE));
const site = page.frameLocator('#site');

let voiceEnd = 0;
async function say(i) {
  const left = voiceEnd - Date.now();
  if (left > 0) await wait(left + 120); // never talk over the previous line
  voiceEnd = Date.now() + (await call('say', i));
}
async function voiceDone(pad = 150) {
  const left = voiceEnd - Date.now();
  if (left > 0) await wait(left + pad);
}
async function glide(x, y, ms = 500) {
  await call('cursor', x, y, ms);
  const t0 = Date.now();
  await page.mouse.move(x, y, { steps: Math.max(2, Math.round(ms / 30)) });
  const left = ms - (Date.now() - t0);
  if (left > 0) await wait(left);
}
async function centre(loc) {
  const b = await loc.boundingBox();
  return [b.x + b.width / 2, b.y + b.height / 2];
}
async function clickEl(loc, ms = 500) {
  const [x, y] = await centre(loc);
  await glide(x, y, ms);
  await call('ripple', x, y);
  await page.mouse.down();
  await page.mouse.up();
}
async function press(key, label = key, gap = 130) {
  await call('showKey', label);
  await page.keyboard.press(key);
  if (gap) await wait(gap);
}
async function scrollTo(selector, block = 'center', ms = 800) {
  await frame().evaluate(([s, b]) => document.querySelector(s)?.scrollIntoView({ behavior: 'smooth', block: b }), [selector, block]);
  await wait(ms);
}
async function punchIn(loc, scale = 1.22, hold = 1800) {
  const [x, y] = await centre(loc);
  await call('zoom', scale, x, y);
  await wait(hold);
  await call('zoom', 1);
  await wait(900); // back to 1:1 before anything is clicked
}
async function dialX(f) {
  const b = await site.locator('#dial').boundingBox();
  return [b.x + 8 + ((f - 38) / 4) * (b.width - 16), b.y + b.height / 2];
}
async function dragDial(from, to, ms) {
  const [x0, y] = await dialX(from);
  const [x1] = await dialX(to);
  await glide(x0, y, 450);
  await call('ripple', x0, y);
  await page.mouse.down();
  const steps = 14;
  const tStart = Date.now();
  for (let i = 1; i <= steps; i++) {
    const x = x0 + ((x1 - x0) * i) / steps;
    await call('cursor', x, y, ms / steps);
    await page.mouse.move(x, y);
    await call('tune', from + ((to - from) * i) / steps); // the station's sound follows the dial
    const behind = tStart + (ms * i) / steps - Date.now();
    if (behind > 0) await wait(behind);
  }
  await page.mouse.up();
}

// ---------- start recording (title card already on frame one) ----------
await call('card', 'title', true);
await wait(900);
await page.evaluate(() => {
  document.querySelector('#start').onclick = () => (window.__rec = window.startRecording());
});
await page.click('#start');
await page.waitForFunction(() => window.__rec);
const info = await page.evaluate(() => window.__rec);
if (info.surface !== 'browser') throw new Error('not a tab capture — aborting');
const T0 = Date.now();
const mark = label => console.log(`  ${((Date.now() - T0) / 1000).toFixed(1).padStart(5)}s  ${label}`);
console.log('recording:', info);
await call('removeStart');
await page.evaluate(n => window.loadVoices(n), VOICE_LINES);

// ================= THE EDIT (< 60 s) =================
mark('title');
await call('droneTo', 0.25, 1);
await call('bedTo', 0.55, 1.5);
await say(0); // George: "This is K-L-W-S. Forty point four, F-M."
await voiceDone(250);
await call('glitch');
await call('card', 'title', false);
await call('droneTo', 0.04, 2);

mark('01 lost address');
await call('caption', '01 · THE LOST ADDRESS', 'Someone follows a link that goes <b>nowhere</b>.');
await call('typeUrl', `${new URL(SITE).host}/this-does-not-exist`, 22);
await call('go', `${SITE}/this-does-not-exist`);
await site.locator('#hero-title').waitFor({ timeout: 20000 });
await call('setStatus', rows[0][1]);
await say(1); // "Every dead link… a real four-oh-four."
await call('net', true, rows);
await call('caption', '01 · THE LOST ADDRESS', 'A <b>real HTTP 404</b> — single or nested paths, every time.');
await voiceDone(400);
await call('net', false);

mark('02 helpful');
const [hx, hy] = await centre(site.locator('a.btn--home'));
await glide(hx, hy, 500);
await call('caption', '02 · HELPFUL FIRST', 'Plain words, the exact missing address, and a big way <b>home</b>.');
await say(2);
await voiceDone(350);

mark('03 receiver');
await clickEl(site.locator('#hero-title'), 350); // first gesture: the station's sound fades in
await call('soundOn');
await call('tune', 38.4);
await call('glitch');
await call('caption', '03 · THE RECEIVER', 'The broken URL is a dead frequency. <b>Tune the dial…</b>', 'top');
await say(3); // "But your lost link is a frequency… last bulletin breaks through."
await scrollTo('.receiver', 'center', 700);
await dragDial(38.4, 40.4, 2400);
await call('caption', '03 · THE RECEIVER', '…and the night operator’s <b>final bulletin</b> comes through.', 'top');
await wait(500);
await punchIn(site.locator('.tuner-output'), 1.25, 2000);

mark('04 night shift');
await call('glitch');
await scrollTo('.desk', 'start', 650);
await clickEl(site.getByRole('button', { name: 'Play Night Shift' }), 400);
const startBtn = site.getByRole('button', { name: 'Start transmission' });
await startBtn.waitFor({ timeout: 20000 });
await call('caption', '04 · THE NIGHT DESK', '<b>Night Shift</b>: carry the last signal from the Moon to Earth.');
await say(4);
await clickEl(startBtn, 350);
await call('hideCursor');
for (const [k, ms] of [['ArrowUp', 550], ['ArrowDown', 750], ['ArrowUp', 600], ['ArrowDown', 550]]) {
  await call('showKey', k === 'ArrowUp' ? '↑' : '↓');
  await page.keyboard.down(k);
  await wait(ms);
  await page.keyboard.up(k);
}
await press('Escape', 'Esc', 250);

mark('05 keyboard');
await call('caption', '05 · KEYBOARD ONLY', 'Every control works from the keyboard. The dial is a <b>real slider</b>.');
await say(5); // "Keyboard only? It all works. Signal S-O-S…"
for (let i = 0; i < 8; i++) {
  if (await frame().evaluate(() => document.activeElement?.id === 'dial')) break;
  await press('Shift+Tab', '⇧ Tab', 120);
}
await frame().evaluate(() => document.querySelector('#dial').scrollIntoView({ behavior: 'smooth', block: 'center' }));
for (const [k, l, f] of [['ArrowRight', '→', 40.5], ['ArrowRight', '→', 40.6], ['ArrowLeft', '←', 40.5], ['ArrowLeft', '←', 40.4]]) {
  await call('showKey', l);
  await page.keyboard.press(k);
  await call('tune', f);
  await wait(170);
}
await call('caption', '05 · SECRETS FOR THE CURIOUS', 'Signal <b>S·O·S</b> and the logbook opens. <b>↑↑↓↓←→←→BA</b> and it glows.', 'top');
await press('s', 'S', 140);
await press('o', 'O', 140);
await press('s', 'S', 0);
await call('sfx', 'play', 'SOS');
await wait(900);
for (const [k, l] of [['ArrowUp', '↑'], ['ArrowUp', '↑'], ['ArrowDown', '↓'], ['ArrowDown', '↓'], ['ArrowLeft', '←'], ['ArrowRight', '→'], ['ArrowLeft', '←'], ['ArrowRight', '→'], ['b', 'B'], ['a', 'A']])
  await press(k, l, 85);
await frame().evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
await wait(900);
await punchIn(site.locator('.hero__404'), 1.2, 1300);

mark('06 moon');
await call('glitch');
await call('caption', '06 · THE MOON', 'The Moon shows <b>tonight’s real phase</b>. Turn it to full…');
await say(6); // "Turn the Moon to full… and a hidden lullaby plays."
for (let i = 0; i < 8; i++) {
  if (await site.locator('.lullaby-mark').count()) break;
  await clickEl(site.locator('button.moon'), i ? 110 : 450);
  const phase = await frame().evaluate(() => Number(localStorage.getItem('klws.moon')));
  await call('sfx', 'blip', 330 + phase * 60, 0.2, 'sine', 0.08);
  await wait(120);
}
await clickEl(site.getByRole('button', { name: /Phosphor/ }), 400); // back to station colours
await scrollTo('.receiver', 'center', 650);
await dragDial(40.4, 41.7, 1300);
await call('caption', '06 · THE MOON', '…and a hidden frequency plays a <b>lullaby for satellites</b>.', 'top');
await punchIn(site.locator('.tuner-output'), 1.22, 1700);

mark('07 everyone');
await frame().evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
await wait(500);
await call('caption', '07 · FOR EVERYONE', 'Three languages · reduced motion · works offline · <b>14 stamps</b> to find.');
await say(7);
await clickEl(site.locator('button[lang="hi"]'), 400);
await wait(800);
await clickEl(site.locator('button[lang="fr"]'), 300);
await wait(700);
await clickEl(site.locator('button[lang="en"]'), 300);
await voiceDone(100);

mark('end card');
await call('caption', '', '');
await call('hideCursor');
await call('soundOff', 1);
await call('glitch');
await call('card', 'end', true);
await call('droneTo', 0.25, 1);
await call('bedTo', 0.6, 1);
await say(8); // George: "Lost should never mean stranded."
await voiceDone(700);
await call('bedTo', 0, 0.6);
await call('droneTo', 0, 0.6);
await wait(500);
mark('stop');

// ---------- save ----------
const dl = page.waitForEvent('download', { timeout: 60000 });
const result = await page.evaluate(() => window.stopRecording());
const download = await dl;
const file = OUT_DIR + 'KLWS-404-walkthrough.mp4';
await download.saveAs(file);
const seconds = (Date.now() - T0) / 1000;
console.log('frames', result.stats.encoded, 'errors', JSON.stringify(result.errors));
console.log('saved', file, `${(result.size / 1e6).toFixed(1)} MB`, `${seconds.toFixed(1)} s`);
if (seconds > MAX_SECONDS) console.log(`!! over budget: ${seconds.toFixed(1)} s > ${MAX_SECONDS} s`);

await browser.close();
server.close();
