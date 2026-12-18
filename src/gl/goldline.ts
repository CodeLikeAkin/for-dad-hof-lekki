/**
 * The gold line (E2): "the lines are fallen unto me in pleasant places" (Ps 16:6).
 * SVG + GSAP ticker only: works at every tier, including tier 0 (no WebGL).
 *
 *  - unspool(p): scene 1. The "Heritage" script leaves the logo as a thread from the
 *    ring's lower-left terminal and becomes the floor line.
 *  - setMode(mode, anchor): the fixed overlay floor line, per scene.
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
import type { CreateGoldline, Goldline, LineMode } from '../core/contracts';
import { H_ENTRY, SCRIPT_BOX, SPINE, TERMINAL } from './spine';

const NS = 'http://www.w3.org/2000/svg';
const N = 48; // floor line resolution
const SPINE_SAMPLES = 260;
const FEATHER = 34; // logo units, gradient-wipe feather
const COL_CORE = '#F7D9A8';
const COL_GLOW = '#E6B56A';
const COL_GLINT = '#FFF4DF';
/** Phone floor line: its far end never rises above this fraction of the viewport. */
const LOW_Y = 0.7;
/** Elements the line must not cross (within the active scene), plus explicit opt-ins. */
const AVOID_SELECTOR =
  'h1,h2,h3,h4,p,blockquote,figcaption,li,img,video,picture,iframe,button,a,[data-line-avoid]';
const AVOID_MAX = 28;
/** Feathered hole: [padding px, black opacity] from outside in. */
const HOLE_RINGS: [number, number][] = [[30, 0.3], [18, 0.6], [8, 1]];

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

function resample(pts: Pt[], n: number): Pt[] {
  if (pts.length < 2) return Array.from({ length: n }, () => [...(pts[0] ?? [0, 0])] as Pt);
  const acc = lengths(pts);
  const total = acc[acc.length - 1] || 1;
  const out: Pt[] = [];
  let j = 1;
  for (let i = 0; i < n; i++) {
    const d = (i / (n - 1)) * total;
    while (j < acc.length - 1 && acc[j] < d) j++;
    const seg = acc[j] - acc[j - 1] || 1;
    const t = (d - acc[j - 1]) / seg;
    out.push([pts[j - 1][0] + (pts[j][0] - pts[j - 1][0]) * t, pts[j - 1][1] + (pts[j][1] - pts[j - 1][1]) * t]);
  }
  return out;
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

  /* ───── overlay setup ───── */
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
  // Hygiene: everything the line draws sits under an "avoid" mask that cuts feathered holes
  // around text, faces and controls (see AVOID_SELECTOR), so the line never scores through them.
  const avoidId = `gl-avoid-${++uid}`;
  const odefs = el('defs', {}, overlay);
  const avoidMask = el('mask', { id: avoidId, maskUnits: 'userSpaceOnUse', x: -4000, y: -4000, width: 12000, height: 12000 }, odefs);
  el('rect', { x: -4000, y: -4000, width: 12000, height: 12000, fill: '#fff' }, avoidMask);
  const holesG = el('g', {}, avoidMask);
  const rootG = el('g', { class: 'gl-root', mask: `url(#${avoidId})` }, overlay);
  const floorG = el('g', { class: 'gl-floor' }, rootG);
  const floorGlow = stroke(floorG, COL_GLOW, 5, 0.22);
  const floorCore = stroke(floorG, COL_CORE, 1.25, 1);
  const glint = stroke(floorG, COL_GLINT, 2.4, 0.85);
  glint.setAttribute('stroke-dasharray', '1.5 180');
  const stringG = el('g', { class: 'gl-string' }, rootG);
  const strGlow = stroke(stringG, COL_GLOW, 5, 0.22);
  const strCore = stroke(stringG, COL_CORE, 1.4, 1);
  floorG.style.opacity = '0';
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
  let mode: LineMode = 'hidden';
  let anchor: Element | null = null;
  const st = { mix: 1, alpha: 0 };
  let fromPts: Pt[] = resample([[W / 2, H * 1.02], [W / 2, H * 0.42]], N);
  let shown: Pt[] = fromPts.map((p) => [...p] as Pt);
  let unspoolP = 1; // 1 = the line exists (deep links skip scene 1)
  let rewriteP = -1; // <0 = not in rewrite
  let bright = 0.55;
  let lastFloorD = '';
  let lastStrD = '';
  let disposed = false;
  let lowOnly = false;
  let sceneNow = document.documentElement.dataset.scene ?? '';
  let avoidList: Element[] = [];
  let extraAvoid: Element[] = [];
  let holeRects: SVGRectElement[] = [];
  let holeFrame = 0;
  let holesShown = 0;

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

  const foot = (): Pt => [W * 0.5, H * 1.02];
  const toScreen = (svg: SVGSVGElement, pts: Pt[]): Pt[] | null => {
    const m = svg.getScreenCTM();
    if (!m) return null;
    return pts.map(([x, y]) => [m.a * x + m.c * y + m.e - ox, m.b * x + m.d * y + m.f - oy]);
  };
  const rectOf = (e: Element) => {
    const r = e.getBoundingClientRect();
    return { l: r.left - ox, t: r.top - oy, r: r.right - ox, b: r.bottom - oy, w: r.width, h: r.height, cx: r.left - ox + r.width / 2, cy: r.top - oy + r.height / 2 };
  };

  /* ───── floor geometry per mode ───── */
  function floorPts(): Pt[] {
    const F = foot();
    const rm = reduced();
    const phase = rm ? 0 : (scrollY / Math.max(1, H)) * 2.2;
    const amp = rm ? 0 : W * (W < 768 ? 0.025 : 0.045);
    const meander = (pts: Pt[]) =>
      pts.map(([x, y], i) => {
        const t = i / (pts.length - 1);
        return [x + Math.sin(phase + t * 5.2) * amp * Math.pow(1 - t, 1.5) * t * 2.2, y] as Pt;
      });
    switch (mode) {
      case 'underline': {
        if (!anchor) break;
        const r = rectOf(anchor);
        const y = r.b + 12;
        const a = cubic(F, [F[0], F[1] - H * 0.25], [r.l - 20, y + 40], [r.l, y], 28);
        const b: Pt[] = [];
        for (let i = 1; i <= 20; i++) b.push([r.l + (r.w * i) / 20, y + Math.sin(i * 0.6 + phase) * 1.5]);
        return resample([...meander(a), ...b], N);
      }
      case 'thread': {
        if (!anchor) break;
        const marks = Array.from(anchor.querySelectorAll('[data-line]'));
        const list = (marks.length ? marks : [anchor]).map(rectOf).sort((p, q) => p.cx - q.cx);
        const poly: Pt[] = [F];
        list.forEach((r, i) => {
          const p: Pt = [r.cx, r.b + 10];
          if (i === 0) poly.push(...cubic(F, [F[0], F[1] - H * 0.2], [p[0], p[1] + H * 0.15], p, 16).slice(1));
          else {
            const prev = poly[poly.length - 1];
            poly.push([(prev[0] + p[0]) / 2, Math.max(prev[1], p[1]) + 18], p);
          }
        });
        return resample(poly, N);
      }
      default:
        break;
    }
    // floor / toward / hidden / rewrite / fallbacks: from the feet to the vanishing point
    const phone = W < 768 || W / H < 0.8;
    let T: Pt = [W * 0.5, H * (mode === 'toward' ? 0.55 : 0.42)];
    if (anchor) {
      const r = rectOf(anchor);
      T = r.h > H * 0.6 ? [r.cx, r.t + r.h * (mode === 'toward' ? 0.55 : 0.42)] : [r.cx, r.b + 8];
    }
    // Phone: the floor line lives in the lower third (never climbs through the copy).
    if (phone || lowOnly) T = [W * 0.5 + (T[0] - W * 0.5) * 0.5, Math.max(T[1], H * LOW_Y)];
    const pts = cubic(F, [F[0], F[1] + (T[1] - F[1]) * 0.45], [T[0], F[1] + (T[1] - F[1]) * 0.8], T, N);
    return meander(pts);
  }

  /* ───── unspool / rewrite strings ───── */
  function floorSegFrom(T: Pt, n = 60): Pt[] {
    const F = foot();
    return cubic(T, [T[0] - W * 0.05, T[1] + H * 0.18], [F[0], F[1] - H * 0.28], F, n);
  }
  function floorSegTo(T: Pt, n = 60): Pt[] {
    const F = foot();
    return cubic(F, [F[0], F[1] - H * 0.3], [T[0] - W * 0.08, T[1] + H * 0.15], T, n);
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
    const seg = floorSegFrom(term[0]);
    const alpha = smooth(0, 0.04, p) * (1 - smooth(0.85, 1, p));
    if (rig.spine) {
      const sp = toScreen(rig.svg, rig.spinePts);
      if (!sp) return false;
      const ls = lengths(sp).at(-1) ?? 0;
      const lf = lengths(seg).at(-1) ?? 0;
      drawString([...sp, ...seg.slice(1)], p * ls, ls + p * lf, alpha);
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
    if (p < 0 || p >= 1 || reduced()) return false;
    const rig = getRewriteRig();
    const entry = toScreen(rig.svg, [H_ENTRY]);
    if (!entry) return false;
    const seg = floorSegTo(entry[0]);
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
  // Avoid set = text/media inside whichever scene sections are on screen, plus [data-line-avoid]
  // anywhere. Re-collected only when the set of on-screen sections changes.
  let avoidKey = '';
  function collectAvoid() {
    const secs = Array.from(document.querySelectorAll<HTMLElement>('section[data-scene]')).filter((sec) => {
      const r = sec.getBoundingClientRect();
      return r.bottom > 0 && r.top < H && r.height > 0;
    });
    const key = secs.map((x) => x.id).join(',');
    if (key === avoidKey) return;
    avoidKey = key;
    const own = secs.flatMap((sec) => Array.from(sec.querySelectorAll(AVOID_SELECTOR)));
    const global = Array.from(document.querySelectorAll('[data-line-avoid]'));
    avoidList = [...new Set([...own, ...global])].filter((e) => !e.closest('.bg,[data-line-allow]'));
  }
  const isShown = (e: Element) => {
    const cv = (e as Element & { checkVisibility?: (o?: object) => boolean }).checkVisibility;
    return !cv || cv.call(e, { opacityProperty: true, visibilityProperty: true });
  };
  const ownText = (e: Element) => Array.from(e.childNodes).some((n) => n.nodeType === 3 && /\S/.test(n.textContent ?? ''));
  function updateHoles() {
    const keep = (e: Element) => !(anchor && (e === anchor || anchor.contains(e) || e.contains(anchor)));
    const boxes: { l: number; t: number; r: number; b: number }[] = [];
    for (const e of [...avoidList, ...extraAvoid]) {
      if (boxes.length >= AVOID_MAX) break;
      if (!keep(e)) continue;
      const r = e.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) continue;
      if (r.bottom < 0 || r.top > H || r.right < 0 || r.left > W) continue;
      if (r.width * r.height > W * H * 0.55) continue; // backgrounds / full-bleed plates
      if (!isShown(e)) continue;
      // Word-split text (spans revealed one by one): the block counts once its first word shows.
      const first = e.firstElementChild;
      if (first && !ownText(e) && !isShown(first)) continue;
      boxes.push({ l: r.left - ox, t: r.top - oy, r: r.right - ox, b: r.bottom - oy });
    }
    const need = boxes.length * HOLE_RINGS.length;
    while (holeRects.length < need) holeRects.push(el('rect', { fill: '#000', rx: 12 }, holesG));
    let k = 0;
    for (const bx of boxes)
      for (const [pad, op] of HOLE_RINGS) {
        const rr = holeRects[k++];
        rr.setAttribute('x', (bx.l - pad).toFixed(1));
        rr.setAttribute('y', (bx.t - pad).toFixed(1));
        rr.setAttribute('width', (bx.r - bx.l + pad * 2).toFixed(1));
        rr.setAttribute('height', (bx.b - bx.t + pad * 2).toFixed(1));
        rr.setAttribute('fill-opacity', String(op));
      }
    for (let i = k; i < holesShown; i++) holeRects[i].setAttribute('width', '0');
    holesShown = k;
  }

  function tick() {
    if (disposed || document.hidden) return;
    if (holeFrame++ % 2 === 0 && (floorG.style.opacity !== '0' || stringG.style.opacity !== '0')) {
      if (holeFrame % 16 === 1) collectAvoid();
      updateHoles();
    }
    // strings
    let strOn = false;
    if (rewriteP >= 0 && mode === 'rewrite') strOn = stringForRewrite(rewriteP);
    else if (unspoolP > 0 && unspoolP < 1) strOn = stringForUnspool(unspoolP);
    if (!strOn && stringG.style.opacity !== '0') stringG.style.opacity = '0';

    // floor
    // The floor waits for the logo to unspool, but only in This Way: deep links skip it.
    const beforeWalk = !sceneNow || sceneNow === 'gate' || sceneNow === 'thisway';
    const gate = unspoolP >= 1 || !beforeWalk ? 1 : smooth(0.8, 1, unspoolP);
    const modeAlpha = mode === 'rewrite' ? 0 : st.alpha;
    const a = modeAlpha * gate * bright;
    floorG.style.opacity = a.toFixed(3);
    if (a <= 0.001 && st.mix >= 1) return;
    const target = floorPts();
    const m = st.mix;
    shown = target.map(([x, y], i) => [fromPts[i][0] + (x - fromPts[i][0]) * m, fromPts[i][1] + (y - fromPts[i][1]) * m]);
    const d = smoothD(shown);
    if (d !== lastFloorD) {
      floorCore.setAttribute('d', d);
      floorGlow.setAttribute('d', d);
      glint.setAttribute('d', d);
      lastFloorD = d;
    }
    glint.setAttribute('stroke-dashoffset', ((scrollY * 0.6) % 181.5).toFixed(1));
  }
  gsap.ticker.add(tick);

  const onResize = () => measure();
  addEventListener('resize', onResize);
  const offPool = bus.on('light:pooled', ({ count }) => {
    bright = 0.55 + 0.45 * Math.min(1, count / 24);
  });
  const offEnter = bus.on('scene:enter', ({ id }) => {
    sceneNow = id;
    avoidKey = '';
    collectAvoid();
  });

  /* ───── API ───── */
  const api: Goldline & {
    avoid(els: Element[] | null): void;
    setLow(on: boolean): void;
  } = {
    /** Extra (not in contract): add elements the line must avoid, beyond the automatic set. */
    avoid(els) {
      extraAvoid = els ? [...els] : [];
    },
    /** Extra: force the lower-third floor line on every viewport (phones always get it). */
    setLow(on) {
      lowOnly = on;
    },
    unspool(p) {
      unspoolP = clamp01(p);
      applyUnspool(unspoolP);
    },
    setMode(next, a) {
      if (next === mode && (a ?? null) === anchor) return;
      fromPts = shown.map((p) => [...p] as Pt);
      if (mode === 'hidden' || st.alpha <= 0.01) {
        // appearing: no morph from a stale shape
        mode = next;
        anchor = a ?? null;
        fromPts = floorPts();
        st.mix = 1;
      } else {
        mode = next;
        anchor = a ?? null;
        st.mix = 0;
        gsap.to(st, { mix: 1, duration: reduced() ? 0.2 : 0.8, ease: 'power2.inOut', overwrite: 'auto' });
      }
      gsap.to(st, { alpha: next === 'hidden' ? 0 : 1, duration: reduced() ? 0.2 : 0.6, ease: 'sine.inOut' });
      if (next !== 'rewrite') rewriteP = -1;
    },
    rewrite(p) {
      rewriteP = clamp01(p);
      ensureSun();
      if (mode !== 'rewrite') api.setMode('rewrite');
      applyRewrite(rewriteP);
    },
    refresh() {
      measure();
      avoidKey = '';
      collectAvoid();
      lastFloorD = '';
      lastStrD = '';
    },
    dispose() {
      disposed = true;
      gsap.ticker.remove(tick);
      removeEventListener('resize', onResize);
      offPool();
      offEnter();
      rootG.remove();
      suns.forEach((e) => e.remove());
      odefs.remove();
      floorG.remove();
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
  return api;
};

export default createGoldline;
