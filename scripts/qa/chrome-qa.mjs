// QA for hide-on-scroll chrome (FEEDBACK 15). node scripts/qa/chrome-qa.mjs <outDir> [prefix]
// DEVS=phone,tablet,desktop  RM=1 (reduced motion). Scrolls with real gestures (touch on phone/tablet,
// wheel on desktop), checks #chrome[data-tucked] and what is visible, saves shots: top, down, up, end, focus, dialog.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const OUT = process.argv[2] || 'docs/build';
const PREFIX = process.argv[3] || 'chrome15';
const RM = process.env.RM === '1';
const PORT = 9361;
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const UA_PHONE = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0 Mobile Safari/537.36';
const DEV = {
  phone: { width: 390, height: 844, deviceScaleFactor: 2, mobile: true, ua: UA_PHONE },
  tablet: { width: 768, height: 1024, deviceScaleFactor: 1, mobile: true, ua: 'Mozilla/5.0 (Linux; Android 14; SM-X710) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0 Safari/537.36' },
  desktop: { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false },
};
fs.mkdirSync(OUT, { recursive: true });
const edge = spawn(EDGE, ['--headless=new', '--hide-scrollbars', '--no-first-run', '--mute-audio', '--enable-unsafe-swiftshader', `--remote-debugging-port=${PORT}`, `--user-data-dir=${path.join(os.tmpdir(), 'chrome-qa-prof')}`, 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function getJSON(u, o) { for (let i = 0; i < 60; i++) { try { return await (await fetch(u, o)).json(); } catch { await sleep(200); } } throw new Error('no devtools'); }
const t = await getJSON(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: 'PUT' });
const ws = new WebSocket(t.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let id = 0; const pend = new Map();
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { const { res, rej } = pend.get(m.id); pend.delete(m.id); m.error ? rej(new Error(m.error.message)) : res(m.result); } });
const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expr) => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 400)); return r.result.value; };

const STATE = `(()=>{const c=document.getElementById('chrome');const t=document.querySelector('.chrome-top');const sk=document.querySelector('.chrome-skip');const pill=document.querySelector('.dir-pill');
  const cs=getComputedStyle(t);const r=t.getBoundingClientRect();
  return {y:Math.round(scrollY),max:document.documentElement.scrollHeight-innerHeight,tucked:c.hasAttribute('data-tucked'),topOpacity:+(+cs.opacity).toFixed(2),topTransform:cs.transform,topBottom:Math.round(r.bottom),
    skip:sk&&!sk.hidden&&getComputedStyle(sk).display!=='none'?{o:+(+getComputedStyle(sk).opacity).toFixed(2),top:Math.round(sk.getBoundingClientRect().top)}:null,
    pill:pill&&!pill.hidden?getComputedStyle(pill).transform:null, scene:c.dataset.scene, active:(document.activeElement||{}).className};})()`;
const devs = process.env.DEVS ? process.env.DEVS.split(',') : ['phone', 'tablet', 'desktop'];
let fails = 0;
const expect = (dn, what, st, want) => { const ok = st.tucked === want; if (!ok) fails++; console.log(dn.padEnd(8), what.padEnd(26), ok ? 'ok  ' : 'FAIL', JSON.stringify(st)); };
async function gesture(d, dy) {
  // positive dy = scroll down the page
  // touch: native scroll in small steps (what a finger produces; synthesized touch gestures do not scroll headless)
  if (d.mobile) { const n = Math.ceil(Math.abs(dy) / 40); for (let i = 0; i < n; i++) { await ev(`window.scrollBy(0, ${Math.sign(dy) * 40})`); await sleep(16); } }
  else { const n = Math.ceil(Math.abs(dy) / 100); for (let i = 0; i < n; i++) { await send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: 700, y: 450, deltaX: 0, deltaY: Math.sign(dy) * 100 }); await sleep(30); } }
  await sleep(700);
}
const shot = async (dn, name) => { const s = await send('Page.captureScreenshot', { format: 'jpeg', quality: 80 }); fs.writeFileSync(path.join(OUT, `${PREFIX}-${dn}-${name}.jpg`), Buffer.from(s.data, 'base64')); };
try {
  await send('Page.enable');
  await send('Emulation.setFocusEmulationEnabled', { enabled: true }); // headless has no window focus, so focus events would not fire
  if (RM) await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  for (const dn of devs) {
    const d = DEV[dn];
    await send('Emulation.setDeviceMetricsOverride', { width: d.width, height: d.height, deviceScaleFactor: d.deviceScaleFactor, mobile: d.mobile });
    await send('Emulation.setTouchEmulationEnabled', { enabled: d.mobile });
    await send('Network.setUserAgentOverride', { userAgent: d.ua || '' });
    await send('Page.navigate', { url: 'http://localhost:5173/?enter=quiet&still' });
    await sleep(7000);
    expect(dn, 'top', await ev(STATE), false); await shot(dn, 'top');
    // jump well into the walk (Witnesses), then a real downward scroll
    await ev(`(()=>{const el=document.getElementById('witnesses');window.scrollTo(0,el.getBoundingClientRect().top+scrollY+innerHeight*1.2)})()`); await sleep(900);
    await gesture(d, 500);
    expect(dn, 'scrolled down', await ev(STATE), true); await shot(dn, 'down');
    await gesture(d, -220);
    expect(dn, 'scrolled up', await ev(STATE), false); await shot(dn, 'up');
    await gesture(d, 500);
    expect(dn, 'down again', await ev(STATE), true);
    await ev(`document.querySelector('.chrome-chapters').focus()`); await sleep(400);
    expect(dn, 'keyboard focus', await ev(STATE), false); await shot(dn, 'focus');
    await ev(`document.activeElement.blur()`); await gesture(d, 500);
    expect(dn, 'down after blur', await ev(STATE), true);
    await ev(`document.querySelector('.chrome-chapters').click()`); await sleep(500);
    expect(dn, 'chapters open', await ev(STATE), false); await shot(dn, 'dialog');
    // pick a later chapter: the jump must still land, chrome shown after
    await ev(`document.querySelector('.ch-item[data-id="song"]').click()`); await sleep(1800);
    const j = await ev(STATE); expect(dn, 'after jump to song', j, false); if (j.scene !== 'song') { fails++; console.log(dn, 'FAIL jump landed in', j.scene); }
    // near the end: scroll down, then stop
    await ev(`window.scrollTo(0, document.documentElement.scrollHeight-innerHeight*2.4)`); await sleep(500);
    await gesture(d, 400);
    const mid = await ev(STATE); console.log(dn.padEnd(8), 'near end, moving'.padEnd(26), 'info', JSON.stringify(mid));
    await sleep(600);
    expect(dn, 'stopped near end', await ev(STATE), false);
    await gesture(d, 4000);
    expect(dn, 'end', await ev(STATE), false); await shot(dn, 'end');
  }
  console.log('failures:', fails);
} finally { ws.close(); edge.kill(); }
