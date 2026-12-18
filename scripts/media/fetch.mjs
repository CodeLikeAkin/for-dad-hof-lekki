#!/usr/bin/env node
// Download every remote placeholder source into media-src/stock/ (gitignored). Idempotent.
import { mkdirSync, existsSync, writeFileSync, statSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { STOCK, ROOT, allUrls, resolveSrc, pool } from './lib.mjs';

const CAP = 150 * 1024 * 1024;
mkdirSync(STOCK, { recursive: true });
const lockPath = path.join(ROOT, 'scripts/media/sources.lock.json');
const lock = existsSync(lockPath) ? JSON.parse(readFileSync(lockPath, 'utf8')) : {};
const urls = allUrls();
let fail = 0;

await pool(urls, 3, async (url) => {
  const dest = resolveSrc(url);
  if (existsSync(dest) && statSync(dest).size > 0) return;
  try {
    const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (media-pipeline)' } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const len = +(res.headers.get('content-length') ?? 0);
    if (len > CAP) throw new Error(`too large (${len})`);
    const buf = Buffer.from(await res.arrayBuffer());
    writeFileSync(dest, buf);
    lock[url] = { file: path.basename(dest), bytes: buf.length, sha256: createHash('sha256').update(buf).digest('hex') };
    console.log(`ok   ${(buf.length / 1e6).toFixed(1).padStart(6)} MB  ${url}`);
  } catch (e) {
    fail++;
    console.error(`FAIL ${url}: ${e.message}`);
  }
});
writeFileSync(lockPath, JSON.stringify(lock, null, 2) + '\n');
console.log(`${urls.length} sources, ${fail} failed`);
process.exit(fail ? 1 : 0);
