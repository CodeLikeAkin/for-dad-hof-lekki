// QA: does the gold line ever touch words, photos, buttons or cards?
// Run in the browser console on the dev server (?enter=quiet&still), at any window size:
//   const { lineCheck } = await import('/scripts/qa/line-check.js'); await lineCheck();
// It scrolls the whole walk and, at each step, tests every visible point of the line against the
// REAL on-screen boxes (text ink, media, controls, cards). Elements that have not faded in yet
// still count, so the result is stricter than what a viewer sees. Spec: docs/10-teardown.md §11.
export async function lineCheck({ stepFrac = 0.25, pad = 4.5 } = {}) {
  const trail = window.__trail;
  if (!trail) throw new Error('No gold line on this page (window.__trail missing).');
  const d = trail.debug();
  const F = 56;
  const sm = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  const alpha = (y) => { let a = 1; for (const [h0, h1] of d.holes) a = Math.min(a, 1 - sm(h0 - F, h0, y) * (1 - sm(h1, h1 + F, y))); return a; };
  const story = document.getElementById('story');
  const BOX = 'img,video,iframe,canvas,button,a,[data-line-avoid],.lp-card';
  const ok = (e) => !e.closest('.bg,[data-line-allow],.sr-only,[hidden],.trail');
  const label = (sec, e, kind) => `${sec.id}:${kind}${e.tagName.toLowerCase()}.${String(e.className?.baseVal ?? e.className).split(' ')[0]}`;
  const hits = [];
  const H = innerHeight;
  const maxY = document.documentElement.scrollHeight - H;
  const start = scrollY;
  let steps = 0;
  for (let y = 0; y <= maxY; y += H * stepFrac) {
    steps++;
    window.scrollTo(0, y);
    await new Promise((r) => setTimeout(r, 0));
    const top = story.getBoundingClientRect().top;
    const pts = d.pts.filter(([, py]) => py + top > -5 && py + top < H + 5 && alpha(py) > 0.05);
    if (!pts.length) continue;
    const rects = [];
    for (const sec of story.querySelectorAll('section[data-scene]')) {
      const r = sec.getBoundingClientRect();
      if (r.bottom < 0 || r.top > H) continue;
      for (const e of sec.querySelectorAll(BOX)) {
        if (!ok(e)) continue;
        const b = e.getBoundingClientRect();
        if (b.width > 1 && b.height > 1) rects.push([b, label(sec, e, '')]);
      }
      const tw = document.createTreeWalker(sec, NodeFilter.SHOW_TEXT);
      const rg = document.createRange();
      let n;
      while ((n = tw.nextNode())) {
        if (!/\S/.test(n.textContent)) continue;
        const p = n.parentElement;
        if (!p || !ok(p)) continue;
        rg.selectNodeContents(n);
        for (const b of rg.getClientRects()) if (b.width > 1) rects.push([b, label(sec, p, 'text ')]);
      }
    }
    for (const [x, py] of pts) {
      const sy = py + top;
      for (const [b, w] of rects) {
        if (x > b.left - pad && x < b.right + pad && sy > b.top - pad && sy < b.bottom + pad) {
          hits.push({ what: w, scroll: Math.round(y), lineAlpha: +alpha(py).toFixed(2) });
          break;
        }
      }
    }
  }
  window.scrollTo(0, start);
  const solid = hits.filter((h) => h.lineAlpha >= 0.3);
  return {
    width: innerWidth,
    steps,
    touches: hits.length,
    solidTouches: solid.length, // touches where the line is clearly visible (≥30%)
    what: [...new Set(hits.map((h) => `${h.what} (line ${h.lineAlpha >= 0.3 ? 'visible' : 'fading'})`))],
    // Where: the scroll range (page px) over which each thing was touched.
    where: Object.fromEntries([...new Set(hits.map((h) => h.what))].map((w) => {
      const ys = hits.filter((h) => h.what === w).map((h) => h.scroll);
      return [w, `${Math.min(...ys)}-${Math.max(...ys)}`];
    })),
    lanes: d.lanes,
  };
}
