// QA for the Witnesses scene in headless Edge (works when the in-app browser pane is hidden).
// node scripts/qa/witnesses-qa.mjs <outDir> shots|line|rm   (dev server on :5173; DEVS=tablet limits line mode)
// QS=wtdemo adds a query (wtdemo: witness 1 gets a stand-in clip); PLAY=1 also shoots witness 1 playing.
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
const edge = spawn(EDGE, ['--headless=new', '--hide-scrollbars', '--no-first-run', '--mute-audio', `--remote-debugging-port=${PORT}`, `--user-data-dir=${path.join(os.tmpdir(), 'wt-qa-prof')}`, 'about:blank'], { stdio: 'ignore' });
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
  await send('Page.navigate', { url: `http://localhost:5173/?enter=quiet&still${process.env.QS ? '&' + process.env.QS : ''}` });
  await sleep(7000);
  if (MODE === 'line') {
    report[dn] = await ev(`(async()=>{const { lineCheck } = await import('/scripts/qa/line-check.js'); await lineCheck(); await new Promise(r=>setTimeout(r,3000)); const r = await lineCheck(); return {width:r.width,touches:r.touches,solid:r.solidTouches,what:r.what,where:r.where,lanes:r.lanes};})()`);
    console.log(dn, JSON.stringify(report[dn]));
    continue;
  }
  // Points of interest (page px): intro, step 1 fade-in, step 1 settled, step 1 fading out, hand-over, step 2 settled, step 3 settled, kids.
  const pts = await ev(`(()=>{const H=innerHeight;const y=(e)=>e.getBoundingClientRect().top+scrollY;const s=[...document.querySelectorAll('.wt-step')];const sec=document.getElementById('witnesses');
    const p=(i,f)=>Math.round(y(s[i])+f*2.2*H);
    return [['intro',Math.round(y(sec)+H*0.2)],['s1-in',p(0,0.1)],['s1-hold',p(0,0.5)],['s1-out',p(0,0.9)],['handover',p(1,0)],['s2-hold',p(1,0.5)],['s3-hold',p(2,0.5)],['s4-hold',p(3,0.5)],['kids',Math.round(y(document.querySelector('.wt-kids'))+H*0.1)]];})()`);
  for (const [name, py] of pts) {
    await ev(`window.scrollTo(0,${py})`);
    await sleep(name.endsWith('hold') || name === 'kids' || name === 'intro' ? 2200 : 900);
    const shot = await send('Page.captureScreenshot', { format: 'jpeg', quality: 80 });
    fs.writeFileSync(path.join(OUT, `${MODE === 'rm' ? 'rm-' : ''}${dn}-${name}.jpg`), Buffer.from(shot.data, 'base64'));
    if (name === 's1-hold' && process.env.PLAY) {
      // a real click (a script click is not a gesture, so the browser would refuse sound and play)
      const r = await ev(`(()=>{const b=document.querySelector('.wt-step .mp__play').getBoundingClientRect();return {x:b.x+b.width/2,y:b.y+b.height/2}})()`);
      for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x: r.x, y: r.y, button: 'left', clickCount: 1 });
      await sleep(2500);
      console.log(dn, 'playing:', await ev(`(()=>{const m=document.querySelector('.wt-step .mp');return {started:m.classList.contains('is-started'),playing:m.classList.contains('is-playing'),t:m.querySelector('video')?.currentTime}})()`));
      const s2 = await send('Page.captureScreenshot', { format: 'jpeg', quality: 80 });
      fs.writeFileSync(path.join(OUT, `${dn}-s1-playing.jpg`), Buffer.from(s2.data, 'base64'));
      await ev(`document.querySelector('.wt-step .mp__play')?.click()`);
    }
  }
  console.log(dn, 'done', pts.length);
}
ws.close(); edge.kill();
process.exit(0);
