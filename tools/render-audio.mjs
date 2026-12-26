// Controlla e ascolta la musica e gli effetti fuori dal gioco:
// node tools/render-audio.mjs [nome,nome...|tutto] [cartella]
// Stampa durata, estensione e volume, e gli urti di semitono tra le voci. Con una cartella salva anche i WAV (fuori dal repo).
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createServer } from 'vite';

const [names = 'tutto', dir] = process.argv.slice(2);
const server = await createServer({ server: { middlewareMode: true, ws: false, hmr: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true }, cacheDir: `node_modules/.vite-preview-${process.pid}` });
const load = (path) => server.ssrLoadModule(path);
const { TRACKS, SOUND_BANK } = await load('/src/audio/library.ts');
const { renderTrack, renderSound, RATE } = await load('/src/audio/synth.ts');
const { parse, stepSeconds, lengthOf } = await load('/src/audio/score.ts');
await server.close();

const db = (v) => (20 * Math.log10(v || 1e-9)).toFixed(1);
const NAMES = ['c', 'c#', 'd', 'd#', 'e', 'f', 'f#', 'g', 'g#', 'a', 'a#', 'b'];
const label = (midi) => `${NAMES[midi % 12]}${Math.floor(midi / 12) - 1}`;
const stats = (sides) => { let peak = 0; let sum = 0; let n = 0; for (const s of sides) for (const v of s) { peak = Math.max(peak, Math.abs(v)); sum += v * v; n += 1; } return `picco ${db(peak)} dB, medio ${db(Math.sqrt(sum / n))} dB`; };
/** Quanto è brillante: la frequenza media, stimata dai passaggi per lo zero. */
const bright = (s) => { let n = 0; for (let i = 1; i < s.length; i += 1) if ((s[i] >= 0) !== (s[i - 1] >= 0)) n += 1; return Math.round((n / 2 / s.length) * RATE); };
function wav(sides) {
  const n = sides[0].length; const c = sides.length; const b = Buffer.alloc(44 + n * c * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * c * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(c, 22); b.writeUInt32LE(RATE, 24); b.writeUInt32LE(RATE * c * 2, 28); b.writeUInt16LE(c * 2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * c * 2, 40);
  for (let i = 0; i < n; i += 1) sides.forEach((s, k) => b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, s[i])) * 32767), 44 + (i * c + k) * 2));
  return b;
}
/** Semitoni (o none minori) che suonano insieme per almeno un ottavo, tra voci diverse. */
function clashes(track) {
  const all = track.voices.flatMap((voice, v) => (voice.wave === 'drums' || voice.wave === 'noise' ? [] : parse(voice, track.bar).notes.flatMap(({ at, length, pitches }) => pitches.map((p) => ({ v, at, end: at + length, p })))));
  const found = [];
  all.forEach((a, i) => { for (const b of all.slice(i + 1)) {
    const from = Math.max(a.at, b.at); const shared = Math.min(a.end, b.end) - from; const gap = Math.abs(a.p - b.p);
    if (a.v !== b.v && shared >= 2 && (gap === 1 || gap === 13)) found.push(`battuta ${Math.floor(from / track.bar)}+${from % track.bar}: ${label(a.p)}(voce ${a.v}) con ${label(b.p)}(voce ${b.v}) per ${shared}`);
  } });
  return found;
}
if (dir) mkdirSync(dir, { recursive: true });
const wanted = names === 'tutto' ? [...Object.keys(TRACKS), ...Object.keys(SOUND_BANK)] : names.split(',');
let failed = 0;
for (const id of wanted) {
  const track = TRACKS[id]; const sound = SOUND_BANK[id];
  try {
    if (track) {
      const started = performance.now(); const { left, right, loop } = renderTrack(track); const took = performance.now() - started;
      const bars = lengthOf(track) / track.bar;
      console.log(`${id}: ${bars} battute, ${(bars * track.bar * stepSeconds(track.bpm)).toFixed(1)} s${loop?.start ? `, ciclo da ${loop.start.toFixed(1)} s` : ''}, ${stats([left, right])}, brillantezza ${bright(left)} Hz, calcolo ${took.toFixed(0)} ms`);
      track.voices.forEach((voice, i) => { if (voice.wave === 'drums') return; const p = parse(voice, track.bar).notes.flatMap(({ pitches }) => pitches); if (p.length) console.log(`  voce ${i} ${voice.wave}: ${label(Math.min(...p))}-${label(Math.max(...p))}, ${p.length} note`); });
      const bad = clashes(track); bad.slice(0, 12).forEach((line) => console.log(`  urto, ${line}`)); if (bad.length > 12) console.log(`  e altri ${bad.length - 12} urti`);
      if (dir) writeFileSync(join(dir, `${id}.wav`), wav([left, right]));
    } else if (sound) {
      const samples = renderSound(sound);
      console.log(`${id}: ${Math.round((samples.length / RATE) * 1000)} ms, ${stats([samples])}, brillantezza ${bright(samples)} Hz`);
      if (dir) writeFileSync(join(dir, `${id}.wav`), wav([samples]));
    } else throw new Error('non esiste ancora');
  } catch (error) { failed += 1; console.log(`${id}: ERRORE, ${error.message}`); }
}
process.exitCode = failed ? 1 : 0;
