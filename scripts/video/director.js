// Director logic for the walkthrough video (see record.mjs).
// Picture: this tab, captured with getDisplayMedia (tab only — anything else is refused).
// Sound:   the site's OWN Web Audio engine (src/shared/audio.js), driven in sync with
//          what happens on screen, recorded straight from Web Audio (works headless).
// Both are stamped with one clock and muxed into a proper MP4 with WebCodecs.
import { radio } from '/audio.js';
import { echoFrequency } from '/routes.js';

const $ = s => document.querySelector(s);
const GAIN = 4; // lift the station's gentle listening level for video, soft-limited
const LULLABY_TUNE = [
  [392, 1], [523, 1], [523, 1], [587, 1], [659, 1], [659, 1], [587, 1], [523, 2],
  [0, 1], [440, 1], [494, 1], [523, 1], [494, 1], [440, 1], [392, 3]
];

let stream, muxer, venc, aenc, drone, dest, duck, voiceGain, t0, recording = false;
const voices = [];
const pumps = [];
const stats = { read: 0, encoded: 0, small: 0, queueFull: 0, chunks: 0, maxQueue: 0, sizes: new Set() };
const errors = [];

// ---------------- the station's sound, mirrored from the site ----------------
const STATIONS = [];
function setPath(path) {
  STATIONS.length = 0;
  STATIONS.push({ id: 'bulletin', f: 40.4 }, { id: 'numbers', f: 38.6 }, { id: 'lullaby', f: 41.7 }, { id: 'echo', f: echoFrequency(path) });
}
setPath('/this-does-not-exist');
let lastF = null;
let lastLock = null;

window.soundOn = () => {
  // the site fades in on the visitor's first click — so does the video
  const g = radio.nodes.master.gain;
  g.cancelScheduledValues(radio.ctx.currentTime);
  g.setValueAtTime(0, radio.ctx.currentTime);
  g.linearRampToValueAtTime(0.45, radio.ctx.currentTime + 1.2);
};
window.soundOff = (secs = 1) => {
  const g = radio.nodes.master.gain;
  g.cancelScheduledValues(radio.ctx.currentTime);
  g.setValueAtTime(g.value, radio.ctx.currentTime);
  g.linearRampToValueAtTime(0, radio.ctx.currentTime + secs);
  radio.stopMorse();
};
window.tune = f => {
  f = Math.round(f * 10) / 10;
  if (lastF !== null && f !== lastF) radio.tick();
  lastF = f;
  const near = STATIONS.reduce((b, s) => (Math.abs(f - s.f) < Math.abs(f - b.f) ? s : b));
  const d = Math.abs(f - near.f);
  const strength = Math.max(0, 1 - d / 0.35);
  const locked = d < 0.05;
  radio.setStrength(strength, locked && near.id !== 'lullaby');
  if (locked && lastLock !== near.id && near.id === 'lullaby') radio.melody(LULLABY_TUNE);
  lastLock = locked ? near.id : null;
};
window.sfx = (name, ...a) => radio[name](...a);

// ---------------- drone under the title cards ----------------
function startDrone(ctx) {
  const out = ctx.createGain();
  out.gain.value = 0;
  out.connect(duck);
  [55, 82.4, 110].forEach((f, i) => {
    const o = ctx.createOscillator();
    o.type = i === 2 ? 'triangle' : 'sine';
    o.frequency.value = f;
    const g = ctx.createGain();
    g.gain.value = [0.5, 0.25, 0.08][i] * 0.25;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.08 + i * 0.03;
    const lg = ctx.createGain();
    lg.gain.value = 1.5;
    lfo.connect(lg).connect(o.frequency);
    o.connect(g).connect(out);
    o.start();
    lfo.start();
  });
  drone = out;
}
window.droneTo = (v, secs = 1.5) => {
  if (!drone) return;
  const g = drone.gain;
  const now = radio.ctx.currentTime;
  g.cancelScheduledValues(now);
  g.setValueAtTime(g.value, now);
  g.linearRampToValueAtTime(v, now + secs);
};

// ---------------- music bed: slow Am–F–C–G pad, ducked under the voice ----------------
let bed;
function startBed(ctx) {
  bed = ctx.createGain();
  bed.gain.value = 0;
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 1000;
  lp.connect(bed).connect(duck);
  const chords = [[220, 261.63, 329.63], [174.61, 220, 261.63], [130.81, 196, 261.63], [196, 246.94, 293.66]];
  const len = 3.4;
  const t0 = ctx.currentTime + 0.05;
  for (let k = 0; k < 22; k++) {
    const notes = chords[k % 4];
    const start = t0 + k * len;
    [...notes, notes[0] / 2].forEach((f, j) => {
      const o = ctx.createOscillator();
      o.type = j === 3 ? 'sine' : 'triangle';
      o.frequency.value = f;
      o.detune.value = (j - 1) * 4;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, start);
      g.gain.linearRampToValueAtTime(j === 3 ? 0.07 : 0.04, start + 0.9);
      g.gain.setValueAtTime(j === 3 ? 0.07 : 0.04, start + len - 0.2);
      g.gain.linearRampToValueAtTime(0, start + len + 0.7);
      o.connect(g).connect(lp);
      o.start(start);
      o.stop(start + len + 0.8);
    });
  }
}
window.bedTo = (v, secs = 1.2) => {
  if (!bed) return;
  const g = bed.gain, now = radio.ctx.currentTime;
  g.cancelScheduledValues(now);
  g.setValueAtTime(g.value, now);
  g.linearRampToValueAtTime(v, now + secs);
};

// ---------------- transitions + punch-ins ----------------
window.glitch = () => {
  const el = $('#glitch');
  el.classList.remove('on');
  void el.offsetWidth;
  el.classList.add('on');
  // a short burst of static, routed with the rest of the mix
  const ctx = radio.ctx;
  const src = ctx.createBufferSource();
  src.buffer = radio.noiseBuf;
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = 2200;
  const g = ctx.createGain();
  const t = ctx.currentTime;
  g.gain.setValueAtTime(0.16, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
  src.connect(bp).connect(g).connect(duck);
  src.start(t);
  src.stop(t + 0.32);
};
window.zoom = (scale = 1, ox = 640, oy = 360) => {
  const s = $('#site');
  s.style.transformOrigin = `${ox}px ${oy - 46}px`;
  s.style.transform = scale === 1 ? '' : `scale(${scale})`;
};

// ---------------- voiceover ----------------
window.loadVoices = async n => {
  for (let i = 0; i < n; i++) {
    const ab = await (await fetch(`/voice/${String(i).padStart(2, '0')}.wav`)).arrayBuffer();
    voices.push(await radio.ctx.decodeAudioData(ab));
  }
  return voices.map(v => Math.round(v.duration * 100) / 100);
};
const duckTo = (v, secs) => {
  const g = duck.gain, now = radio.ctx.currentTime;
  g.cancelScheduledValues(now);
  g.setValueAtTime(g.value, now);
  g.linearRampToValueAtTime(v, now + secs);
};
window.say = i => {
  const src = radio.ctx.createBufferSource();
  src.buffer = voices[i];
  src.connect(voiceGain);
  duckTo(0.35, 0.15); // the station steps back while the operator speaks
  src.onended = () => duckTo(1, 0.6);
  src.start();
  return Math.round(voices[i].duration * 1000);
};

// ---------------- recording ----------------
window.startRecording = async () => {
  await radio.start();
  radio.nodes.master.gain.cancelScheduledValues(0);
  radio.nodes.master.gain.setValueAtTime(0, radio.ctx.currentTime); // silent until the first click
  const ctx = radio.ctx;
  dest = ctx.createMediaStreamDestination();
  duck = ctx.createGain();
  duck.connect(ctx.destination);
  duck.connect(dest);
  radio.nodes.master.disconnect();
  radio.nodes.master.connect(duck);
  voiceGain = ctx.createGain();
  voiceGain.gain.value = 0.22; // the recorder lifts the whole mix ~4x
  voiceGain.connect(ctx.destination);
  voiceGain.connect(dest);
  startDrone(ctx);
  startBed(ctx);

  stream = await navigator.mediaDevices.getDisplayMedia({
    video: { frameRate: 30, width: { ideal: 1920, max: 1920 }, height: { ideal: 1080, max: 1080 } },
    audio: false,
    preferCurrentTab: true,
    selfBrowserSurface: 'include',
    surfaceSwitching: 'exclude'
  });
  const vt = stream.getVideoTracks()[0];
  const vs = vt.getSettings();
  // privacy guard: never record a window or the whole screen
  if (vs.displaySurface !== 'browser') {
    stream.getTracks().forEach(t => t.stop());
    throw new Error(`Refusing to record: capture surface is "${vs.displaySurface}", not this tab.`);
  }
  const W = vs.width & ~1;
  const H = vs.height & ~1;
  const at = dest.stream.getAudioTracks()[0];
  const ar = new MediaStreamTrackProcessor({ track: at }).readable.getReader();
  const first = (await ar.read()).value;
  const sr = first.sampleRate;
  const ch = Math.min(2, first.numberOfChannels);

  muxer = new Mp4Muxer.Muxer({
    target: new Mp4Muxer.ArrayBufferTarget(),
    video: { codec: 'avc', width: W, height: H, frameRate: 30 },
    audio: { codec: 'aac', sampleRate: sr, numberOfChannels: ch },
    fastStart: 'in-memory',
    firstTimestampBehavior: 'offset'
  });
  venc = new VideoEncoder({ output: (c, m) => { stats.chunks++; muxer.addVideoChunk(c, m); }, error: e => errors.push(e.message) });
  venc.configure({ codec: 'avc1.640028', width: W, height: H, bitrate: 6_000_000, framerate: 30, latencyMode: 'quality' });
  aenc = new AudioEncoder({ output: (c, m) => muxer.addAudioChunk(c, m), error: e => errors.push(e.message) });
  aenc.configure({ codec: 'mp4a.40.2', sampleRate: sr, numberOfChannels: ch, bitrate: 192_000 });

  t0 = performance.now();
  recording = true;
  const now = () => Math.round((performance.now() - t0) * 1000); // one clock for both tracks (µs)

  const vr = new MediaStreamTrackProcessor({ track: vt }).readable.getReader();
  pumps.push(
    (async () => {
      let lastKey = -Infinity;
      for (;;) {
        const { value: f, done } = await vr.read();
        if (done) break;
        if (!recording) { f.close(); break; }
        const ts = now();
        stats.read++;
        stats.sizes.add(f.codedWidth + "x" + f.codedHeight + "/" + f.displayWidth + "x" + f.displayHeight);
        stats.maxQueue = Math.max(stats.maxQueue, venc.encodeQueueSize);
        if (f.codedWidth < W || f.codedHeight < H) stats.small++;
        else if (venc.encodeQueueSize >= 12) stats.queueFull++;
        if (f.codedWidth >= W && f.codedHeight >= H && venc.encodeQueueSize < 12) {
          stats.encoded++;
          const frame = new VideoFrame(f, { timestamp: ts });
          const key = ts - lastKey > 2_000_000;
          if (key) lastKey = ts;
          venc.encode(frame, { keyFrame: key });
          frame.close();
        }
        f.close();
      }
    })()
  );

  let samples = 0;
  const audioStart = now();
  const encodeAudio = a => {
    const n = a.numberOfFrames;
    const data = new Float32Array(n * ch);
    for (let c = 0; c < ch; c++) a.copyTo(data.subarray(c * n, (c + 1) * n), { planeIndex: Math.min(c, a.numberOfChannels - 1), format: 'f32-planar' });
    for (let i = 0; i < data.length; i++) data[i] = Math.tanh(data[i] * GAIN);
    const out = new AudioData({ format: 'f32-planar', sampleRate: sr, numberOfFrames: n, numberOfChannels: ch, timestamp: audioStart + Math.round((samples / sr) * 1e6), data });
    samples += n;
    a.close();
    aenc.encode(out);
    out.close();
  };
  encodeAudio(first);
  pumps.push(
    (async () => {
      for (;;) {
        const { value: a, done } = await ar.read();
        if (done) break;
        if (!recording) { a.close(); break; }
        encodeAudio(a);
      }
    })()
  );
  return { surface: vs.displaySurface, width: W, height: H, sampleRate: sr, channels: ch };
};

window.stopRecording = async () => {
  recording = false;
  stream.getTracks().forEach(t => t.stop());
  dest.stream.getTracks().forEach(t => t.stop());
  await Promise.all(pumps);
  await venc.flush();
  await aenc.flush();
  muxer.finalize();
  const blob = new Blob([muxer.target.buffer], { type: 'video/mp4' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'walkthrough.mp4';
  document.body.appendChild(a);
  a.click();
  return { size: blob.size, type: 'video/mp4', errors, stats: { ...stats, sizes: [...stats.sizes] } };
};

// ---------------- stage helpers ----------------
window.card = (id, on) => $('#' + id).classList.toggle('on', on);
window.caption = (tag, html, pos = 'bottom') => {
  const c = $('#cap');
  if (!html) return c.classList.remove('on');
  const wasOn = c.classList.contains('on');
  c.classList.remove('on');
  setTimeout(() => {
    $('#captag').textContent = tag;
    $('#captxt').innerHTML = html;
    c.classList.toggle('top', pos === 'top');
    c.classList.add('on');
  }, wasOn ? 320 : 0);
};
window.typeUrl = async (text, ms = 55) => {
  $('#status').className = '';
  $('#urltext').textContent = '';
  for (const ch of text) {
    $('#urltext').textContent += ch;
    radio.tick();
    await new Promise(r => setTimeout(r, ms));
  }
};
window.setStatus = code => {
  const s = $('#status');
  s.textContent = code ? `HTTP ${code}` : '';
  s.className = code ? `s${code}` : '';
};
window.go = url => ($('#site').src = url);
window.net = (on, rows = []) => {
  const n = $('#net');
  n.classList.toggle('on', on);
  if (!on) return;
  n.querySelectorAll('.row:not(.head)').forEach(r => r.remove());
  rows.forEach(([path, code, type], i) => {
    const r = document.createElement('div');
    r.className = 'row';
    r.innerHTML = `<span>${path}</span><span class="code c${code}">${code}</span><span>${type}</span>`;
    n.appendChild(r);
    setTimeout(() => r.classList.add('show'), 500 + i * 420);
  });
};
window.cursor = (x, y, ms = 600) => {
  const c = $('#cursor');
  c.classList.add('on');
  c.style.transitionDuration = ms + 'ms';
  c.style.left = x + 'px';
  c.style.top = y + 'px';
};
window.hideCursor = () => $('#cursor').classList.remove('on');
window.ripple = (x, y) => {
  const r = document.createElement('div');
  r.className = 'ripple';
  r.style.left = x + 'px';
  r.style.top = y + 'px';
  document.body.appendChild(r);
  setTimeout(() => r.remove(), 700);
};
window.showKey = label => {
  const k = document.createElement('div');
  k.className = 'key';
  k.textContent = label;
  const wrap = $('#keys');
  wrap.appendChild(k);
  while (wrap.children.length > 6) wrap.firstChild.remove();
  setTimeout(() => k.remove(), 1600);
};
window.removeStart = () => $('#start').remove();
window.directorReady = true;
