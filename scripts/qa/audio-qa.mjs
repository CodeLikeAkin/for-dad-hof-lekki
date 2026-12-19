// QA for the one site song (FEEDBACK 12, 13). Headless Edge, dev server on :5173.
// node scripts/qa/audio-qa.mjs   Turns sound on, walks every scene, logs the song's state
// (window.__audioQA, published by the engine in dev), plays the Joyful Sounds song, stops it, leaves.
import { spawn } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
const PORT = 9356;
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const edge = spawn(EDGE, ['--headless=new', '--no-first-run', '--mute-audio', '--autoplay-policy=no-user-gesture-required', `--remote-debugging-port=${PORT}`, `--user-data-dir=${path.join(os.tmpdir(), 'audio-qa-prof')}`, 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function getJSON(u, o) { for (let i = 0; i < 60; i++) { try { return await (await fetch(u, o)).json(); } catch { await sleep(200); } } throw new Error('no devtools'); }
const t = await getJSON(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: 'PUT' });
const ws = new WebSocket(t.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let id = 0; const pend = new Map();
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { const { res, rej } = pend.get(m.id); pend.delete(m.id); m.error ? rej(new Error(m.error.message)) : res(m.result); } });
const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expr) => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true, userGesture: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 400)); return r.result.value; };
const state = async (tag) => { const s = await ev('window.__audioQA && window.__audioQA()'); const a = s.els[s.active] || {}; console.log(tag.padEnd(22), 'scene', String(s.scene).padEnd(10), 'el', s.active, a.src, 't', a.t, a.paused ? 'PAUSED' : 'playing', 'gain', a.gain, 'duck', s.duck, s.solo ? 'SOLO' : ''); return s; };
const go = async (sid, p = 0.5) => { await ev(`(() => { const el = document.getElementById(${JSON.stringify(sid)}) || document.querySelector('[data-scene="${sid}"]'); const r = el.getBoundingClientRect(); window.scrollTo(0, scrollY + r.top + (r.height - innerHeight) * ${p}); })()`); };
try {
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: 'http://localhost:5173/?enter=quiet' });
  await sleep(6000);
  await ev(`document.querySelector('.chrome-sound').click()`);
  await sleep(1500);
  const ids = await ev(`[...document.querySelectorAll('section[id]')].map(s => s.id)`);
  console.log('sections', ids.join(' '));
  if (!process.env.LOOP_ONLY) for (const s of ids) { await go(s); await sleep(2500); await state(s); }
  if (process.env.TOGGLE) {
    await go('lamps', .5); await sleep(8000); await state('before sound off');
    await ev(`document.querySelector('.chrome-sound').click()`); await sleep(3000); await state('sound off');
    await ev(`document.querySelector('.chrome-sound').click()`); await sleep(3000); await state('sound on again');
    throw new Error('toggle done');
  }
  if (process.env.LOOP_ONLY) { await go('table', .5); await sleep(3000); }
  else {
  await go('song', 0.5); await sleep(3000); await state('song (before)');
  const before = (await ev('__audioQA()'));
  await ev(`document.querySelector('#song .mp__play, #song button[class*=mp]').click()`); await sleep(3500);
  await state('choir playing');
  await sleep(3000); await state('choir still playing');
  await ev(`document.querySelector('#song .mp__play, #song button[class*=mp]').click()`); await sleep(3500);
  const after = await state('choir stopped');
  const tb = before.els[before.active].t, ta = after.els[after.active].t;
  console.log(`resume check: song was at ${tb}s before the choir, ${ta}s 3.5 s after it stopped -> ${ta > tb && ta < tb + 8 ? 'CARRIED ON' : 'CHECK'}`);
  await ev(`document.querySelector('#song .mp__play, #song button[class*=mp]').click()`); await sleep(3000);
  await state('choir again');
  await go('table', 0.5); await sleep(4000); await state('left to table');
  }
  await ev(`(() => { const a = __audioQA(); return 0; })()`);
  // loop: jump the song to 6 s before its end
  await ev(`__audioSeekEnd(6)`);
  for (let k = 0; k < 6; k++) { await sleep(1200); console.log(JSON.stringify((await ev('__audioQA()')).els)); }
  await sleep(1); console.log(JSON.stringify((await ev('__audioQA()')).els));
  await sleep(7000); await state('after loop'); console.log(JSON.stringify((await ev('__audioQA()')).els));
} catch (e) { console.error('ERR', e.message); }
ws.close(); edge.kill();
