// QA for the Walkway scene in headless Edge (works when the in-app browser pane is hidden).
// node scripts/qa/walkway-qa.mjs <outDir> shots|line|rm   (dev server on :5173; DEVS=tablet limits line mode)
// Shots: phone and tablet at depth positions p (photo index; .5 = halfway between two), desktop corridor.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const OUT = process.argv[2];
const MODE = process.argv[3] || 'shots'; // shots | line
const PORT = 9351;
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const DEV = {
  phone: { width: 390, height: 844, deviceScaleFactor: 2, mobile: true, ua: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0 Mobile Safari/537.36' },
  p375: { width: 375, height: 812, deviceScaleFactor: 1, mobile: true, ua: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0 Mobile Safari/537.36' },
  tablet: { width: 768, height: 1024, deviceScaleFactor: 1, mobile: true, ua: 'Mozilla/5.0 (Linux; Android 14; SM-X710) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0 Safari/537.36' },
  desktop: { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false },
};
const edge = spawn(EDGE, ['--headless=new', '--hide-scrollbars', '--no-first-run', '--mute-audio', `--remote-debugging-port=${PORT}`, `--user-data-dir=${path.join(os.tmpdir(), 'wk-qa-prof')}`, 'about:blank'], { stdio: 'ignore' });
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
const devs = MODE === 'rm' ? ['phone'] : MODE === 'line' ? (process.env.DEVS ? process.env.DEVS.split(',') : ['p375', 'tablet', 'desktop']) : ['phone', 'tablet', 'desktop'];
const report = {};
for (const dn of devs) {
  const d = DEV[dn];
  await send('Emulation.setDeviceMetricsOverride', { width: d.width, height: d.height, deviceScaleFactor: d.deviceScaleFactor, mobile: d.mobile });
  await send('Emulation.setTouchEmulationEnabled', { enabled: d.mobile });
  if (d.ua) await send('Network.setUserAgentOverride', { userAgent: d.ua });
  if (MODE === 'rm') await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await send('Page.navigate', { url: 'http://localhost:5173/?enter=quiet&still' });
  await sleep(7000);
  if (MODE === 'line') {
    report[dn] = await ev(`(async()=>{const { lineCheck } = await import('/scripts/qa/line-check.js'); await lineCheck(); await new Promise(r=>setTimeout(r,3000)); const r = await lineCheck(); return {width:r.width,touches:r.touches,solid:r.solidTouches,what:r.what,where:r.where,lanes:r.lanes};})()`);
    console.log(dn, JSON.stringify(report[dn]));
    continue;
  }
  // Points of interest (page px). Stack: p is the photo position on the depth stage (mirrors P_IN / P_OUT
  // in walkway.ts). Desktop: progress through the corridor.
  const pts = await ev(`(()=>{const H=innerHeight;const y=(e)=>e.getBoundingClientRect().top+scrollY;const sec=document.getElementById('walkway');
    const out=[['intro',Math.round(y(sec)+H*0.1)]];
    const deck=document.querySelector('.wk-deck');
    if(deck&&deck.offsetHeight){const n=deck.querySelectorAll('.wk-slide').length;const span=n-1+0.25+0.55;const at=(p)=>Math.round(y(deck)+((p+0.55)/span)*(deck.offsetHeight-H));
      for(const p of [-0.3,0,0.3,0.5,1,1.5,2,3,4,5,6,7]) out.push(['p'+String(p).replace('.','_').replace('-','m'),at(p)]);
      out.push(['after',Math.round(y(deck)+deck.offsetHeight-H*0.4)]);}
    else{const w=document.querySelector('.wk-walk');for(const f of [0.1,0.35,0.6,0.85]) out.push(['c'+Math.round(f*100),Math.round(y(w)+f*(w.offsetHeight-H))]);}
    return out;})()`);
  for (const [name, py] of pts) {
    await ev(`window.scrollTo(0,${py})`);
    await sleep(name === 'intro' ? 2200 : 1200);
    const shot = await send('Page.captureScreenshot', { format: 'jpeg', quality: 80 });
    fs.writeFileSync(path.join(OUT, `walkway-${MODE === 'rm' ? 'rm-' : ''}${dn}-${name}.jpg`), Buffer.from(shot.data, 'base64'));
  }
  console.log(dn, 'done', pts.length);
}
ws.close(); edge.kill();
process.exit(0);
