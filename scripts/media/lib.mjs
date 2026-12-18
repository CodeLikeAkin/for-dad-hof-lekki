// Shared helpers for the media pipeline (Node 24, no deps beyond sharp/thumbhash in build).
import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const STOCK = path.join(ROOT, 'media-src/stock');
export const OUT = path.join(ROOT, 'public/media');
export const WORK = path.join(ROOT, 'media-src/.work');

export const sources = () => JSON.parse(readFileSync(path.join(ROOT, 'scripts/media/sources.json'), 'utf8'));

/** Local cache filename for a remote URL. */
export function cacheName(url) {
  const u = new URL(url);
  const base = path.basename(u.pathname).replace(/[^A-Za-z0-9._-]+/g, '_').slice(-60) || 'file';
  const h = createHash('sha1').update(url).digest('hex').slice(0, 6);
  return `${h}-${base}`;
}

/** Resolve a src (URL or local:) to a file on disk. */
export function resolveSrc(src) {
  if (!src) return null;
  if (src.startsWith('local:')) return path.join(ROOT, src.slice(6));
  return path.join(STOCK, cacheName(src));
}

/** Every remote URL referenced by sources.json. */
export function allUrls(s = sources()) {
  const urls = new Set();
  const add = (u) => u && /^https?:/.test(u) && urls.add(u);
  for (const e of s.slots) { add(e.src); add(e.poster?.src); for (const l of e.layers ?? []) add(l.src); }
  add(s.reel.music); for (const c of s.reel.clips) add(c.src);
  for (const c of s.sfx) { add(c.src); for (const m of c.mix ?? []) add(m.src); }
  add(s.motif.fallback.src);
  for (const n of MOTIF_SAMPLES) add(s.motif.samples + n + '.mp3');
  return [...urls];
}

/** Salamander sample names we need (sampled every minor third). */
export const MOTIF_SAMPLES = ['A1', 'C2', 'Ds2', 'Fs2', 'A2', 'C3', 'Ds3', 'Fs3', 'A3', 'C4', 'Ds4', 'Fs4', 'A4', 'C5', 'Ds5', 'Fs5'];

export function run(cmd, args, { quiet = true } = {}) {
  return new Promise((resolve, reject) => {
    const p = spawn(cmd, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '', err = '';
    p.stdout.on('data', (d) => (out += d));
    p.stderr.on('data', (d) => (err += d));
    p.on('close', (code) => {
      if (code === 0) resolve({ out, err });
      else reject(new Error(`${cmd} ${args.join(' ')}\n${err.slice(-2000)}`));
    });
    if (!quiet) p.stderr.pipe(process.stderr);
  });
}

export const ffmpeg = (args) => run('ffmpeg', ['-hide_banner', '-v', 'error', '-y', ...args]);

export async function probe(file) {
  const { out } = await run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration:stream=width,height,codec_type', '-of', 'json', file]);
  const j = JSON.parse(out);
  const v = j.streams.find((s) => s.codec_type === 'video');
  return { duration: +(+j.format.duration).toFixed(2), w: v?.width, h: v?.height };
}

export function hash8(buf) {
  return createHash('sha256').update(buf).digest('hex').slice(0, 8);
}

/** Run async jobs with limited concurrency. */
export async function pool(items, n, fn) {
  const res = []; let i = 0;
  await Promise.all(Array.from({ length: n }, async () => {
    while (i < items.length) { const k = i++; res[k] = await fn(items[k], k); }
  }));
  return res;
}
