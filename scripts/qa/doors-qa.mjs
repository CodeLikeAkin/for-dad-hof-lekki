// QA for the shared doors (Film and the Turn) in headless Edge (works when the in-app pane is hidden).
// node scripts/qa/doors-qa.mjs <outDir> shots|line|rm [prefix]   (dev server on :5173)
// Shots: each scene at door progress d = 0, .1, .4, .7, .95 (the door's own 0..1 number, mapped back to
// scene progress through window.__doorsQA, which the scenes publish in dev), at phone 390, tablet 768,
// desktop 1440. DEVS=phone,desktop and SCENES=film limit the run.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const OUT = process.argv[2];
const MODE = process.argv[3] || 'shots';
const PREFIX = process.argv[4] || 'doors';
const PORT = 9352;
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const UA_PHONE = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0 Mobile Safari/537.36';
const DEV = {
  phone: { width: 390, height: 844, deviceScaleFactor: 2, mobile: true, ua: UA_PHONE },
  p375: { width: 375, height: 812, deviceScaleFactor: 1, mobile: true, ua: UA_PHONE },
  tablet: { width: 768, height: 1024, deviceScaleFactor: 1, mobile: true, ua: 'Mozilla/5.0 (Linux; Android 14; SM-X710) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0 Safari/537.36' },
  desktop: { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false },
  land: { width: 844, height: 390, deviceScaleFactor: 2, mobile: true, ua: UA_PHONE }, // phone held sideways
  laptop: { width: 1366, height: 640, deviceScaleFactor: 1, mobile: false }, // short laptop window
};
fs.mkdirSync(OUT, { recursive: true });
const edge = spawn(EDGE, ['--headless=new', '--hide-scrollbars', '--no-first-run', '--mute-audio', '--enable-unsafe-swiftshader', `--remote-debugging-port=${PORT}`, `--user-data-dir=${path.join(os.tmpdir(), 'doors-qa-prof')}`, 'about:blank'], { stdio: 'ignore' });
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
    for (const sc of scenes) {
      for (const dp of DS) {
        // scene progress for this door progress (scenes publish their mapping in dev)
        const y = await ev(`(()=>{const el=document.getElementById('${sc}');const m=window.__doorsQA&&window.__doorsQA['${sc}'];const p=m?m(${dp}):${dp};
          const top=el.getBoundingClientRect().top+scrollY;return Math.round(top+p*(el.offsetHeight-innerHeight));})()`);
        await ev(`window.scrollTo(0,${y})`);
        await sleep(1500);
        const shot = await send('Page.captureScreenshot', { format: 'jpeg', quality: 82 });
        const name = `${PREFIX}-${MODE === 'rm' ? 'rm-' : ''}${sc}-${dn}-${String(dp).replace('0.', '').replace('.', '')}.jpg`;
        fs.writeFileSync(path.join(OUT, name), Buffer.from(shot.data, 'base64'));
      }
      console.log(dn, sc, 'done');
    }
  }
} finally {
  ws.close();
  edge.kill();
}
