// Render the four-bar piano motif from Salamander Grand Piano samples (CC BY 3.0).
// Three takes share bars 1–3; bar 4 differs: a = unresolved (IV), b = deceptive (V→vi), resolve = V→I.
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { mkdirSync } from 'node:fs';
import { ffmpeg, resolveSrc, sources, MOTIF_SAMPLES, WORK } from './lib.mjs';

const NOTE = { C: 0, Cs: 1, Db: 1, D: 2, Ds: 3, Eb: 3, E: 4, F: 5, Fs: 6, Gb: 6, G: 7, Gs: 8, Ab: 8, A: 9, As: 10, Bb: 10, B: 11 };
const midi = (n) => { const m = /^([A-G][sb]?)(-?\d)$/.exec(n); return 12 * (+m[2] + 1) + NOTE[m[1]]; };
const BEAT = 60 / 66;

/** [note, beat, beats, velocity 0..1] */
const RH = [
  ['G4', 0, 1, 0.55], ['Bb4', 1, 1, 0.5], ['Eb5', 2, 2, 0.6],
  ['F4', 4, 1, 0.5], ['G4', 5, 1, 0.5], ['Ab4', 6, 2, 0.58],
  ['Bb4', 8, 1, 0.55], ['C5', 9, 1, 0.55], ['Bb4', 10, 1, 0.5], ['G4', 11, 1, 0.48],
];
const arp = (notes, beat, beats, v = 0.32) => notes.map((n, i) => [n, beat + i * 0.18, beats - i * 0.18, v - i * 0.02]);
const LH = [
  ...arp(['Eb2', 'Bb2', 'G3'], 0, 4),
  ...arp(['C2', 'G2', 'Eb3'], 4, 4),
  ...arp(['Ab1', 'Eb2', 'C3'], 8, 4),
];
const BAR4 = {
  a: [['Ab4', 12, 6, 0.5], ...arp(['Ab2', 'Eb3', 'Bb3', 'C4'], 12, 6, 0.3)],
  b: [['Bb4', 12, 2, 0.5], ['C5', 14, 4, 0.52], ...arp(['Bb2', 'F3', 'D4'], 12, 2, 0.3), ...arp(['C3', 'G3', 'Eb4'], 14, 4, 0.3)],
  resolve: [['F4', 12, 2, 0.5], ['Eb4', 14, 5, 0.55], ...arp(['Bb2', 'F3', 'D4'], 12, 2, 0.3), ...arp(['Eb2', 'Bb2', 'G3', 'Eb4'], 14, 5, 0.32)],
};

const SAMPLE_MIDI = MOTIF_SAMPLES.map((s) => [s, midi(s)]);
function nearest(m) {
  let best = SAMPLE_MIDI[0];
  for (const s of SAMPLE_MIDI) if (Math.abs(s[1] - m) < Math.abs(best[1] - m)) best = s;
  return { name: best[0], shift: m - best[1] };
}

export async function renderMotif(outDir) {
  const s = sources();
  mkdirSync(WORK, { recursive: true });
  const ir = path.join(WORK, 'ir-hall.wav');
  await ffmpeg(['-f', 'lavfi', '-i', 'anoisesrc=d=3:c=pink:r=44100:a=0.6:s=7', '-f', 'lavfi', '-i', 'anoisesrc=d=3:c=pink:r=44100:a=0.6:s=11',
    '-filter_complex', '[0][1]amerge=inputs=2,afade=t=out:st=0:d=3:curve=exp,highpass=f=250,lowpass=f=4500', ir]);
  const out = {};
  for (const take of ['a', 'b', 'resolve']) {
    const notes = [...RH, ...LH, ...BAR4[take]];
    const args = [];
    const chains = [];
    notes.forEach(([n, beat, beats, vel], i) => {
      const { name, shift } = nearest(midi(n));
      args.push('-i', resolveSrc(`${s.motif.samples}${name}.mp3`));
      const human = ((i * 7919) % 13) / 1000 - 0.006; // ±6 ms, deterministic
      const t = Math.max(0, beat * BEAT + human);
      const hold = beats * BEAT + 0.4;
      const rate = (44100 * 2 ** (shift / 12)).toFixed(2);
      const ms = Math.round(t * 1000);
      chains.push(`[${i}:a]asetrate=${rate},aresample=44100,atrim=0:${(hold + 1.2).toFixed(3)},afade=t=out:st=${hold.toFixed(3)}:d=1.2,volume=${vel.toFixed(3)},adelay=${ms}|${ms}[n${i}]`);
    });
    const N = notes.length;
    const irIdx = N;
    args.push('-i', ir);
    const fg = `${chains.join(';')};${notes.map((_, i) => `[n${i}]`).join('')}amix=inputs=${N}:normalize=0:duration=longest,asplit[d][w0];[w0][${irIdx}:a]afir=dry=1:wet=1:gtype=none,volume=0.07[w];[d][w]amix=inputs=2:normalize=0,highpass=f=55,equalizer=f=110:t=q:w=1:g=-5,apad=pad_dur=1,loudnorm=I=-18:TP=-1.5:LRA=11,afade=t=out:st=${(16 * BEAT + (take === 'a' ? 2.5 : 3)).toFixed(2)}:d=2.5[o]`;
    const dur = (16 * BEAT + (take === 'a' ? 5 : 5.5)).toFixed(2);
    const file = path.join(outDir, `motif-${take}.wav`);
    await ffmpeg([...args, '-filter_complex', fg, '-map', '[o]', '-t', dur, '-ar', '44100', file]);
    out[take] = file;
  }
  return out;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const dir = path.join(WORK, 'motif');
  mkdirSync(dir, { recursive: true });
  console.log(await renderMotif(dir));
}
