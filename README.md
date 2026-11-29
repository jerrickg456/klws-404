# KLWS 40.4 FM — The Last Transmission

**404 Hackathon entry · World file 04-A: Haunted — “The Last Transmission”**

Every address that doesn't exist on this site is a dead frequency of the **Lunar Weather Service**, a tiny relay that read the Moon's weather aloud every night until it went silent. The 404 page is its receiver. Turn the dial, recover the night operator's final bulletin, and take the way home.

- Live site: `https://klws-404.vercel.app/`
- A broken URL to try: `https://klws-404.vercel.app/weather/mars`

## Run it

```bash
npm install
npm run dev        # Vite dev server (note: the dev server returns 200 for everything — use the next line to see real 404s)
npm run preview    # production build + local server on http://localhost:4040 with real HTTP 404s
```

Requires Node 20+.

## Test it

CI (`.github/workflows/ci.yml`) runs the build and both suites below on every push, using the runner’s Chrome.

```bash
npm test           # HTTP bench test: real pages 200, invented URLs → custom page + HTTP 404, no broken assets
npm run test:e2e   # browser bench test (uses your installed Chrome or Edge)
BASE_URL=https://your.site npm test   # run the status test against a deployment
```

The browser test checks what the judges said they'd check:

| Check | How |
|---|---|
| Real `404` status on two invented URLs | document response status |
| Visible way home, plain-language explanation | "Back to Earth" button + the missing path named in the text |
| Recovery link from a fresh tab with no history | new context, click "Back to Earth" → `/` returns 200; no dead "Go back" button |
| Phone | 375 px viewport, no horizontal scroll, touch tuning |
| Keyboard only | skip link, Tab order, arrow keys tune the dial, `aria-valuetext` |
| Reduced motion | `prefers-reduced-motion: reduce` → no fuzz canvas, no noise, no animations |
| No console errors / broken assets | console + network listeners on every page |
| Accessibility | axe-core: zero violations on 404, home, forecast |
| Offline | service worker serves the receiver with the network off |
| No JavaScript | plain explanation and links are in the HTML itself |
| Sound on, but silent until a gesture | no AudioContext before the first click; Tab stays silent; mute works and is remembered |
| Games & eggs | Night Shift starts, draws and closes with Esc; Morse Desk decodes; Konami, Moon, 41.7, console, “home” |

> Chrome DevTools always prints `Failed to load resource: 404` for a page whose *document* returns 404. That line is the required behaviour, not a broken asset; the tests separate the two.

## Walkthrough video

`npm run video` films the 60-second walkthrough of the **live** site and saves `video-out/KLWS-404-walkthrough.mp4` (1080p H.264/AAC). Headless Chrome frames the live site in a small “director” page (`scripts/video/`) that adds captions, a cursor and key presses.
- **Picture:** the director’s own tab, captured with `getDisplayMedia`. It refuses to record anything that isn’t that tab.
- **Sound:** the site’s own Web Audio engine (`src/shared/audio.js`), driven in sync with what’s on screen.
- **Narration:** [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M) neural TTS, run locally by `scripts/video/voice.mjs` from `scripts/video/voiceover.json`. The model downloads once on first run. A chord bed and the station's sound duck under the voice.
- **Length:** kept under 60 s. The recorder prints chapter timings and warns if a cut runs over.
- **Encoding:** WebCodecs + [mp4-muxer](https://github.com/Vanilagy/mp4-muxer).
- **Real statuses:** the HTTP statuses on screen are fetched live just before filming, and filming aborts if the live 404 isn’t real.

## How the 404 status works

The site is a static multi-page Vite build. `404.html` sits at the root of `dist/`, and every major static host serves that file **with a real HTTP 404 status** for any unknown path: Vercel, Netlify, GitHub Pages and Cloudflare Pages. There is deliberately **no SPA rewrite** (`/* → /index.html 200`), because that would turn every 404 into a 200. `server.js` is a zero-dependency Node server that behaves the same way, for local use and tests.

### Deploy

- **Vercel**: import the repo, then deploy (`vercel.json` is included).
- **Netlify**: import the repo, then deploy (`netlify.toml` is included).
- **Any Node host**: `npm run build && npm start` (honours `PORT`).

After deploying: open DevTools → Network, visit `/anything-made-up`, and check that the document row says **404**.

## What's on the page

- **Explains first, plays second.** The top of the page says in plain words what went wrong, names the missing path, and shows a big **Back to Earth** button. Someone who skips the whole interaction still knows what happened and where to go.
- **It knows the way back.** `/wether/mooon` → "Did you mean `/weather/moon`?" (Levenshtein plus word matching), a list of every live page, and a search box.
- **The receiver.** A tuning dial is a real `<input type="range">`, so keyboard, touch and screen readers all work. Static gets cleaner as you near a station, and the big "404" (React Bits FuzzyText) calms down as the signal strengthens. At **40.4** the signal locks and the final bulletin decodes (React Bits DecryptedText). The dial is worn smooth at that one frequency.
- **Every broken URL has its own echo.** Each missing path hashes to its own frequency, where a station reads out an "echo" of that exact address. Invent a different URL and you'll find a different station.
- **First visit vs third visit.** The headline changes on visit 2 ("The static remembers you") and visit 3 ("…left a light on for you"). The third visit also unlocks a P.S. from the operator, wears the dial at your own echo frequency, and lists the frequencies you've lost before. The dial also stays where you left it.
- **Hidden secret.** A numbers station on 38.6 hints at it: signal SOS (`··· ––– ···`) on the Morse key, by holding Space/Enter or pressing with a pointer. You can also type `sos` anywhere, or search for it. That unlocks the operator's logbook and a Moon Key, which the home page remembers.
- **Sound, on — but never before you act.** Sound is on by default and starts at your first click, tap or key press. Tab, Shift and Escape don’t count, so keyboard navigation stays silent. The volume is gentle and fades in, the mute button is always visible, and a mute is remembered. Everything is synthesised with the Web Audio API: static with a slow carrier drift, a click per dial step, Morse “404” on lock, and a lullaby. There are no audio files.
- **The night desk: two games.**
  - **Night Shift** (built with [Kaplay](https://kaplayjs.com/)): you are the station’s last signal. Fly it from the Moon to Earth, dodge the static, recover fragments and spell H·O·M·E. The win screen’s main button is literally the way home. Kaplay (~71 KB gzipped) is loaded only when you press Play, so it never slows the 404 page. It plays with arrow keys/WS, touch-and-hold, or on-screen buttons. It runs in a native `<dialog>` (Esc closes it), pauses when closed, and is calmer in reduced-motion mode (slower, no shake or flicker). An **assist mode** (remembered) slows the static and makes the signal impossible to lose, and progress milestones (25/50/75%) are announced to screen readers.
  - **Morse Desk**: the operator taps a word and you decode it. It’s fully accessible: the code is always shown as text, and screen readers hear it as “dit dah”. Five in a row earns a stamp.
- **Easter eggs and the operator’s stamps (14).** The stamps track every secret on the receiver, with cryptic hints, so the third visit still has something left to find:
  - SOS on the Morse key opens the logbook.
  - The Konami code turns on a green **phosphor** CRT theme.
  - The **Moon** in the sky starts at tonight’s real lunar phase and can be turned. A full moon reveals a hidden **41.7** “lullaby for satellites”.
  - Addresses like `/weather/mars`, `/admin` or `/sun` get their own station note.
  - A **night-owl** greeting appears between midnight and 5 am.
  - Typing `home` focuses the way home.
  - A console greeting for developers (`klws.hello()`, `klws.tune(40.4)`).
- **Lost in three languages.** English, हिन्दी and Français, with `<html lang>` updated to match.
- **Guestbook of the lost.** You can leave a note for the next lost listener. Notes are stored on this device only, with no tracking or backend.
- **Works offline.** A network-first service worker passes real responses (and real 404s) straight through, and serves the cached receiver only when the network is gone.
- **Silence does part of the storytelling.** After a quiet 40 seconds the night operator whispers one line, and goes quiet again the moment you move. Leave the tab and its title reads “📻 …still broadcasting”; come back and it says “📻 You came back.”
- **Calm mode.** It follows `prefers-reduced-motion` and can be toggled by hand.

## The story

The brief said a missing URL is the last frequency of a station that went silent. We asked what station would be broadcasting to nobody, and the answer was weather reports for the Moon: a forecast that never changes, read every night anyway "in case someone got lost on the way to somewhere else". That line became the emotional core. The 404 visitor is exactly that someone, and the operator's final message is literally a set of directions home.

Everything else follows that logic. Being lost means static. Getting closer to understanding means a clearer signal. The worn spot on the dial is where the operator tuned every night. Each made-up URL gets its own phantom station, because a page that never existed was "only ever dreamed of". Silence does part of the storytelling: sound is off until you ask for it.

Built with Preact (running React-style code via `preact/compat`) and Vite as a multi-page static site. The 404 page ships about 42 KB of gzipped JavaScript in total, with the stylesheet inlined. Its first paint is real, styled HTML that matches the app layout exactly, so a slow connection sees the explanation and the way home immediately, and nothing jumps when the receiver starts.

**Lighthouse (mobile, slow-4G throttling, on the 404 page): Performance 95–97 · Accessibility 100 · Best Practices 100 · SEO 100 · CLS 0.** Lighthouse refuses to audit pages that return 404, so we measured the identical page served with a 200 on an audit-only port.

## Project layout

```
404.html, index.html, weather/moon/, about/   HTML entries (with no-JS fallback content)
src/pages/NotFound.jsx                         the receiver (404 page)
src/shared/                                    i18n, routes + "did you mean", audio engine, prefs, page shell
src/components/reactbits/                      React Bits components (see credits)
src/games/                                     Night Shift (Kaplay, lazy-loaded) and Morse Desk
src/shared/stamps.js, src/pages/Extras.jsx     stamps, the Moon, station notes
public/sw.js                                   offline service worker
server.js                                      local static server with real 404s
scripts/check-status.mjs, scripts/e2e.mjs      bench tests
```

## Credits

- **[React Bits](https://reactbits.dev/)** by David Haz: FuzzyText, DecryptedText, Noise, ShinyText (MIT + Commons Clause). Installed from the React Bits registry. One local edit: DecryptedText's `motion.span` wrapper was replaced with a plain `span`, removing the `motion` dependency and saving about 45 KB gzipped.
- **[Kaplay](https://kaplayjs.com/)** game engine (MIT): Night Shift.
- [mp4-muxer](https://github.com/Vanilagy/mp4-muxer) (MIT) and [kokoro-js](https://github.com/hexgrad/kokoro) / Kokoro-82M (Apache-2.0): walkthrough video only.
- Palette from the official World file 04-A: `#12090c` blackout cabinet, `#f1e6d6` station lettering, `#ff5c61` recording ink, `#9dff7a` tuning phosphor.
- Lullaby melody: “Hush, Little Baby” (traditional, public domain), synthesised.
- [axe-core](https://github.com/dequelabs/axe-core) and [playwright-core](https://playwright.dev/) for testing only.
- System fonts only. No external fonts, images, trackers or analytics.

## AI disclosure

- **Claude Code (Anthropic)** helped read the problem statement, design the concept with us, write the React/CSS/service worker/server code and the test scripts, draft the Hindi and French translations, and draft this README.
- <!-- add any other tools your team used, or edit the line above to describe your own split of the work -->
