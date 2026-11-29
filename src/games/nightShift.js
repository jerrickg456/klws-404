// NIGHT SHIFT — a Kaplay mini-game. You are the station's last signal, a
// phosphor pulse travelling from the Moon relay to Earth. Dodge the static,
// recover fragments, spell H·O·M·E. Reaching Earth is, literally, the way home.
//
// Loaded lazily (dynamic import) the first time someone presses Play, so the
// engine never slows down the 404 page itself.
import kaplay from 'kaplay';

const W = 640;
const H = 360;
const BONE = [241, 230, 214];
const INK = [255, 92, 97];
const PHOSPHOR = [157, 255, 122];
const WORD = 'HOME';

export function createNightShift({ canvas, input, getCalm, getAssist = () => false, labels, onEvent, sfx }) {
  const k = kaplay({
    canvas,
    global: false,
    width: W,
    height: H,
    stretch: true,
    letterbox: true,
    background: [18, 9, 12],
    pixelDensity: Math.min(2, window.devicePixelRatio || 1),
    crisp: false,
    debug: false,
    font: 'monospace',
    touchToMouse: true
  });

  const col = c => k.rgb(c[0], c[1], c[2]);

  k.scene('idle', () => {
    k.add([
      {
        draw() {
          k.drawText({ text: 'NIGHT SHIFT', pos: k.vec2(W / 2, H / 2 - 14), size: 34, anchor: 'center', color: col(BONE) });
          k.drawText({ text: 'KLWS · 40.4', pos: k.vec2(W / 2, H / 2 + 24), size: 14, anchor: 'center', color: col(INK) });
        }
      }
    ]);
  });

  k.scene('play', () => {
    const calm = getCalm();
    const assist = getAssist(); // slower static, and the signal can't be lost
    const DURATION = calm || assist ? 60 : 48; // seconds from Moon to Earth
    const speedScale = assist ? 0.6 : calm ? 0.72 : 1;
    let milestone = 0; // 25 / 50 / 75 % — spoken for screen reader users
    let t = 0;
    let lives = 3;
    let score = 0;
    let invuln = 0;
    let got = 0; // letters of HOME collected
    let over = false;
    let spawnT = 1.2;
    let fragT = 0.6;
    let letterT = 4;
    const progress = () => Math.min(1, t / DURATION);

    const stars = Array.from({ length: 80 }, () => ({ x: k.rand(0, W), y: k.rand(0, H), z: k.rand(0.2, 1) }));
    const trail = [];

    // --- backdrop: stars, the Moon receding, Earth arriving -------------
    k.add([
      k.z(-10),
      {
        update() {
          for (const s of stars) {
            s.x -= s.z * 40 * k.dt() * (over ? 0.2 : 1);
            if (s.x < 0) s.x += W;
          }
        },
        draw() {
          for (const s of stars) k.drawRect({ pos: k.vec2(s.x, s.y), width: 2, height: 2, color: col(BONE), opacity: 0.25 + s.z * 0.5 });
          const p = progress();
          const mx = 70 - p * 420;
          if (mx > -120) {
            k.drawCircle({ pos: k.vec2(mx, 200), radius: 80, color: k.rgb(205, 198, 182) });
            k.drawCircle({ pos: k.vec2(mx - 22, 180), radius: 12, color: k.rgb(170, 163, 148) });
            k.drawCircle({ pos: k.vec2(mx + 18, 236), radius: 9, color: k.rgb(170, 163, 148) });
          }
          if (p > 0.62) {
            const ex = W + 110 - ((p - 0.62) / 0.38) * 210;
            k.drawCircle({ pos: k.vec2(ex, 190), radius: 70, color: k.rgb(52, 104, 196) });
            k.drawCircle({ pos: k.vec2(ex - 18, 170), radius: 26, color: k.rgb(86, 160, 96) });
            k.drawCircle({ pos: k.vec2(ex + 22, 214), radius: 17, color: k.rgb(86, 160, 96) });
            k.drawCircle({ pos: k.vec2(ex, 190), radius: 76, color: k.rgb(120, 180, 255), opacity: 0.12 });
          }
        }
      }
    ]);

    // --- the signal ------------------------------------------------------
    const player = k.add([
      k.pos(120, H / 2),
      k.circle(8),
      k.color(col(PHOSPHOR)),
      k.anchor('center'),
      k.area({ shape: new k.Rect(k.vec2(-6, -6), 12, 12) }),
      k.opacity(1),
      k.z(5),
      'player'
    ]);

    k.add([
      k.z(4),
      {
        draw() {
          trail.forEach((p, i) =>
            k.drawCircle({ pos: p, radius: 2 + (i / trail.length) * 5, color: col(PHOSPHOR), opacity: (i / trail.length) * 0.35 })
          );
        }
      }
    ]);

    player.onUpdate(() => {
      if (over) return;
      let dir = 0;
      if (k.isKeyDown('up') || k.isKeyDown('w') || input.up) dir -= 1;
      if (k.isKeyDown('down') || k.isKeyDown('s') || input.down) dir += 1;
      if (k.isMouseDown()) dir += k.mousePos().y < player.pos.y ? -1 : 1;
      dir = Math.max(-1, Math.min(1, dir));
      player.pos.y = k.clamp(player.pos.y + dir * 250 * k.dt(), 34, H - 22);
      trail.push(player.pos.clone());
      if (trail.length > 14) trail.shift();
      for (const p of trail) p.x -= 140 * k.dt();
      if (invuln > 0) {
        invuln -= k.dt();
        player.opacity = calm ? 0.5 : Math.floor(t * 18) % 2 ? 0.25 : 1;
      } else player.opacity = 1;
    });

    // --- spawners --------------------------------------------------------
    const spawnStatic = () => {
      const h = k.rand(28, 64 + progress() * 40);
      const s = k.add([
        k.pos(W + 40, k.rand(40, H - 30)),
        k.rect(k.rand(16, 30), h),
        k.anchor('center'),
        k.color(col(INK)),
        k.opacity(0.9),
        k.area(),
        k.move(k.vec2(-1, 0), (170 + progress() * 190) * speedScale),
        k.offscreen({ destroy: true, distance: 120 }),
        'static'
      ]);
      if (!calm) s.onUpdate(() => (s.opacity = 0.55 + Math.random() * 0.45));
    };
    const spawnFrag = () =>
      k.add([
        k.pos(W + 30, k.rand(40, H - 30)),
        k.rect(7, 7),
        k.anchor('center'),
        k.color(col(BONE)),
        k.area(),
        k.move(k.vec2(-1, 0), 150 * speedScale),
        k.offscreen({ destroy: true, distance: 120 }),
        'frag'
      ]);
    const spawnLetter = () =>
      k.add([
        k.pos(W + 30, k.rand(60, H - 50)),
        k.text(WORD[got], { size: 24 }),
        k.anchor('center'),
        k.color(col(PHOSPHOR)),
        k.area(),
        k.move(k.vec2(-1, 0), 140 * speedScale),
        k.offscreen({ destroy: true, distance: 120 }),
        'letter'
      ]);

    k.onUpdate(() => {
      if (over) return;
      t += k.dt();
      spawnT -= k.dt();
      fragT -= k.dt();
      letterT -= k.dt();
      if (spawnT <= 0) {
        spawnStatic();
        spawnT = k.rand(0.5, 0.95) * (1 - progress() * 0.45) / speedScale;
      }
      if (fragT <= 0) {
        spawnFrag();
        fragT = k.rand(0.6, 1.1);
      }
      if (letterT <= 0 && got < WORD.length) {
        spawnLetter();
        letterT = k.rand(6, 9);
      }
      const pct = Math.floor(progress() * 4) * 25;
      if (pct > milestone && pct < 100) {
        milestone = pct;
        onEvent('progress', { n: pct });
      }
      if (progress() >= 1) end(true);
    });

    // --- collisions ------------------------------------------------------
    player.onCollide('static', s => {
      if (invuln > 0 || over) return;
      s.destroy();
      if (!assist) lives -= 1;
      invuln = 1.3;
      sfx.burst();
      if (!calm) k.shake(7);
      onEvent('hit', { lives });
      if (lives <= 0) end(false);
    });
    player.onCollide('frag', f => {
      f.destroy();
      score += 1;
      sfx.blip(988, 0.07);
    });
    player.onCollide('letter', l => {
      l.destroy();
      got += 1;
      sfx.blip(523 + got * 130, 0.18, 'sine');
      if (got === WORD.length) onEvent('home');
    });

    // --- HUD ---------------------------------------------------------------
    k.add([
      k.z(100),
      k.fixed(),
      {
        draw() {
          const p = progress();
          k.drawText({ text: labels.moon, pos: k.vec2(16, 12), size: 11, color: col(BONE) });
          k.drawText({ text: labels.earth, pos: k.vec2(W - 16, 12), size: 11, color: col(BONE), anchor: 'topright' });
          k.drawLine({ p1: k.vec2(64, 18), p2: k.vec2(W - 74, 18), width: 2, color: k.rgb(80, 64, 66) });
          k.drawLine({ p1: k.vec2(64, 18), p2: k.vec2(64 + (W - 138) * p, 18), width: 2, color: col(PHOSPHOR) });
          k.drawCircle({ pos: k.vec2(64 + (W - 138) * p, 18), radius: 4, color: col(PHOSPHOR) });

          k.drawText({ text: labels.signal, pos: k.vec2(16, H - 22), size: 11, color: col(BONE) });
          for (let i = 0; i < 3; i++)
            k.drawRect({
              pos: k.vec2(76 + i * 10, H - 12 - (i + 1) * 5),
              width: 6,
              height: (i + 1) * 5,
              color: i < lives ? col(PHOSPHOR) : k.rgb(70, 60, 62)
            });
          Array.from(WORD).forEach((ch, i) =>
            k.drawText({
              text: ch,
              pos: k.vec2(W - 90 + i * 20, H - 26),
              size: 16,
              color: i < got ? col(PHOSPHOR) : k.rgb(90, 80, 80)
            })
          );
          k.drawText({ text: `◆ ${score}`, pos: k.vec2(W / 2, H - 24), size: 13, color: col(BONE), anchor: 'top' });
        }
      }
    ]);

    function end(win) {
      if (over) return;
      over = true;
      k.get('static').forEach(o => o.destroy());
      if (win) sfx.win();
      onEvent(win ? 'win' : 'lose', { score, home: got === WORD.length });
    }
  });

  k.go('idle');

  return {
    start() {
      k.debug.paused = false;
      k.go('play');
      canvas.focus();
    },
    pause() {
      k.debug.paused = true;
    },
    resume() {
      k.debug.paused = false;
      canvas.focus();
    }
  };
}
