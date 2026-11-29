// Tiny Web Audio receiver, everything synthesised (no audio files):
// band-passed static with a slow carrier drift, a low hum that rises as a
// station comes in, Morse on lock, a tactile click per dial step, and small
// effects for the games. Browsers only allow it to start after a click or key.

const MORSE = {
  A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..', J: '.---',
  K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-',
  U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..',
  0: '-----', 1: '.----', 2: '..---', 3: '...--', 4: '....-', 5: '.....', 6: '-....', 7: '--...', 8: '---..', 9: '----.'
};
export const toMorse = word =>
  Array.from(word.toUpperCase())
    .map(ch => MORSE[ch] || '')
    .filter(Boolean);

class Radio {
  ctx = null;
  nodes = null;
  strength = 0;
  locked = false;
  morseTimer = null;
  noiseBuf = null;

  async start() {
    if (!this.ctx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx();
      const len = ctx.sampleRate * 2;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      this.noiseBuf = buf;

      const noise = ctx.createBufferSource();
      noise.buffer = buf;
      noise.loop = true;
      const band = ctx.createBiquadFilter();
      band.type = 'bandpass';
      band.frequency.value = 1800;
      band.Q.value = 0.7;
      const noiseGain = ctx.createGain();
      noiseGain.gain.value = 0;

      // slow carrier drift: the static breathes instead of hissing flat
      const drift = ctx.createOscillator();
      drift.frequency.value = 0.07;
      const driftDepth = ctx.createGain();
      driftDepth.gain.value = 260;
      drift.connect(driftDepth).connect(band.frequency);

      const hum = ctx.createOscillator();
      hum.type = 'sine';
      hum.frequency.value = 55;
      const humGain = ctx.createGain();
      humGain.gain.value = 0;

      const beep = ctx.createOscillator();
      beep.type = 'sine';
      beep.frequency.value = 640;
      const beepGain = ctx.createGain();
      beepGain.gain.value = 0;

      const master = ctx.createGain();
      master.gain.value = 0.45; // gentle by design — never a scream

      noise.connect(band).connect(noiseGain).connect(master);
      hum.connect(humGain).connect(master);
      beep.connect(beepGain).connect(master);
      master.connect(ctx.destination);
      noise.start();
      drift.start();
      hum.start();
      beep.start();
      this.ctx = ctx;
      this.nodes = { noiseGain, humGain, beepGain, master, band };

      document.addEventListener('visibilitychange', () => {
        if (!this.wanted) return;
        if (document.hidden) this.ctx.suspend();
        else this.ctx.resume();
      });
    }
    this.wanted = true;
    await this.ctx.resume();
    // fade in rather than snap on
    this.nodes.master.gain.setValueAtTime(0, this.ctx.currentTime);
    this.nodes.master.gain.linearRampToValueAtTime(0.45, this.ctx.currentTime + 1.2);
    this.setStrength(this.strength, this.locked);
  }

  stop() {
    this.wanted = false;
    this.stopMorse();
    this.ctx?.suspend();
  }

  get running() {
    return this.ctx?.state === 'running';
  }

  setStrength(s, locked = false) {
    this.strength = s;
    this.locked = locked;
    if (!this.nodes) return;
    const now = this.ctx.currentTime;
    const { noiseGain, humGain } = this.nodes;
    noiseGain.gain.setTargetAtTime(0.015 + 0.1 * (1 - s), now, 0.08);
    humGain.gain.setTargetAtTime(0.045 * s, now, 0.15);
    if (locked && this.running) this.startMorse('404');
    else this.stopMorse();
  }

  /** One-shot envelope: start `src`, send `out` (src or the end of its filter chain) to the master. */
  #shot(src, out, peak, dur) {
    try {
      const g = this.ctx.createGain();
      const t = this.ctx.currentTime;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(peak, t + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      out.connect(g).connect(this.nodes.master);
      src.start(t);
      src.stop(t + dur + 0.02);
    } catch {
      /* sound is decoration: never let it break the page */
    }
  }

  /** Tactile detent click when the dial moves one step. */
  tick() {
    if (!this.running) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 3000;
    src.connect(hp);
    this.#shot(src, hp, 0.18, 0.025);
  }

  blip(freq = 880, dur = 0.12, type = 'triangle', peak = 0.12) {
    if (!this.running) return;
    const o = this.ctx.createOscillator();
    o.type = type;
    o.frequency.value = freq;
    this.#shot(o, o, peak, dur);
  }

  burst(dur = 0.35) {
    if (!this.running) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1200;
    src.connect(lp);
    this.#shot(src, lp, 0.3, dur);
  }

  /** notes: [[freqHz, beats], ...] */
  melody(notes, beat = 0.32) {
    if (!this.running) return;
    let t = this.ctx.currentTime + 0.05;
    for (const [f, b] of notes) {
      if (f) {
        const o = this.ctx.createOscillator();
        o.type = 'sine';
        o.frequency.value = f;
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.1, t + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0001, t + b * beat * 1.6);
        o.connect(g).connect(this.nodes.master);
        o.start(t);
        o.stop(t + b * beat * 1.7);
      }
      t += b * beat;
    }
  }

  play(text, unit = 0.08) {
    if (!this.nodes || !this.running) return 0;
    const g = this.nodes.beepGain.gain;
    let t = this.ctx.currentTime + 0.05;
    for (const code of toMorse(text)) {
      for (const sym of code) {
        const d = sym === '.' ? unit : unit * 3;
        g.setValueAtTime(0.09, t);
        g.setValueAtTime(0, t + d);
        t += d + unit;
      }
      t += unit * 2;
    }
    return t - this.ctx.currentTime;
  }

  /** Telegraph key: tone while held. */
  key(down) {
    if (!this.nodes || !this.running) return;
    this.nodes.beepGain.gain.setTargetAtTime(down ? 0.1 : 0, this.ctx.currentTime, 0.005);
  }

  startMorse(text) {
    if (this.morseTimer) return;
    const loop = () => {
      const dur = this.play(text);
      this.morseTimer = setTimeout(loop, (dur + 2.2) * 1000);
    };
    loop();
  }

  stopMorse() {
    clearTimeout(this.morseTimer);
    this.morseTimer = null;
    if (!this.nodes) return;
    const g = this.nodes.beepGain.gain;
    g.cancelScheduledValues(0);
    g.setValueAtTime(0, this.ctx.currentTime);
  }
}

export const radio = new Radio();
