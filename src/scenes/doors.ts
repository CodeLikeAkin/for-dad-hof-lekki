/**
 * The doors: one component for Film and the Turn, driven by one number d (0 closed → 1 through).
 * Spec: docs/10-teardown.md, Pick 4 "Our version spec: doors and light", plus FEEDBACK 1 to 3.
 *
 * A real little set in CSS 3D (perspective on .dr, preserve-3d on the world):
 *  - a wall at z = 0 with a doorway cut in it (clip-path, even-odd), a frame round the doorway and
 *    jambs (the wall's thickness) running back from its edges;
 *  - two leaves hinged on the outer edges, each with a front (raised, bevelled panels and a handle
 *    that stands proud), an edge (the leaf's thickness) and a back; they swing toward you;
 *  - a dim room behind (z = −R): floor, a lit aisle, pews and columns, and the bloom;
 *  - light in front: crack, halo on the wall, rays, floor spill, dust, rim light on the leaves.
 * Beats: d 0–.10 a crack of light, .10–.60 the leaves swing (darkening, rim lit), .60–1 the camera
 * walks through the doorway (the world moves toward you along z) until the room fills the screen.
 * Film puts its screen in the slot (a plane at the room's depth, so it grows exactly like the
 * room); the Turn ends in a Dawn veil that hands over to the whip-pan.
 *
 * Phones: only transform and opacity change per frame; every gradient is static. No filters, no
 * blend modes (they would flatten the 3D). No light shape has a straight edge.
 * Reduced motion: nothing moves in space; the leaves fade and the light is simply on.
 */
import { h } from '../core/dom';
import { reduced } from './kit';

export type DoorEnd = 'room' | 'veil';

export interface Doors {
  el: HTMLElement;
  /** The slot behind the doorway (Film's screen goes here). */
  slot: HTMLElement;
  /** Drive everything from one number, 0..1. */
  set(d: number): void;
  /** Re-measure (call on resize; also runs on first set). */
  layout(): void;
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const sm = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

function leaf(side: 'l' | 'r') {
  const panel = (pos: 'top' | 'bot') => h('div', { class: `dr-panel dr-panel--${pos}` }, h('i', { class: 'dr-field' }));
  return h(
    'div',
    { class: `dr-leaf dr-leaf--${side}` },
    h('div', { class: 'dr-face dr-f' }, panel('top'), panel('bot'), h('i', { class: 'dr-shade' }), h('i', { class: 'dr-rim' })),
    h('div', { class: 'dr-edge dr-f' }, h('i', { class: 'dr-edge__lit' })),
    h('div', { class: 'dr-back dr-f' }, h('i', { class: 'dr-back__panel' })),
    h('div', { class: 'dr-handle dr-f' }, h('i', { class: 'dr-rose' }), h('i', { class: 'dr-bar' }), h('i', { class: 'dr-glint' })),
  );
}

export function createDoors(opts: { end: DoorEnd; slot?: HTMLElement | null }): Doors {
  const slot = h('div', { class: 'dr-slot', 'data-line-pose': '' });
  if (opts.slot) slot.append(opts.slot);
  const room = h(
    'div',
    { class: 'dr-room' },
    h('i', { class: 'dr-aisle' }),
    h('i', { class: 'dr-bloom' }),
    h('div', { class: 'dr-sil' }, h('i', { class: 'dr-floor' }), ...[1, 2, 3, 4].map((i) => h('i', { class: `dr-col dr-col--${i}` })), ...[1, 2, 3, 4, 5, 6].map((i) => h('i', { class: `dr-pew dr-pew--${i}` }))),
  );
  const way = h(
    'div',
    { class: 'dr-way' },
    h('i', { class: 'dr-jamb dr-jamb--l' }),
    h('i', { class: 'dr-jamb dr-jamb--r' }),
    h('i', { class: 'dr-jamb dr-jamb--t' }),
    leaf('l'),
    leaf('r'),
    h('i', { class: 'dr-crack', 'data-line': 'doors:0' }),
  );
  const world = h(
    'div',
    { class: 'dr-world' },
    room,
    h('i', { class: 'dr-wall' }),
    h('i', { class: 'dr-frame' }, h('i', { class: 'dr-frame__lit' })),
    h('i', { class: 'dr-halo' }),
    way,
    h('i', { class: 'dr-rays' }),
    h('i', { class: 'dr-spill' }),
    h('i', { class: 'dr-dust' }),
  );
  const el = h(
    'div',
    { class: `dr dr--${opts.end}`, 'aria-hidden': opts.slot ? null : 'true' },
    h('i', { class: 'dr-backdrop' }),
    slot,
    world,
    // The doorway's resting footprint, for the gold line (it never transforms).
    h('i', { class: 'dr-foot', 'data-line-avoid': '' }),
    h('i', { class: 'dr-veil' }),
  );

  const $ = <T extends HTMLElement = HTMLElement>(sel: string) => Array.from(el.querySelectorAll<T>(sel));
  const L = el.querySelector<HTMLElement>('.dr-leaf--l')!;
  const R_ = el.querySelector<HTMLElement>('.dr-leaf--r')!;
  const faces = $('.dr-f');
  const shades = $('.dr-shade');
  const rims = $('.dr-rim, .dr-edge__lit');
  const glints = $('.dr-glint');
  const one = (s: string) => el.querySelector<HTMLElement>(s)!;
  const crack = one('.dr-crack'), bloom = one('.dr-bloom'), halo = one('.dr-halo'), rays = one('.dr-rays');
  const spill = one('.dr-spill'), dust = one('.dr-dust'), sil = one('.dr-sil'), aisle = one('.dr-aisle');
  const frameLit = one('.dr-frame__lit'), veil = one('.dr-veil');
  const jambs = $('.dr-jamb');

  let P = 1000, Rz = 720, W = 0, H = 0, last = -1;

  function layout() {
    W = el.clientWidth;
    H = el.clientHeight;
    if (!W || !H) return;
    const desk = W >= 1024;
    // The doorway: tall double doors; on narrow screens the frame keeps the gold line's lane clear.
    let hh = H * (desk ? 0.7 : 0.62);
    let hw = hh * 0.64;
    const maxOuter = W - (W < 768 ? 84 : 120);
    if (hw * 1.15 > maxOuter) {
      hw = maxOuter / 1.15;
      hh = Math.min(H * 0.6, hw * 1.85);
    }
    const F = Math.max(10, hw * 0.075); // frame
    const cx = W / 2, cy = H * (W < 768 ? 0.42 : 0.45);
    P = hh * 1.15; // camera distance: close enough that the swinging leaves read in depth
    // The room's depth: at the end the wall has grown P / (P − R) times, enough for the doorway
    // (plus its frame) to be well past every screen edge.
    // The jambs reach back J into the wall, so their far edges must clear the screen too.
    const J = hw * 0.13;
    const need = 1.08 * Math.max(W / hw, (2 * Math.max(cy, H - cy)) / hh);
    Rz = Math.max(P * (1 - 1 / 3.2), P + J - P / need);
    const s = el.style;
    const px = (n: number) => `${n.toFixed(1)}px`;
    s.setProperty('--cx', px(cx));
    s.setProperty('--cy', px(cy));
    s.setProperty('--hw', px(hw));
    s.setProperty('--hh', px(hh));
    s.setProperty('--lw', px(hw / 2));
    s.setProperty('--F', px(F));
    s.setProperty('--J', px(J)); // wall thickness
    s.setProperty('--T', px(Math.max(5, hw * 0.024))); // leaf thickness
    s.setProperty('--P', px(P));
    s.setProperty('--R', px(Rz));
    s.setProperty('--k', ((P + Rz) / P).toFixed(4));
    last = -1;
  }

  const op = (e: HTMLElement, v: number) => (e.style.opacity = v < 0.002 ? '0' : v > 0.998 ? '1' : v.toFixed(3));
  const opAll = (list: HTMLElement[], v: number) => list.forEach((e) => op(e, v));

  let cur = 0;
  new ResizeObserver(() => {
    layout();
    set(cur);
  }).observe(el);

  function set(dIn: number) {
    cur = clamp01(dIn);
    if (!W) layout();
    if (!W) return; // hidden (the story mounts while #story is hidden): try again next time
    const d = cur;
    if (Math.abs(d - last) < 0.0005) return;
    last = d;
    const rm = reduced();
    const film = opts.end === 'room';
    const crackT = sm(0, 0.1, d), open = sm(0.1, 0.6, d), push = sm(0.6, 1, d);
    const gap = Math.sin(open * Math.PI * 0.5);
    // Film lands in a calm room: the light settles before the doors' world is switched off.
    const fade = opts.end === 'room' ? 1 - sm(0.84, 1, d) : 1;
    el.classList.toggle('is-through', d >= 0.999 && film);

    if (rm) {
      // Nothing moves in space. The light is on; the leaves fade; the slot (or veil) fades in.
      L.style.transform = R_.style.transform = '';
      opAll(faces, 1 - sm(0.1, 0.5, d));
      opAll(shades, 0);
      opAll(rims, 0);
      opAll(glints, 0);
      op(crack, 0);
      // The light behind the doors is simply on; the light in front comes up as the leaves go,
      // so it never lies across closed doors. Nothing turns or grows.
      [bloom, aisle].forEach((e) => op(e, 1));
      const front = sm(0.1, 0.5, d);
      [halo, rays, spill, frameLit].forEach((e) => op(e, front));
      rays.style.transform = spill.style.transform = '';
      op(dust, 0);
      op(sil, film ? 1 - sm(0.5, 0.8, d) : 1);
      (world.style.transform = ''), (slot.style.transform = '');
      op(world, film ? 1 - sm(0.5, 0.72, d) : 1);
      if (film) op(slot, sm(0.5, 0.75, d));
      op(veil, film ? 0 : sm(0.7, 1, d));
      return;
    }

    // Leaves: hinged on the outer edges, swinging toward you to 98°.
    const ang = open * 98;
    L.style.transform = `rotateY(${(-ang).toFixed(2)}deg)`;
    R_.style.transform = `rotateY(${ang.toFixed(2)}deg)`;
    const leafA = 1 - sm(0.62, 0.78, d); // gone before the camera reaches their tips
    opAll(faces, leafA);
    opAll(shades, open * 0.45); // the fronts turn away from the light
    opAll(rims, Math.min(1, open * 3) * (1 - push));
    opAll(glints, Math.min(1, crackT * 0.4 + gap) * (1 - push));

    // Light.
    op(crack, crackT * (1 - sm(0.1, 0.22, d)));
    crack.style.transform = `scaleX(${(0.35 + crackT * 0.65).toFixed(3)})`;
    op(bloom, Math.min(1, crackT * 0.3 + gap) * fade);
    bloom.style.transform = `scale(${(0.55 + gap * 0.55).toFixed(3)})`;
    op(aisle, gap * fade);
    op(halo, gap * (1 - push * 0.8) * fade);
    op(rays, gap * 0.85 * (1 - push * 0.75) * fade);
    rays.style.transform = `rotate(${(d * 24).toFixed(2)}deg) scale(${(0.55 + gap * 0.5).toFixed(3)})`;
    op(spill, gap * (1 - push * 0.5) * fade);
    spill.style.transform = `scale(${(0.3 + gap * 0.7).toFixed(3)}, ${(0.6 + gap * 0.4).toFixed(3)})`;
    op(dust, gap * (1 - push * 0.6) * fade);
    op(frameLit, gap * (1 - push * 0.5) * fade);
    op(sil, film ? 1 - sm(0.66, 0.86, d) : 1);
    opAll(jambs, 1 - sm(0.9, 1, d));

    // Camera: walk through the doorway. A plane at the room's depth (the slot) grows from
    // P / (P + R) to exactly 1 as the world comes toward us by R.
    const z = Rz * push;
    world.style.transform = `translateZ(${z.toFixed(1)}px)`;
    op(world, 1);
    if (film) {
      const sc = P / (P + Rz - z);
      slot.style.transform = sc > 0.9995 ? '' : `scale(${sc.toFixed(4)})`;
      op(slot, sm(0.5, 0.9, d));
      op(veil, 0);
    } else {
      op(veil, sm(0.8, 1, d));
    }
  }

  return { el, slot, set, layout };
}

/** The Turn's last door frame (the Dawn veil) as a plate for the GL whip-pan's first frame. */
export function veilPlate(w = 1600, hgt = 900): string {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = hgt;
  const g = c.getContext('2d');
  if (!g) return '';
  g.fillStyle = '#f7d9a8';
  g.fillRect(0, 0, w, hgt);
  const r = g.createRadialGradient(w / 2, hgt * 0.45, 0, w / 2, hgt * 0.45, Math.max(w, hgt) * 0.55);
  r.addColorStop(0, 'rgba(255,247,230,1)');
  r.addColorStop(0.45, 'rgba(255,247,230,0.45)');
  r.addColorStop(1, 'rgba(255,247,230,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, w, hgt);
  return c.toDataURL('image/jpeg', 0.9);
}
