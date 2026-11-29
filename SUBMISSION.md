# Submission pack — KLWS 40.4 FM

Copy these into the haX.baby submission workspace. Fill in the `<…>` parts after deploying.

## 1. Public live site URL
`https://klws-404.vercel.app/`

## 2. Verified HTTP 404 broken URL (same host)
`https://klws-404.vercel.app/weather/mars` (also try `/this-does-not-exist` and `/a/b/c`)

Verify before 17:17 IST:

```bash
curl -I https://klws-404.vercel.app/this-does-not-exist   # expect: HTTP/2 404
curl -I https://klws-404.vercel.app/a/b/c                 # expect: HTTP/2 404
curl -I https://klws-404.vercel.app/                      # expect: HTTP/2 200
BASE_URL=https://klws-404.vercel.app npm test             # full status + asset check
```

In the browser: DevTools → Network → **Doc** filter, then load two invented URLs. The status should read **404**. Chrome's console will print one `Failed to load resource: 404` line for the document itself; that is the 404 working, not a broken asset.

## 3. Public repository + runnable README
`https://github.com/jerrickg456/klws-404`. The README covers the stack, `npm install && npm run preview`, the tests, and how the 404 routing works on Vercel, Netlify and Node.

## 4. Short project story
**World:** File 04-A, Haunted, "The Last Transmission".

Every missing address on our site is a dead frequency of the **Lunar Weather Service**, a tiny relay that read the Moon's weather aloud every night. Nobody ever asked for it, because the Moon's weather never changes. The night operator read it anyway, "in case someone got lost on the way to somewhere else." The lost destination is that broadcast. The 404 visitor is exactly the someone she meant, and her final message is a set of directions home.

The page is the station's receiver:
- **Instant help:** the plain-language explanation and the **Back to Earth** button come before anything else.
- **The dial:** the real tuning dial is worn smooth at 40.4. Static clears as you get closer, and the fuzzing "404" settles into focus when the final bulletin locks in.
- **Your own echo:** every made-up URL hashes to its own phantom "echo" station.
- **Return visits:** the second and third visits change the copy and unlock more.
- **The night desk:** two games. In *Night Shift* you fly the last signal from the Moon to Earth; the win screen's main button is the way home. *Morse Desk* is an accessible decoding game.
- **Fourteen stamps:** they track secrets like SOS on a Morse key, the Konami code (phosphor CRT mode), and a Moon that starts at tonight's real phase. Turned to full, the Moon reveals a hidden lullaby frequency.

**Built with:**
- Preact + Vite as a static multi-page site. `404.html` is served with a true 404 status by the host, with no SPA rewrite. The page is about 42 KB of JS with CSS inlined, and Lighthouse mobile scores it 95–97 / 100 / 100 / 100.
- React Bits components.
- Kaplay for the game, lazy-loaded so the 404 page itself stays light.
- Web Audio for all sound, synthesised live.
- A service worker for offline use.
- Playwright + axe bench tests covering every check in the judging brief, run in GitHub Actions on every push.

## 5. AI disclosure & asset credits
**AI tools used**
- **Claude Code (Anthropic, Claude Opus / Fable models)** helped read the brief, shape the concept, write the code (React, CSS, Kaplay game, Web Audio, service worker, Node server), write the test scripts, draft the Hindi and French translations, and draft the README and this pack, and build the scripted walkthrough-video recorder (scripts/video/), including the narration script.
- **Kokoro-82M (open-weight text-to-speech, run locally via kokoro-js)** voices the walkthrough narration (voices *af_heart* and *bm_george*). These are synthetic voices, not people.
- `<add any other AI tools your team used, or remove this line>`

**Open-source credits**
- React Bits (reactbits.dev) by David Haz: FuzzyText, DecryptedText, Noise, ShinyText (MIT + Commons Clause).
- Kaplay game engine (MIT).
- Preact and @preact/preset-vite (MIT); Vite (MIT).
- Test/tooling only: axe-core (MPL-2.0), playwright-core (Apache-2.0), mp4-muxer (MIT), kokoro-js + Kokoro-82M (Apache-2.0).
- "Hush, Little Baby", a traditional melody (public domain), synthesised.
- System fonts only. There are no images, external fonts, trackers or analytics.

## 6. 60-second walkthrough (optional)
File: `video-out/KLWS-404-walkthrough.mp4` (52 s, 1080p, H.264/AAC, ~28 MB). Regenerate with `npm run video`.

It is filmed from the live site, and the on-screen HTTP statuses are fetched live while filming. It is **narrated** by two synthetic **Kokoro** voices: *bm_george* as the station announcer and *af_heart* as the narrator, from the script in `scripts/video/voiceover.json`. Chapter captions are kept for viewers watching muted. Under the voice there's a soft synthesized chord bed and the station's own sound engine, both ducked while the narrator speaks, plus static-burst transitions and zoom punch-ins on the big moments.

| Chapter | What you see |
|---|---|
| Title | KLWS 40.4 FM, World 04-A Haunted, The Last Transmission |
| 01 · The lost address | A nonsense URL is typed and the custom page loads with an **HTTP 404** badge. A live HTTP check panel shows /this-does-not-exist 404, /a/b/c 404, /weather/mars 404, / 200, favicon 200. |
| 02 · Helpful first | The plain-language explanation and **Back to Earth** |
| 03 · The receiver | First click: the station’s sound fades in. Dragging the dial clears the static, it locks at 40.4, and the final bulletin decodes (stamp toast). |
| 04 · The night desk | Night Shift: flying the signal from the Moon toward Earth |
| 05 · Keyboard only | Shift+Tab to the dial, arrow keys retune it, S·O·S opens the logbook, and the Konami code turns on phosphor mode |
| 06 · The Moon | The Moon is turned to full, then 41.7 plays the lullaby for satellites (stamp toast) |
| 07 · For everyone | हिन्दी → Français → English, plus reduced motion, offline and 14 stamps |
| End card | “Lost should never mean stranded.” · klws-404.vercel.app · github.com/jerrickg456/klws-404 |
