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
`https://github.com/<you>/<repo>`. The README covers the stack, `npm install && npm run preview`, the tests, and how the 404 routing works on Vercel, Netlify and Node.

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
- **Claude Code (Anthropic, Claude Opus / Fable models)** helped read the brief, shape the concept, write the code (React, CSS, Kaplay game, Web Audio, service worker, Node server), write the test scripts, draft the Hindi and French translations, and draft the README and this pack.
- `<add any other AI tools your team used, or remove this line>`

**Open-source credits**
- React Bits (reactbits.dev) by David Haz: FuzzyText, DecryptedText, Noise, ShinyText (MIT + Commons Clause).
- Kaplay game engine (MIT).
- Preact and @preact/preset-vite (MIT); Vite (MIT).
- Test-only: axe-core (MPL-2.0), playwright-core (Apache-2.0).
- "Hush, Little Baby", a traditional melody (public domain), synthesised.
- System fonts only. There are no images, external fonts, trackers or analytics.

## 6. 60-second walkthrough (optional): shot list
| Time | Shot |
|---|---|
| 0:00–0:08 | Type a nonsense URL. The custom page appears. Open DevTools → Network → Doc and show **404**. |
| 0:08–0:15 | Read the headline and explanation; point at **Back to Earth**. |
| 0:15–0:28 | Click once (sound fades in). Drag the dial: static clears, the 404 sharpens, the bulletin decodes at 40.4. |
| 0:28–0:40 | Open **Night Shift** and dodge some static. Show the win screen's "Back to Earth". |
| 0:40–0:50 | Keyboard only: Tab to the dial, arrow keys, type `sos` to open the logbook, then the Konami code for phosphor mode. |
| 0:50–0:60 | Turn the Moon to full, then tune 41.7 for the lullaby. End on a fresh tab clicking "Back to Earth" to reach home. |
