/**
 * The gate: "The Walk In". A real photograph of a church aisle leading to a closed pair of
 * gothic wooden doors (slot gate.hall; a portrait crop, gate.hall-portrait, on phones).
 *
 * At rest it is the untouched photo, graded to night, with light leaking faintly at the
 * seam and under the doors. The two door leaves are cut out of the same photograph (exact
 * rectangles + the pointed arch, measured on the source) and laid over a plane of warm light.
 * On "Walk in": the camera walks down the aisle (a transform on the plate, compositor only),
 * the vignette tightens, the doors swing open in 3D on their outer hinges, light floods the
 * hall and the frame blows out to warm white; then the walk begins.
 *
 * Everything is placed in the photograph's own pixel space times one scale, so the cut leaves
 * always sit exactly on the doors of the photo, at any viewport.
 */
import { media } from './media/manifest.generated';

/* Source geometry (px in the 4890x3349 original, measured on the image). */
const DOOR = { x0: 2140, x1: 2668, y0: 2184, y1: 2989, seam: 2400 };
type Variant = { slot: string; cx: number; cy: number; cw: number; ch: number };
const LAND: Variant = { slot: 'gate.hall', cx: 0, cy: 0, cw: 4890, ch: 3349 };
const PORT: Variant = { slot: 'gate.hall-portrait', cx: 1471, cy: 0, cw: 1858, ch: 3349 }; // crop x 0.3008, w 0.38
const LOGO_AR = 418.9 / 358.7;
const pick = () => (innerWidth / innerHeight < 0.75 ? PORT : LAND);

type Img = { w: number; url: string };
const asset = (slot: string) => media(slot)?.image;

interface Geo {
  W: number;
  H: number;
  s: number; // source px -> screen px
  left: number; // plate offset (screen px)
  top: number;
  door: { x: number; y: number; w: number; h: number; seam: number }; // screen px, camera at rest
}

function geometry(v: Variant, W: number, H: number): Geo {
  // Cover, with a little headroom on wide screens so the door can sit low under the logo.
  const s = Math.max(W / v.cw, H / v.ch) * (W / H < 0.75 ? 1 : 1.04);
  const left = Math.min(0, Math.max(W - v.cw * s, W / 2 - (DOOR.seam - v.cx) * s));
  const top = Math.min(0, Math.max(H - v.ch * s, H * 0.885 - (DOOR.y1 - v.cy) * s));
  return {
    W,
    H,
    s,
    left,
    top,
    door: {
      x: left + (DOOR.x0 - v.cx) * s,
      y: top + (DOOR.y0 - v.cy) * s,
      w: (DOOR.x1 - DOOR.x0) * s,
      h: (DOOR.y1 - DOOR.y0) * s,
      seam: left + (DOOR.seam - v.cx) * s,
    },
  };
}

const px = (n: number) => `${n.toFixed(1)}px`;
const srcset = (l?: Img[]) => (l ?? []).map((s) => `${s.url} ${s.w}w`).join(', ');

/* ───────────── dust motes in the light under the doors ───────────── */

function dust(canvas: HTMLCanvasElement, getGeo: () => Geo) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return { stop() {}, resize() {} };
  const dpr = Math.min(1.5, devicePixelRatio || 1);
  let g = getGeo();
  const N = g.W < 700 ? 45 : 80;
  const motes = Array.from({ length: N }, () => ({ u: Math.random() * 2 - 1, k: Math.random(), v: 0.02 + Math.random() * 0.05, ph: Math.random() * 6.28, s: 0.5 + Math.random() * 1.3 }));
  const resize = () => {
    g = getGeo();
    canvas.width = Math.round(g.W * dpr);
    canvas.height = Math.round(g.H * dpr);
  };
  resize();
  let raf = 0;
  let last = performance.now();
  const frame = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, g.W, g.H);
    ctx.globalCompositeOperation = 'lighter';
    const d = g.door;
    const top = d.y + d.h * 0.15;
    const bottom = Math.min(g.H, d.y + d.h * 2.2);
    for (const m of motes) {
      m.k -= m.v * dt; // drifting up, towards the door
      m.ph += dt * 0.8;
      if (m.k < 0) {
        m.k = 1;
        m.u = Math.random() * 2 - 1;
      }
      const y = top + (bottom - top) * m.k;
      const x = d.seam + m.u * d.w * (0.45 + 0.9 * m.k) + Math.sin(m.ph) * 5;
      const a = (1 - m.u * m.u) * (1 - m.k * 0.6) * (0.25 + 0.35 * Math.sin(m.ph * 2.1) ** 2);
      if (a < 0.02) continue;
      ctx.fillStyle = `rgba(247, 217, 168, ${a.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(x, y, m.s, 0, 6.283);
      ctx.fill();
    }
    raf = requestAnimationFrame(frame);
  };
  const run = () => {
    cancelAnimationFrame(raf);
    if (document.hidden) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  };
  document.addEventListener('visibilitychange', run);
  run();
  return {
    stop() {
      cancelAnimationFrame(raf);
      document.removeEventListener('visibilitychange', run);
    },
    resize,
  };
}

/* ───────────── wiring ───────────── */

export type GateSfx = (name: 'breath' | 'step' | 'door') => void;

export interface GateScene {
  /** Walk down the aisle and open the doors; resolves when the light has filled the frame. */
  open(sfx?: GateSfx): Promise<void>;
  destroy(): void;
}

export function initGate(gate: HTMLElement, o: { reducedMotion: boolean; motes: boolean }): GateScene {
  const q = <T extends Element>(sel: string) => gate.querySelector<T>(sel)!;
  const plate = q<HTMLElement>('.gh-plate');
  const doorEl = q<HTMLElement>('.gh-door');
  const leak = q<HTMLElement>('.gh-leak');
  const leaves = [q<HTMLElement>('.gh-leaf--l'), q<HTMLElement>('.gh-leaf--r')];
  const canvas = q<HTMLCanvasElement>('.gw-dust');
  // Safari < 16 has no overflow: clip; never let the gate itself scroll.
  gate.addEventListener('scroll', () => gate.scrollTop && (gate.scrollTop = 0), { passive: true });
  let v = pick();
  let g = geometry(v, innerWidth, innerHeight);

  /* The photograph, as a <picture> (the browser picks AVIF/WebP/JPEG and the width; it is
     scaled up during the walk, so it asks for ~1.6x the plate). The leaves reuse that file. */
  const pic = document.createElement('picture');
  const sAvif = document.createElement('source');
  const sWebp = document.createElement('source');
  sAvif.type = 'image/avif';
  sWebp.type = 'image/webp';
  const img = document.createElement('img');
  img.alt = '';
  img.decoding = 'async';
  img.setAttribute('fetchpriority', 'high');
  pic.append(sAvif, sWebp, img);
  q<HTMLElement>('.gh-photo').append(pic);
  const setSource = () => {
    const a = asset(v.slot) ?? asset(LAND.slot);
    if (!a) return;
    const sizes = `${Math.round(Math.min(2560, v.cw * g.s * 1.6))}px`;
    for (const [el, list] of [[sAvif, a.avif], [sWebp, a.webp]] as const) {
      el.srcset = srcset(list);
      el.sizes = sizes;
    }
    img.sizes = sizes;
    img.srcset = srcset(a.jpg);
    img.src = a.jpg?.[a.jpg.length - 1]?.url ?? '';
  };
  img.addEventListener('load', () => {
    plate.style.setProperty('--photo', `url("${img.currentSrc || img.src}")`);
    gate.classList.add('has-photo');
  });

  const layout = () => {
    const nv = pick();
    const changed = nv !== v;
    v = nv;
    g = geometry(v, innerWidth, innerHeight);
    const { s, door } = g;
    const pw = v.cw * s;
    const ph = v.ch * s;
    Object.assign(plate.style, { left: px(g.left), top: px(g.top), width: px(pw), height: px(ph) });
    plate.style.setProperty('--pw', px(pw));
    plate.style.setProperty('--ph', px(ph));
    // the door, in plate coordinates
    const dx = (DOOR.x0 - v.cx) * s;
    const dy = (DOOR.y0 - v.cy) * s;
    const seam = (DOOR.seam - DOOR.x0) * s;
    for (const el of [doorEl, leak]) Object.assign(el.style, { left: px(dx), top: px(dy), width: px(door.w), height: px(door.h) });
    doorEl.style.setProperty('--seam', px(seam));
    leak.style.setProperty('--seam', px(seam));
    leaves[0].style.width = px(seam);
    leaves[1].style.width = px(door.w - seam);
    leaves[1].style.left = px(seam);
    // each leaf shows exactly its own patch of the photograph
    leaves[0].style.backgroundPosition = `${px(-dx)} ${px(-dy)}`;
    leaves[1].style.backgroundPosition = `${px(-dx - seam)} ${px(-dy)}`;
    // the words sit on the photograph: logo in the top third, the button on the threshold
    const st = gate.style;
    const logoW = Math.min(0.56 * g.W, 0.22 * g.H * LOGO_AR, 280);
    const logoTop = Math.max(0.06 * g.H, 34);
    st.setProperty('--logo-top', px(logoTop));
    st.setProperty('--logo-w', px(logoW));
    st.setProperty('--tag-y', px(logoTop + logoW / LOGO_AR + 0.016 * g.H));
    st.setProperty('--thr', px(door.y + door.h));
    st.setProperty('--door-x', px(door.seam));
    st.setProperty('--door-y', px(door.y + door.h * 0.55));
    st.setProperty('--door-w', px(door.w));
    if (changed || !img.srcset) setSource();
  };
  layout();

  const motes = o.motes && !o.reducedMotion ? dust(canvas, () => g) : null;
  let raf = 0;
  const onResize = () => {
    if (gate.classList.contains('is-opening')) return;
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      layout();
      motes?.resize();
    });
  };
  addEventListener('resize', onResize);

  return {
    open(sfx) {
      gate.classList.add('is-opening');
      if (o.reducedMotion) {
        gate.classList.add('is-flooded');
        return new Promise((r) => setTimeout(r, 350));
      }
      /* 1. the walk: the camera moves down the aisle to the door (2.6s, ease-in-out). */
      const { door, H } = g;
      const cy = door.y + door.h * 0.55;
      const k = Math.min(5.5, (H * 1.0) / door.h, (g.W * 0.9) / door.w); // the door fills the frame, never beyond it
      // Keep the scaled plate covering the frame: on tall screens the zoom is width-capped, so an
      // unclamped lift would pull the photo's bottom edge up into view.
      const bottom = g.top + v.ch * g.s;
      const lift = (t: number, kk: number) =>
        Math.min(-cy - (g.top - cy) * kk, Math.max(H - cy - (bottom - cy) * kk, t));
      const k1 = 1 + (k - 1) * 0.28;
      const dy = lift(H / 2 - cy, k);
      const dy1 = lift((H / 2 - cy) * 0.3, k1);
      plate.style.transformOrigin = `${px(door.seam - g.left)} ${px(cy - g.top)}`;
      plate.animate(
        [
          { transform: 'translate3d(0, 0, 0) scale(1)' },
          { transform: `translate3d(0, ${px(dy1)}, 0) scale(${k1.toFixed(3)})`, offset: 0.45 },
          { transform: `translate3d(0, ${px(dy)}, 0) scale(${k.toFixed(3)})` },
        ],
        { duration: 2600, easing: 'cubic-bezier(0.45, 0, 0.3, 1)', fill: 'forwards' },
      );
      sfx?.('breath');
      [300, 950, 1550].forEach((t) => setTimeout(() => sfx?.('step'), t));
      /* 2. the doors swing open on their outer hinges and the light floods out. */
      setTimeout(() => {
        sfx?.('door');
        gate.classList.add('is-doors');
      }, 1850);
      /* 3. the frame blows out to warm white. */
      setTimeout(() => gate.classList.add('is-flooded'), 2700);
      return new Promise((r) => setTimeout(r, 3300));
    },
    destroy() {
      removeEventListener('resize', onResize);
      motes?.stop();
    },
  };
}
