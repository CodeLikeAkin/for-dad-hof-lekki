/**
 * The gold line (E2): "the lines are fallen unto me in pleasant places" (Ps 16:6).
 * SVG + GSAP ticker only: works at every tier, including tier 0 (no WebGL).
 *
 *  - unspool(p): scene 1. The "Heritage" script leaves the logo as a thread from the
 *    ring's lower-left terminal and becomes the floor line.
 *  - the walk itself: src/gl/trail.ts, a line in document space in its own lane (setMode
 *    only rests it or shows it; the lane, not the mode, decides where it goes).
 *  - rewrite(p): Heritage. The line rises off the floor and writes "Heritage" again.
 *
 * Two techniques share one API (see src/gl/spine.ts):
 *  - SPINE present: a hand-authored centreline drives a mask window (letters vanish
 *    exactly where the thread leaves them) and the visible thread slides along it.
 *  - SPINE null (fallback, ships first): a feathered gradient wipe on the script plus
 *    a drawn thread from the terminal to the floor.
 * Spec: docs/eng-E2-webgl.md §5. Contract: src/core/contracts.ts (Goldline).
 */
import { gsap } from 'gsap';
import type { CreateGoldline, Goldline } from '../core/contracts';
import { H_ENTRY, SCRIPT_BOX, SPINE, TERMINAL } from './spine';
import { createTrail } from './trail';

const NS = 'http://www.w3.org/2000/svg';
const SPINE_SAMPLES = 260;
const FEATHER = 34; // logo units, gradient-wipe feather
const COL_CORE = '#F7D9A8';
const COL_GLOW = '#E6B56A';
type Pt = [number, number];

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
let uid = 0;

function el<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number> = {}, parent?: Element) {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, String(attrs[k]));
  parent?.appendChild(e);
  return e;
}

function cubic(p0: Pt, p1: Pt, p2: Pt, p3: Pt, n: number): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), u = 1 - t;
    out.push([
      u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
      u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1],
    ]);
  }
  return out;
}

function lengths(pts: Pt[]): number[] {
  const acc = [0];
  for (let i = 1; i < pts.length; i++) acc.push(acc[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return acc;
}

function polyD(pts: Pt[]): string {
  let d = '';
  for (let i = 0; i < pts.length; i++) d += `${i ? 'L' : 'M'}${pts[i][0].toFixed(1)} ${pts[i][1].toFixed(1)}`;
  return d;
}

/** A logo <svg> rigged with a reveal mask on its script paths. */
interface Rig {
  svg: SVGSVGElement;
  script: SVGPathElement[];
  text: SVGPathElement[];
  mask: SVGMaskElement;
  stops: [SVGStopElement, SVGStopElement];
  grad: SVGLinearGradientElement;
  pen: SVGRectElement;
  spine: SVGPathElement | null;
  spineLen: number;
  spinePts: Pt[]; // logo units
  spineAcc: number[];
}

function rigLogo(svg: SVGSVGElement): Rig {
  const existing = (svg as unknown as { __goldRig?: Rig }).__goldRig;
  if (existing) return existing;
  const paths = Array.from(svg.querySelectorAll('path')).filter((p) => !p.closest('defs,mask,clipPath'));
  const script = paths.length >= 14 ? paths.slice(0, 10) : paths;
  const text = paths.length >= 14 ? paths.slice(10) : [];
  const vb = svg.viewBox.baseVal && svg.viewBox.baseVal.width ? svg.viewBox.baseVal : { x: 92.5, y: 91.8, width: 418.9, height: 358.7 };
  const id = `gl-reveal-${++uid}`;
  const defs = svg.querySelector('defs') ?? el('defs', {}, svg);
  const grad = el('linearGradient', { id: `${id}-g`, gradientUnits: 'userSpaceOnUse', x1: vb.x, y1: 0, x2: vb.x + 1, y2: 0 }, defs);
  const s0 = el('stop', { offset: 0, 'stop-color': '#fff' }, grad);
  const s1 = el('stop', { offset: 1, 'stop-color': '#000' }, grad);
  const m = 40;
  const box = { x: vb.x - m, y: vb.y - m, width: vb.width + 2 * m, height: vb.height + 2 * m };
  const mask = el('mask', { id, maskUnits: 'userSpaceOnUse', maskContentUnits: 'userSpaceOnUse', ...box }, defs);
  el('rect', { ...box, fill: `url(#${id}-g)` }, mask);
  const pen = el('rect', { ...box, fill: '#fff', opacity: 1 }, mask);
  let spine: SVGPathElement | null = null;
  let spineLen = 0;
  let spinePts: Pt[] = [];
  if (SPINE) {
    spine = el('path', {
      d: SPINE,
      fill: 'none',
      stroke: '#fff',
      'stroke-width': 16,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
    }, mask);
    spineLen = spine.getTotalLength();
    for (let i = 0; i < SPINE_SAMPLES; i++) {
      const p = spine.getPointAtLength((i / (SPINE_SAMPLES - 1)) * spineLen);
      spinePts.push([p.x, p.y]);
    }
    spine.setAttribute('stroke-dasharray', `${spineLen} ${spineLen * 3}`);
  }
  script.forEach((p) => p.setAttribute('mask', `url(#${id})`));
  const rig: Rig = { svg, script, text, mask, stops: [s0, s1], grad, pen, spine, spineLen, spinePts, spineAcc: lengths(spinePts) };
  (svg as unknown as { __goldRig?: Rig }).__goldRig = rig;
  setWipe(rig, 'none', 0);
  return rig;
}

/** Gradient wipe: 'reveal' shows x < edge, 'erase' shows x > edge, 'none' contributes nothing. */
function setWipe(rig: Rig, kind: 'reveal' | 'erase' | 'none', edge: number) {
  const [a, b] = rig.stops;
  if (kind === 'none') {
    a.setAttribute('stop-color', '#000');
    b.setAttribute('stop-color', '#000');
    return;
  }
  a.setAttribute('stop-color', kind === 'reveal' ? '#fff' : '#000');
  b.setAttribute('stop-color', kind === 'reveal' ? '#000' : '#fff');
  rig.grad.setAttribute('x1', String(edge - FEATHER));
  rig.grad.setAttribute('x2', String(edge + FEATHER));
}

function setSpineWindow(rig: Rig, a: number, b: number) {
  if (!rig.spine) return;
  const L = rig.spineLen;
  rig.spine.setAttribute('stroke-dasharray', `${Math.max(0, (b - a) * L)} ${L * 3}`);
  rig.spine.setAttribute('stroke-dashoffset', String(-a * L));
}

function restRig(rig: Rig) {
  rig.pen.setAttribute('opacity', '1');
  setWipe(rig, 'none', 0);
  rig.text.forEach((t) => (t.style.opacity = ''));
}

export const createGoldline: CreateGoldline = (overlay, logo, bus) => {
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches || !!bus.peek('mode')?.reducedMotion;

  /* ───── the walk: a line in the page, in its own lane (trail.ts) ───── */
  const story = document.getElementById('story')!;
  const trail = createTrail(story, reduced);

  /* ───── overlay: only the two strings (unspool, rewrite), in screen space ───── */
  overlay.setAttribute('aria-hidden', 'true');
  overlay.setAttribute('preserveAspectRatio', 'none');
  overlay.style.pointerEvents = 'none';
  overlay.style.overflow = 'visible';
  const stroke = (parent: Element, color: string, width: number, opacity: number) =>
    el('path', {
      fill: 'none',
      stroke: color,
      'stroke-width': width,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      opacity,
      'vector-effect': 'non-scaling-stroke',
    }, parent);
  // Same weight as the trail (2px core, 9px glow) so the hand-over is seamless.
  const stringG = el('g', { class: 'gl-string' }, overlay);
  const strGlow = stroke(stringG, COL_GLOW, 9, 0.25);
  const strCore = stroke(stringG, COL_CORE, 2, 1);
  stringG.style.opacity = '0';

  let W = innerWidth, H = innerHeight, ox = 0, oy = 0;
  const measure = () => {
    const r = overlay.getBoundingClientRect();
    W = r.width || innerWidth;
    H = r.height || innerHeight;
    ox = r.left;
    oy = r.top;
    overlay.setAttribute('viewBox', `0 0 ${W.toFixed(1)} ${H.toFixed(1)}`);
  };
  measure();

  /* ───── state ───── */
  let unspoolP = 1; // 1 = the line exists (deep links skip scene 1)
  let rewriteP = -1; // <0 = not in rewrite
  let lastStrD = '';
  let disposed = false;

  const unspoolRig = rigLogo(logo);
  let rewriteRig: Rig | null = null;
  const getRewriteRig = () => {
    const target = document.querySelector<SVGSVGElement>('svg[data-goldline="rewrite"]') ?? logo;
    if (!rewriteRig || rewriteRig.svg !== target) rewriteRig = rigLogo(target);
    return rewriteRig;
  };
  // The Heritage sunrise core (.gl-sun, styled in fallback.css, driven by --g-sun) sits behind the
  // rewrite logo. Injected here so it exists at every tier without scene markup.
  const suns: HTMLElement[] = [];
  const ensureSun = () => {
    const svg = document.querySelector<SVGSVGElement>('svg[data-goldline="rewrite"]');
    const wrap = svg?.parentElement;
    if (!svg || !wrap || wrap.querySelector(':scope > .gl-sun')) return;
    const sun = document.createElement('div');
    sun.className = 'gl-sun';
    sun.setAttribute('aria-hidden', 'true');
    wrap.insertBefore(sun, svg);
    suns.push(sun);
  };
  ensureSun();

  const toScreen = (svg: SVGSVGElement, pts: Pt[]): Pt[] | null => {
    const m = svg.getScreenCTM();
    if (!m) return null;
    return pts.map(([x, y]) => [m.a * x + m.c * y + m.e - ox, m.b * x + m.d * y + m.f - oy]);
  };
  const onScreen = (p: Pt | null): Pt => (p ? [p[0] - ox, p[1] - oy] : [W * 0.08, H * 1.02]);

  /* ───── unspool / rewrite strings ───── */
  /** From the logo down into the lane, arriving from above so it flows on into the trail. */
  function segIntoTrail(T: Pt, n = 60): Pt[] {
    const F = onScreen(trail.startScreen());
    return cubic(T, [T[0] - W * 0.05, T[1] + H * 0.18], [F[0], F[1] - H * 0.28], F, n);
  }
  /** From the trail's head, curling out and up into the logo. */
  function segOutOfTrail(T: Pt, n = 60): Pt[] {
    const F = onScreen(trail.headScreen());
    return cubic(F, [F[0] + W * 0.04, F[1] + H * 0.12], [T[0] - W * 0.12, T[1] + H * 0.2], T, n);
  }

  /** Draw a window [a,b] (in px along pts) of a polyline into the string group. */
  function drawString(pts: Pt[], a: number, b: number, alpha: number) {
    const d = polyD(pts);
    if (d !== lastStrD) {
      strCore.setAttribute('d', d);
      strGlow.setAttribute('d', d);
      lastStrD = d;
    }
    const total = lengths(pts).at(-1) ?? 0;
    const dash = `${Math.max(0, b - a).toFixed(1)} ${(total * 3 + 10).toFixed(1)}`;
    const off = String((-a).toFixed(1));
    for (const p of [strCore, strGlow]) {
      p.setAttribute('stroke-dasharray', dash);
      p.setAttribute('stroke-dashoffset', off);
    }
    stringG.style.opacity = alpha.toFixed(3);
  }

  function applyUnspool(p: number) {
    const rig = unspoolRig;
    const rm = reduced();
    if (p <= 0) {
      restRig(rig);
      return;
    }
    if (p >= 1) {
      rig.pen.setAttribute('opacity', '0');
      setWipe(rig, 'none', 0);
      if (rig.spine) setSpineWindow(rig, 1, 1);
      rig.text.forEach((t) => (t.style.opacity = '0'));
      return;
    }
    rig.text.forEach((t) => (t.style.opacity = String(1 - smooth(0, 0.3, p))));
    if (rm) {
      rig.pen.setAttribute('opacity', String(1 - p));
      setWipe(rig, 'none', 0);
      return;
    }
    if (rig.spine) {
      rig.pen.setAttribute('opacity', String(1 - smooth(0.2, 0.5, p)));
      setWipe(rig, 'none', 0);
      setSpineWindow(rig, p, 1);
    } else {
      rig.pen.setAttribute('opacity', '0');
      const e = smooth(0, 0.8, p);
      setWipe(rig, 'erase', SCRIPT_BOX.x - FEATHER + e * (SCRIPT_BOX.w + 2 * FEATHER));
    }
  }

  function stringForUnspool(p: number) {
    if (p <= 0 || p >= 1 || reduced()) return false;
    const rig = unspoolRig;
    const term = toScreen(rig.svg, [TERMINAL]);
    if (!term) return false;
    const seg = segIntoTrail(term[0]);
    // Stays fully drawn up to the hand-over: the trail starts exactly where this lands.
    const alpha = smooth(0, 0.04, p);
    if (rig.spine) {
      const sp = toScreen(rig.svg, rig.spinePts);
      if (!sp) return false;
      const ls = lengths(sp).at(-1) ?? 0;
      const lf = lengths(seg).at(-1) ?? 0;
      drawString([...sp, ...seg.slice(1)], p * ls, ls + lf, alpha);
    } else {
      const lf = lengths(seg).at(-1) ?? 0;
      drawString(seg, 0, smooth(0.05, 0.9, p) * lf, alpha);
    }
    return true;
  }

  function applyRewrite(p: number) {
    const rig = getRewriteRig();
    const rm = reduced();
    if (p >= 1) {
      restRig(rig);
      return;
    }
    if (rm) {
      rig.pen.setAttribute('opacity', String(Math.max(0, p)));
      setWipe(rig, 'none', 0);
      return;
    }
    if (rig.spine) {
      rig.pen.setAttribute('opacity', String(smooth(0.85, 1, p)));
      setWipe(rig, 'none', 0);
      setSpineWindow(rig, 0, smooth(0.15, 0.9, p));
    } else {
      rig.pen.setAttribute('opacity', '0');
      const e = smooth(0.3, 1, p);
      if (e <= 0) setWipe(rig, 'none', 0);
      else setWipe(rig, 'reveal', SCRIPT_BOX.x - FEATHER + e * (SCRIPT_BOX.w + 2 * FEATHER));
    }
  }

  function stringForRewrite(p: number) {
    if (p <= 0 || p >= 1 || reduced()) return false;
    const rig = getRewriteRig();
    const entry = toScreen(rig.svg, [H_ENTRY]);
    if (!entry) return false;
    const seg = segOutOfTrail(entry[0]);
    const lf = lengths(seg).at(-1) ?? 0;
    if (rig.spine) {
      const sp = toScreen(rig.svg, rig.spinePts);
      if (!sp) return false;
      const ls = lengths(sp).at(-1) ?? 0;
      const q = smooth(0, 0.9, p);
      drawString([...seg, ...sp.slice(1)], q * lf, lf + q * ls, 1 - smooth(0.92, 1, p));
    } else {
      drawString(seg, smooth(0, 0.45, p) * lf, lf, 1 - smooth(0.4, 0.5, p));
    }
    return true;
  }

  /* ───── loop ───── */
  function tick() {
    if (disposed || document.hidden) return;
    trail.update();
    let strOn = false;
    if (rewriteP > 0 && rewriteP < 1) strOn = stringForRewrite(rewriteP);
    else if (unspoolP > 0 && unspoolP < 1) strOn = stringForUnspool(unspoolP);
    if (!strOn && stringG.style.opacity !== '0') stringG.style.opacity = '0';
  }
  gsap.ticker.add(tick);

  // Lanes are measured from the real layout: again after resize (debounced), fonts and images.
  let rt = 0;
  const later = () => {
    clearTimeout(rt);
    rt = window.setTimeout(() => {
      measure();
      trail.refresh();
    }, 200);
  };
  addEventListener('resize', later);
  addEventListener('load', later, { once: true });
  document.fonts?.ready.then(later);
  story.addEventListener('load', later, true); // any image or video in the walk finishing late
  trail.refresh();
  const offPool = bus.on('light:pooled', ({ count }) => trail.setBright(0.55 + 0.45 * Math.min(1, count / 24)));

  /* ───── API ───── */
  const api: Goldline = {
    unspool(p) {
      unspoolP = clamp01(p);
      applyUnspool(unspoolP);
    },
    /** The lane decides where the line goes; the mode only rests it ('hidden') or shows it. */
    setMode(next) {
      trail.setVisible(next !== 'hidden');
      if (next !== 'rewrite') rewriteP = -1;
    },
    rewrite(p) {
      rewriteP = clamp01(p);
      ensureSun();
      applyRewrite(rewriteP);
    },
    refresh() {
      later();
      lastStrD = '';
    },
    dispose() {
      disposed = true;
      gsap.ticker.remove(tick);
      clearTimeout(rt);
      removeEventListener('resize', later);
      story.removeEventListener('load', later, true);
      offPool();
      trail.dispose();
      suns.forEach((e) => e.remove());
      stringG.remove();
      for (const rig of [unspoolRig, rewriteRig]) {
        if (!rig) continue;
        rig.script.forEach((p) => p.removeAttribute('mask'));
        rig.text.forEach((t) => (t.style.opacity = ''));
        rig.mask.remove();
        rig.grad.remove();
        delete (rig.svg as unknown as { __goldRig?: Rig }).__goldRig;
      }
    },
  };
  (window as unknown as { __trail?: unknown }).__trail = trail; // QA: window.__trail.debug()
  return api;
};

export default createGoldline;
