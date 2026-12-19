// QA for the shared player: each scene that has one, at rest and in a forced playing state (ring 40%).
// node scripts/qa/players-qa.mjs <outDir> [prefix]   SCENES=song,turn:.9 limits the run
// (was: QA for the shared doors (Film and the Turn) in headless Edge (works when the in-app pane is hidden).
// node scripts/qa/doors-qa.mjs <outDir> shots|line|rm [prefix]   (dev server on :5173)
// Shots: each scene at door progress d = 0, .1, .4, .7, .95 (the door's own 0..1 number, mapped back to
// scene progress through window.__doorsQA, which the scenes publish in dev), at phone 390, tablet 768,
// desktop 1440. DEVS=phone,desktop and SCENES=film limit the run.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const OUT = process.argv[2];
const MODE = 'shots';
const PREFIX = process.argv[3] || 'player';
const PORT = 9354;
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const UA_PHONE = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0 Mobile Safari/537.36';
const DEV = {
  phone: { width: 390, height: 844, deviceScaleFactor: 2, mobile: true, ua: UA_PHONE },
  p375: { width: 375, height: 812, deviceScaleFactor: 1, mobile: true, ua: UA_PHONE },
  tablet: { width: 768, height: 1024, deviceScaleFactor: 1, mobile: true, ua: 'Mozilla/5.0 (Linux; Android 14; SM-X710) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0 Safari/537.36' },
  desktop: { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false },
};
fs.mkdirSync(OUT, { recursive: true });
const edge = spawn(EDGE, ['--headless=new', '--hide-scrollbars', '--no-first-run', '--mute-audio', '--enable-unsafe-swiftshader', `--remote-debugging-port=${PORT}`, `--user-data-dir=${path.join(os.tmpdir(), 'players-qa-prof')}`, 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function getJSON(u, o) { for (let i = 0; i < 60; i++) { try { return await (await fetch(u, o)).json(); } catch { await sleep(200); } } throw new Error('no devtools'); }
const t = await getJSON(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: 'PUT' });
const ws = new WebSocket(t.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let id = 0; const pend = new Map();
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { const { res, rej } = pend.get(m.id); pend.delete(m.id); m.error ? rej(new Error(m.error.message)) : res(m.result); } });
const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expr) => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 400)); return r.result.value; };
await send('Page.enable');
const devs = process.env.DEVS ? process.env.DEVS.split(',') : MODE === 'line' ? ['p375', 'tablet', 'desktop'] : ['phone', 'tablet', 'desktop'];
const scenes = process.env.SCENES ? process.env.SCENES.split(',') : ['film', 'turn'];
const DS = (process.env.DS || '0,.1,.4,.7,.95').split(',').map(Number);
try {
  for (const dn of devs) {
    const d = DEV[dn];
    await send('Emulation.setDeviceMetricsOverride', { width: d.width, height: d.height, deviceScaleFactor: d.deviceScaleFactor, mobile: d.mobile });
    await send('Emulation.setTouchEmulationEnabled', { enabled: d.mobile });
    await send('Network.setUserAgentOverride', { userAgent: d.ua || '' });
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: MODE === 'rm' ? 'reduce' : 'no-preference' }] });
    await send('Page.navigate', { url: 'http://localhost:5173/?enter=quiet&still' });
    await sleep(7000);
    if (MODE === 'line') {
      const r = await ev(`(async()=>{const { lineCheck } = await import('/scripts/qa/line-check.js'); await lineCheck(); await new Promise(r=>setTimeout(r,3000)); const r = await lineCheck(); return {width:r.width,touches:r.touches,solid:r.solidTouches,what:r.what,where:r.where};})()`);
      console.log(dn, JSON.stringify(r));
      continue;
    }
    const list = (process.env.SCENES || 'song:.7,turn:.9,prayer:.5,father:.6').split(',').map((x) => x.split(':'));
    for (const [sc, pp] of list) {
      const y = await ev(`(()=>{const el=document.getElementById('${sc}');if(!el)return -1;const top=el.getBoundingClientRect().top+scrollY;return Math.round(top+${pp}*(el.offsetHeight-innerHeight));})()`);
      if (y < 0) { console.log(dn, sc, 'missing'); continue; }
      await ev(`window.scrollTo(0,${y})`);
      await sleep(2500);
      const snap = async (tag) => { const shot = await send('Page.captureScreenshot', { format: 'jpeg', quality: 82 }); fs.writeFileSync(path.join(OUT, `${PREFIX}-${sc}-${dn}-${tag}.jpg`), Buffer.from(shot.data, 'base64')); };
      await snap('rest');
      await ev(`(()=>{const m=document.querySelector('#${sc} .mp');if(!m)return;m.classList.add('is-playing');m.querySelector('.mp__ring .f')?.style.setProperty('stroke-dashoffset','.6');})()`);
      await sleep(900);
      await snap('play');
      await ev(`document.querySelector('#${sc} .mp')?.classList.remove('is-playing')`);
    }
    console.log(dn, 'done');
  }
} finally { ws.close(); edge.kill(); }
