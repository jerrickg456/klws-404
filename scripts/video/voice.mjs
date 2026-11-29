// Generates the walkthrough narration with Kokoro (open-weight neural TTS, runs locally).
//   node scripts/video/voice.mjs
// Reads scripts/video/voiceover.json → video-out/voice/NN.wav + durations.json.
// The model (~90 MB) is downloaded from Hugging Face on first run, then cached.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { KokoroTTS } from 'kokoro-js';

const OUT = new URL('../../video-out/voice/', import.meta.url);
await mkdir(OUT, { recursive: true });
const { lines } = JSON.parse(await readFile(new URL('./voiceover.json', import.meta.url), 'utf8'));
const tts = await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', { dtype: 'q8', device: 'cpu' });

// trim leading/trailing silence, keep a short natural tail
const trim = (pcm, sr) => {
  const thr = 0.01;
  let a = 0;
  let b = pcm.length - 1;
  while (a < b && Math.abs(pcm[a]) < thr) a++;
  while (b > a && Math.abs(pcm[b]) < thr) b--;
  return pcm.subarray(Math.max(0, a - sr * 0.03), Math.min(pcm.length, b + sr * 0.12));
};

const wav = (pcm, sr) => {
  const buf = Buffer.alloc(44 + pcm.length * 2);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + pcm.length * 2, 4);
  buf.write('WAVEfmt ', 8);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(sr, 24);
  buf.writeUInt32LE(sr * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(pcm.length * 2, 40);
  pcm.forEach((x, i) => buf.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(x * 32767))), 44 + i * 2));
  return buf;
};

const durations = [];
for (const [i, { voice, speed = 1, text }] of lines.entries()) {
  const out = await tts.generate(text, { voice, speed });
  const pcm = trim(out.audio, out.sampling_rate);
  await writeFile(new URL(`${String(i).padStart(2, '0')}.wav`, OUT), wav(pcm, out.sampling_rate));
  const secs = Math.round((pcm.length / out.sampling_rate) * 100) / 100;
  durations.push(secs);
  console.log(`${String(i).padStart(2, '0')}.wav ${String(secs).padStart(5)}s  ${voice.padEnd(9)} ${text}`);
}
await writeFile(new URL('durations.json', OUT), JSON.stringify(durations));
console.log(`total speech: ${durations.reduce((a, b) => a + b, 0).toFixed(1)}s`);
