// QA for the top strip (FEEDBACK 14): which headings sit under the top fade while they show.
// node scripts/qa/top-qa.mjs <outDir> [shots]   DEVS=phone,desktop SCENES=father,film limit the run.
// Walks each scene in 4% steps, reports any visible heading (h1-h3) whose top is inside the strip
// (.chrome-top box, or its --strip-h if set). With "shots", saves a frame where each heading is nearest the top.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const OUT = process.argv[2] || 'docs/build';
const SHOTS = process.argv[3] === 'shots';
const PORT = 9357;
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const UA_PHONE = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0 Mobile Safari/537.36';
const DEV = {
  phone: { width: 390, height: 844, deviceScaleFactor: 2, mobile: true, ua: UA_PHONE },
  tablet: { width: 768, height: 1024, deviceScaleFactor: 1, mobile: true, ua: 'Mozilla/5.0 (Linux; Android 14; SM-X710) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0 Safari/537.36' },
  desktop: { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false },
};
fs.mkdirSync(OUT, { recursive: true });
const edge = spawn(EDGE, ['--headless=new', '--hide-scrollbars', '--no-first-run', '--mute-audio', '--enable-unsafe-swiftshader', `--remote-debugging-port=${PORT}`, `--user-data-dir=${path.join(os.tmpdir(), 'top-qa-prof')}`, 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function getJSON(u, o) { for (let i = 0; i < 60; i++) { try { return await (await fetch(u, o)).json(); } catch { await sleep(200); } } throw new Error('no devtools'); }
const t = await getJSON(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: 'PUT' });
const ws = new WebSocket(t.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let id = 0; const pend = new Map();
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { const { res, rej } = pend.get(m.id); pend.delete(m.id); m.error ? rej(new Error(m.error.message)) : res(m.result); } });
const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expr) => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 400)); return r.result.value; };
const PROBE = `(()=>{
  const strip = document.querySelector('.chrome-top'); const cs = getComputedStyle(strip);
  const sh = parseFloat(cs.getPropertyValue('--strip-h')) || strip.getBoundingClientRect().bottom;
  const shown = strip.getBoundingClientRect().bottom > 1 && cs.visibility !== 'hidden' && +cs.opacity > 0.05;
  const out = [];
  for (const el of document.querySelectorAll('#story h1, #story h2, #story h3')) {
    const r = el.getBoundingClientRect(); if (r.height < 8 || r.bottom < 0 || r.top > innerHeight) continue;
    let o = 1; for (let n = el; n && n !== document.body; n = n.parentElement) { const s = getComputedStyle(n); if (s.visibility === 'hidden' || s.display === 'none') { o = 0; break; } o *= +s.opacity; }
    if (o < 0.4) continue;
    out.push({ txt: el.textContent.trim().slice(0, 28), top: Math.round(r.top), o: +o.toFixed(2) });
  }
  return { sh: Math.round(sh), shown, out };
})()`;
const devs = process.env.DEVS ? process.env.DEVS.split(',') : ['phone', 'tablet', 'desktop'];
try {
  await send('Page.enable');
  for (const dn of devs) {
    const d = DEV[dn];
    await send('Emulation.setDeviceMetricsOverride', { width: d.width, height: d.height, deviceScaleFactor: d.deviceScaleFactor, mobile: d.mobile });
    await send('Emulation.setTouchEmulationEnabled', { enabled: d.mobile });
    await send('Network.setUserAgentOverride', { userAgent: d.ua || '' });
    await send('Page.navigate', { url: 'http://localhost:5173/?enter=quiet&still' });
    await sleep(7000);
    const scenes = process.env.SCENES ? process.env.SCENES.split(',') : await ev(`[...document.querySelectorAll('#story section[id]')].map(s=>s.id)`);
    let bad = 0;
    for (const sc of scenes) {
      const best = new Map();
      for (let p = 0; p <= 1.0001; p += 0.04) {
        const y = await ev(`(()=>{const el=document.getElementById('${sc}');const top=el.getBoundingClientRect().top+scrollY;return Math.round(top+${p}*(el.offsetHeight-innerHeight));})()`);
        await ev(`window.scrollTo(0,${y})`); await sleep(350);
        const r = await ev(PROBE);
        for (const hd of r.out) {
          const k = hd.txt; const gap = hd.top - r.sh;
          if (!best.has(k) || gap < best.get(k).gap) best.set(k, { gap, p: +p.toFixed(2), y, top: hd.top, sh: r.sh });
        }
      }
      for (const [k, v] of best) {
        const flag = v.gap < 8 ? 'UNDER STRIP' : 'ok';
        if (v.gap < 8) bad++;
        console.log(dn.padEnd(8), sc.padEnd(10), JSON.stringify(k).padEnd(32), 'nearest top', v.top, 'strip', v.sh, 'gap', v.gap, 'at p', v.p, flag);
        if (SHOTS && (v.gap < 60)) {
          await ev(`window.scrollTo(0,${v.y})`); await sleep(1200);
          const shot = await send('Page.captureScreenshot', { format: 'jpeg', quality: 80 });
          fs.writeFileSync(path.join(OUT, `top-${sc}-${dn}-${String(v.p).replace('.', '')}.jpg`), Buffer.from(shot.data, 'base64'));
        }
      }
    }
    console.log(dn, 'headings under the strip:', bad);
  }
} finally { ws.close(); edge.kill(); }
