/**
 * The gold line's walk: one path in DOCUMENT space, in its own lane beside the words.
 * Spec: docs/10-teardown.md, Pick 3 ("lanes beat holes").
 *
 *  - The SVG lives inside #story and is as tall as the walk, so line and text scroll together
 *    (no per-frame chasing, no lag on a phone's native scroll).
 *  - Lane: per scene, the line takes the free band on the left of everything the scene shows
 *    (text ink, media, buttons, cards). Pinned (sticky) content counts for the whole time it is
 *    pinned, so the line can never slide under it.
 *  - Step aside: wherever something still sits in the lane, the line fades out softly before it
 *    and back after it. Worked out once per layout (refresh), never per frame. The fade is a
 *    vertical gradient on the stroke: no mask, no filter, cheap on old phones.
 *  - Reveal: the line is drawn up to a bright head that rides ~55% down the screen.
 *  - Rest scenes (faces full-bleed, quiet endings) fade it out for the whole scene.
 */
import type { SceneId } from '../core/bus';

const NS = 'http://www.w3.org/2000/svg';
const COL_CORE = '#F7D9A8';
const COL_GLOW = '#E6B56A';
const COL_GLINT = '#FFF4DF';
/** Scenes where the line rests: full-bleed faces behind the words, or a moment that needs quiet.
 *  Witnesses walks with the line since its rebuild: cards have no edges, only the photo and
 *  the words count as keep-outs.
 *  Film walks with it since the doors rebuild (Pick 4): the doorway's resting frame is a keep-out
 *  (.dr-foot) and the screen is measured at its resting size (data-line-pose, below). */
const REST: SceneId[] = ['gate', 'song', 'turn', 'prayer'];
/** Layouts that rest it too: the desktop Walkway corridor, whose photos sweep across both walls
 *  (no side lane stays clear), and any section that opts out with data-line-rest. */
const REST_SEL = '[data-line-rest], .is-corridor';
/** What the line must keep clear of, besides text ink. */
const BOX_SEL = 'img,video,iframe,canvas,button,a,[data-line-avoid],.lp-card';
/** Head position: this far down the screen. */
export const HEAD_FRAC = 0.55;
const STEP = 24; // px between path samples
const FEATHER = 56; // px of fade before and after a keep-clear zone

type Pt = [number, number];
type Box = { l: number; r: number; t: number; b: number; w: string };

const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

function el<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number> = {}, parent?: Element) {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, String(attrs[k]));
  parent?.appendChild(e);
  return e;
}

/** Catmull-Rom → cubic Bézier path. */
function smoothD(pts: Pt[]): string {
  if (!pts.length) return '';
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] ?? p2;
    const c1x = p1[0] + (p2[0] - p0[0]) / 6, c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6, c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += `C${c1x.toFixed(1)} ${c1y.toFixed(1)} ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return d;
}

export interface Trail {
  /** Re-measure lanes and keep-clear zones (resize, fonts, images, ScrollTrigger refresh). */
  refresh(): void;
  /** Per frame: move the drawn end and the head. Cheap: reads scrollY only. */
  update(): void;
  /** Show or rest the whole line (media playing, archive). */
  setVisible(on: boolean): void;
  setBright(b: number): void;
  /** Screen point where the line begins (the unspool string lands here). */
  startScreen(): Pt | null;
  /** Screen point of the head (the Heritage rewrite string leaves from here). */
  headScreen(): Pt | null;
  /** Debug/QA: path samples in document px and the zones where the line fades out. */
  debug(): { pts: Pt[]; holes: [number, number][]; lanes: Record<string, number>; why: string[] };
  dispose(): void;
}

export function createTrail(host: HTMLElement, reduced: () => boolean): Trail {
  const svg = el('svg', { class: 'trail', 'aria-hidden': 'true', focusable: 'false' });
  host.appendChild(svg);
  const defs = el('defs', {}, svg);
  const gCore = el('linearGradient', { id: 'trail-core', gradientUnits: 'userSpaceOnUse', x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
  const gGlow = el('linearGradient', { id: 'trail-glow', gradientUnits: 'userSpaceOnUse', x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
  const root = el('g', {}, svg);
  const stroke = (id: string, width: number, opacity: number) =>
    el('path', { fill: 'none', stroke: `url(#${id})`, 'stroke-width': width, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity }, root);
  const glow = stroke('trail-glow', 9, 0.25);
  const core = stroke('trail-core', 2, 1);
  const head = el('g', { class: 'trail-head' }, root);
  el('circle', { r: 11, fill: COL_GLOW, opacity: 0.28 }, head);
  el('circle', { r: 5, fill: COL_GLINT, opacity: 0.55 }, head);
  el('circle', { r: 2.4, fill: COL_GLINT }, head);

  let pts: Pt[] = [];
  let acc: number[] = [];
  let total = 0;
  let holes: [number, number][] = [];
  let why: string[] = [];
  let lanes: Record<string, number> = {};
  let y0 = 0, y1 = 0; // drawn extent in document px
  let lastHead = NaN;
  let visible = true;
  let bright = 0.55;

  /** #story's top in page px, measured at refresh (no layout reads per frame). */
  let storyTop = 0;
  const docTop = () => storyTop;

  /** Arc length at document y (the path only ever goes down, so y is monotonic). */
  const lenAtY = (y: number) => {
    if (!pts.length) return 0;
    if (y <= pts[0][1]) return 0;
    if (y >= pts[pts.length - 1][1]) return total;
    let lo = 0, hi = pts.length - 1;
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1;
      if (pts[m][1] <= y) lo = m;
      else hi = m;
    }
    const t = (y - pts[lo][1]) / (pts[hi][1] - pts[lo][1] || 1);
    return acc[lo] + (acc[hi] - acc[lo]) * t;
  };
  const xAtY = (y: number) => {
    if (!pts.length) return 0;
    if (y <= pts[0][1]) return pts[0][0];
    if (y >= pts[pts.length - 1][1]) return pts[pts.length - 1][0];
    let lo = 0, hi = pts.length - 1;
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1;
      if (pts[m][1] <= y) lo = m;
      else hi = m;
    }
    const t = (y - pts[lo][1]) / (pts[hi][1] - pts[lo][1] || 1);
    return pts[lo][0] + (pts[hi][0] - pts[lo][0]) * t;
  };
  const alphaAtY = (y: number) => {
    let a = 1;
    for (const [h0, h1] of holes) a = Math.min(a, 1 - smooth(h0 - FEATHER, h0, y) * (1 - smooth(h1, h1 + FEATHER, y)));
    return a;
  };

  /** Every thing the line must keep clear of, as document-space boxes, per scene. */
  function keepOuts(sec: HTMLElement, top: number): Box[] {
    const out: Box[] = [];
    const stickyCache = new Map<Element, Element | null>();
    const stickyOf = (e: Element): Element | null => {
      let n: Element | null = e;
      while (n && n !== sec) {
        if (stickyCache.has(n)) return stickyCache.get(n)!;
        if (getComputedStyle(n).position === 'sticky') {
          stickyCache.set(n, n);
          return n;
        }
        n = n.parentElement;
      }
      return null;
    };
    const ok = (e: Element) => !e.closest('.bg,[data-line-allow],.sr-only,[hidden],.trail');
    const push = (e: Element, r: { left: number; right: number; top: number; bottom: number }) => {
      if (r.right - r.left < 2 || r.bottom - r.top < 2) return;
      const w = `${sec.id}:${e.tagName.toLowerCase()}.${String((e as HTMLElement).className?.toString?.() ?? '').split(' ')[0]}`;
      const s = stickyOf(e);
      if (s) {
        // Pinned: it holds its screen position for as long as its parent scrolls past.
        // A sticky box stops at its parent's content edge, measured on its MARGIN box: a negative
        // bottom margin (the plate trick) lets it stay pinned that much past the section's end.
        const sr = s.getBoundingClientRect();
        const pe = s.parentElement!;
        const p = pe.getBoundingClientRect();
        const pcs = getComputedStyle(pe), scs = getComputedStyle(s);
        const pTop = p.top + scrollY - top;
        const maxBottom = p.bottom + scrollY - top - parseFloat(pcs.paddingBottom || '0') - parseFloat(scs.marginBottom || '0');
        out.push({ l: r.left, r: r.right, t: pTop + (r.top - sr.top), b: maxBottom - (sr.bottom - r.bottom), w });
      } else {
        out.push({ l: r.left, r: r.right, t: r.top + scrollY - top, b: r.bottom + scrollY - top, w });
      }
    };
    for (const e of sec.querySelectorAll(BOX_SEL)) if (ok(e)) push(e, e.getBoundingClientRect());
    const tw = document.createTreeWalker(sec, NodeFilter.SHOW_TEXT);
    const rg = document.createRange();
    let n: Node | null;
    while ((n = tw.nextNode())) {
      if (!/\S/.test(n.textContent ?? '')) continue;
      const p = n.parentElement;
      if (!p || !ok(p)) continue;
      rg.selectNodeContents(n);
      for (const r of rg.getClientRects()) push(p, r);
    }
    return out;
  }

  /** Elements marked data-line-pose move while you scroll (Film's screen grows from the room
   *  behind the doors). The line is laid out once, so it measures them at rest: their inline
   *  transform is lifted for the measurement and put back in the same frame (never painted). */
  function refresh() {
    const posed = Array.from(host.querySelectorAll<HTMLElement>('[data-line-pose]')).map((e) => [e, e.style.transform] as const);
    for (const [e] of posed) e.style.transform = 'none';
    try {
      measure();
    } finally {
      for (const [e, t] of posed) e.style.transform = t;
    }
  }

  function measure() {
    const W = host.clientWidth || innerWidth;
    const H = innerHeight;
    const docH = host.scrollHeight;
    storyTop = host.getBoundingClientRect().top + scrollY;
    const top = storyTop;
    const phone = W < 768;
    const clear = phone ? 12 : 18; // gap between the glow and the nearest word
    const edge = phone ? 9 : 24; // closest the line may come to the screen edge
    const ideal = phone ? 16 : Math.round(W * 0.085);
    svg.setAttribute('viewBox', `0 0 ${W} ${docH}`);
    svg.setAttribute('width', String(W));
    svg.setAttribute('height', String(docH));

    const secs = Array.from(host.querySelectorAll<HTMLElement>('section[data-scene]')).filter((s) => s.offsetHeight > 0);
    if (!secs.length) return;
    type Sc = { id: SceneId; t: number; b: number; x: number; rest: boolean; boxes: Box[] };
    const scenes: Sc[] = [];
    let prevX = ideal;
    for (const s of secs) {
      const r = s.getBoundingClientRect();
      const t = r.top + scrollY - top, b = r.bottom + scrollY - top;
      const id = s.dataset.scene as SceneId;
      const boxes = keepOuts(s, top);
      // Lane: left of everything except full-bleed items (those become fade zones instead).
      const cols = boxes
        .filter((bx) => bx.r - bx.l < W * 0.7 && bx.r > 0 && bx.l < W)
        .map((bx) => [Math.max(0, bx.l), Math.min(W, bx.r)] as [number, number])
        .sort((a, b) => a[0] - b[0]);
      // Free gaps between the columns, in the left half; the line takes the one nearest its ideal.
      const gaps: [number, number][] = [];
      let from = 0;
      for (const [l, r] of cols) {
        if (l > from) gaps.push([from, l]);
        from = Math.max(from, r);
      }
      if (from < W) gaps.push([from, W]);
      let x = prevX, best = Infinity;
      for (const [l, r] of gaps) {
        const lo = Math.max(edge, l === 0 ? 0 : l + clear + 5), hi = r - clear - 5;
        if (hi < lo || lo > W * 0.5) continue;
        const cand = Math.min(Math.max(ideal, lo), hi);
        const cost = Math.abs(cand - ideal);
        if (cost < best) {
          best = cost;
          x = cand;
        }
      }
      prevX = x;
      scenes.push({ id, t, b, x, rest: REST.includes(id) || s.matches(REST_SEL), boxes });
    }
    lanes = Object.fromEntries(scenes.map((s) => [s.id, Math.round(s.x)]));

    // Extent: from where the This Way unspool lands to where the Heritage rewrite leaves.
    const sp = (id: SceneId, p: number) => {
      const s = scenes.find((q) => q.id === id);
      return s ? s.t + p * Math.max(0, s.b - s.t - H) + HEAD_FRAC * H : null;
    };
    y0 = sp('thisway', 0.32) ?? scenes[0].t;
    y1 = sp('heritage', 0.5) ?? scenes[scenes.length - 1].b;

    // x(y): lane per scene, eased across each boundary, a slight meander inside a scene.
    const xAt = (y: number) => {
      let i = scenes.findIndex((s) => y < s.b);
      if (i < 0) i = scenes.length - 1;
      const s = scenes[i];
      const T = Math.min(H * 0.35, (s.b - s.t) * 0.25);
      let x = s.x;
      const n = scenes[i + 1], p = scenes[i - 1];
      if (n && y > s.b - T) x = s.x + (n.x - s.x) * smooth(s.b - T, s.b + T, y) * 0.5;
      else if (p && y < s.t + T) x = p.x + (s.x - p.x) * (0.5 + 0.5 * smooth(s.t - T, s.t + T, y));
      const amp = Math.max(0, Math.min(phone ? 2 : 9, x - edge));
      return x + Math.sin((y / (H * 1.7)) * Math.PI * 2) * amp;
    };
    pts = [];
    for (let y = y0; y < y1; y += STEP) pts.push([xAt(y), y]);
    pts.push([xAt(y1), y1]);
    acc = [0];
    for (let i = 1; i < pts.length; i++) acc.push(acc[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    total = acc[acc.length - 1] ?? 0;
    const d = smoothD(pts);
    core.setAttribute('d', d);
    glow.setAttribute('d', d);

    // Keep-clear zones along the path: rest scenes whole, plus anything that sits in the lane.
    const raw: [number, number][] = [];
    why = [];
    // A box counts as "in the lane" if it comes within the glow (4.5px) plus a small gap of the line.
    const pad = phone ? 10 : 14;
    // Above and below, extra room: words and cards slide up a little as they fade in (GSAP y/yPercent),
    // so their box when measured is not quite where they settle.
    const padY = pad + 32;
    for (const s of scenes) {
      if (s.rest) {
        // The whole scene, plus anything of it that hangs past its edges (a pinned plate that
        // is taller than the stage scrolls out after the section ends).
        // A pinned plate can hang past the section's end (its own margins), so the line also waits
        // a third of a screen on each side for the scene to clear before it returns.
        const t = Math.min(s.t, ...s.boxes.map((bx) => bx.t)) - H * 0.3;
        const b = Math.max(s.b, ...s.boxes.map((bx) => bx.b)) + H * 0.3;
        raw.push([t, b]);
        why.push(`${s.id}: rest ${Math.round(s.t)}-${Math.round(s.b)}`);
        continue;
      }
      for (const bx of s.boxes) {
        let a = Infinity, z = -Infinity;
        for (const [x, y] of pts) {
          if (y < bx.t - padY || y > bx.b + padY) continue;
          if (x < bx.l - pad || x > bx.r + pad) continue;
          if (y < a) a = y;
          if (y > z) z = y;
        }
        if (a <= z) {
          raw.push([a - padY, z + padY]);
          why.push(`${bx.w} ${Math.round(a)}-${Math.round(z)} x${Math.round(bx.l)}-${Math.round(bx.r)}`);
        }
      }
    }
    raw.sort((p, q) => p[0] - q[0]);
    holes = [];
    for (const h of raw) {
      const last = holes[holes.length - 1];
      if (last && h[0] <= last[1] + FEATHER * 2) last[1] = Math.max(last[1], h[1]);
      else holes.push([...h]);
    }

    // Stroke fade: one vertical gradient over the whole page, opaque except in the zones.
    for (const [g, col] of [[gCore, COL_CORE], [gGlow, COL_GLOW]] as const) {
      g.setAttribute('y2', String(docH || 1));
      while (g.firstChild) g.firstChild.remove();
      const stop = (y: number, o: number) => el('stop', { offset: Math.min(1, Math.max(0, y / (docH || 1))).toFixed(6), 'stop-color': col, 'stop-opacity': o }, g);
      stop(0, 1);
      for (const [a, b] of holes) {
        stop(a - FEATHER, 1);
        stop(a, 0);
        stop(b, 0);
        stop(b + FEATHER, 1);
      }
      stop(docH, 1);
    }
    lastHead = NaN;
    update();
  }

  function update() {
    if (!pts.length) return;
    const top = docTop() - scrollY; // #story's top on screen
    const rm = reduced();
    // The head sits HEAD_FRAC down the screen; in #story's own coordinates that is this:
    const hy = rm ? y1 : Math.min(y1, Math.max(y0, HEAD_FRAC * innerHeight - top));
    if (hy === lastHead) return;
    lastHead = hy;
    const L = lenAtY(hy);
    for (const p of [core, glow]) {
      p.setAttribute('stroke-dasharray', `${L.toFixed(1)} ${(total + 100).toFixed(1)}`);
      p.setAttribute('stroke-dashoffset', '0');
    }
    const show = !rm && hy > y0 + 1 && hy < y1;
    head.setAttribute('transform', `translate(${xAtY(hy).toFixed(1)} ${hy.toFixed(1)})`);
    head.style.opacity = show ? alphaAtY(hy).toFixed(3) : '0';
  }

  const paint = () => {
    svg.style.opacity = visible ? String(bright) : '0';
  };
  paint();

  return {
    refresh,
    update,
    setVisible(on) {
      visible = on;
      paint();
    },
    setBright(b) {
      bright = b;
      paint();
    },
    startScreen() {
      if (!pts.length) return null;
      const top = docTop() - scrollY;
      return [pts[0][0], pts[0][1] + top];
    },
    headScreen() {
      if (!pts.length) return null;
      const top = docTop() - scrollY;
      const hy = Math.min(y1, Math.max(y0, HEAD_FRAC * innerHeight - top));
      return [xAtY(hy), hy + top];
    },
    debug: () => ({ pts, holes, lanes, why }),
    dispose() {
      svg.remove();
    },
  };
}
