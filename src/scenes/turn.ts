/**
 * 10 — The Turn. "DAD, look behind you." The drawn doors part on scroll (p .12–.25, light floods
 * through the gap), then E2's GL whip-pan commits the 180° turn into the members (p .30,
 * reverses below .25). The DOM holds the front plate + doors before and the shout-out after.
 * Tier 0: the same doors (CSS 3D), then a crossfade with a 6% slide. Reduced motion: the leaves
 * fade instead of swinging.
 */
import { gsap } from 'gsap';
import { fx } from '../core/fx';
import { bus } from '../core/bus';
import { h } from '../core/dom';
import { playable, picture, entry } from '../core/assets';
import type { PlayerHandle } from '../core/contracts';
import { section, verse, onProgress, crossing, reduced, type SceneModule } from './kit';
import '../gl/doors.css';

/** Door leaves in the front plate, as fractions of the image (measured from turn-front). */
const OPENING = { x: 0.3, y: 0.1042, w: 0.4, h: 0.8194 };
/** The light beyond the doors; doors.css paints the same field (.tn-opening). */
const LIGHT_STOPS: [number, string][] = [[0, '#fffdf6'], [0.35, '#fbe7c4'], [0.7, '#f2c98a'], [1, '#d9a35e']];

/** The front plate with the doors fully open, for the GL whip-pan's first frame. */
async function openDoorsPlate(url: string): Promise<string> {
  const img = new Image();
  img.decoding = 'async';
  img.src = url;
  await img.decode();
  const W = img.naturalWidth, H = img.naturalHeight;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  if (!g) return url;
  g.drawImage(img, 0, 0);
  const x = OPENING.x * W, y = OPENING.y * H, w = OPENING.w * W, h = OPENING.h * H;
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  g.translate(x + w * 0.5, y + h * 0.45);
  g.scale(w * 0.6, h * 0.55);
  const rg = g.createRadialGradient(0, 0, 0, 0, 0, 1);
  for (const [o, col] of LIGHT_STOPS) rg.addColorStop(o, col);
  g.fillStyle = rg;
  g.fillRect(-2, -2, 4, 4);
  g.restore();
  // the spill (.tn-spill at full strength), screened over the room
  g.globalCompositeOperation = 'screen';
  const glow = (cx: number, cy: number, rx: number, ry: number, a: number) => {
    g.save();
    g.translate(cx, cy);
    g.scale(rx, ry);
    const r = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    r.addColorStop(0, `rgba(255,236,200,${a})`);
    r.addColorStop(0.7, 'rgba(255,236,200,0)');
    g.fillStyle = r;
    g.fillRect(-1, -1, 2, 2);
    g.restore();
  };
  glow(W * 0.5, H * 0.468, W * 0.34, H * 1.1 * 0.58, 0.5);
  glow(W * 0.5, H * 0.945, W * 0.46, H * 1.1 * 0.16, 0.55);
  return c.toDataURL('image/jpeg', 0.9);
}

let shout: PlayerHandle | null = null;

const bestUrl = (slot: string): string | undefined => {
  const e = entry(slot);
  const list = e?.image?.jpg ?? e?.image?.webp;
  return list?.[list.length - 1]?.url ?? e?.video?.poster;
};

export const turn: SceneModule = {
  id: 'turn',
  title: 'Look behind you',
  layout: 'sticky',
  available: () => true,

  build({ story }) {
    const s = story.turn;
    const el = section('turn', 'Look behind you', 'sticky', [2.5, 2.5]);
    const host = h('div', { class: 'tn-player' });
    const frontUrl = bestUrl(s.front);
    const leaf = (side: 'l' | 'r') =>
      h('div', { class: `tn-leaf tn-leaf--${side}`, style: frontUrl ? `background-image:url("${frontUrl}")` : null });
    const doorway = h(
      'div',
      { class: 'tn-doorframe', 'aria-hidden': 'true' },
      h('div', { class: 'tn-doorway' }, h('div', { class: 'tn-opening' }), leaf('l'), leaf('r'), h('div', { class: 'tn-spill' })),
    );
    const v = playable(s.video);
    if (v) shout = fx.player(host, v, { id: 'turn:shout', kind: 'video', label: 'Hear them', variant: 'bleed' });
    el.append(
      h(
        'div',
        { class: 'stage' },
        h(
          'div',
          { class: 'tn-plates' },
          h(
            'div',
            { class: 'tn-plate tn-front' },
            picture(s.front, { alt: 'Ahead of you: the doors.', sizes: '100vw', cls: 'cover', plate: '' }),
            doorway,
          ),
          h(
            'div',
            { class: 'tn-plate tn-back' },
            picture(s.back, { alt: 'Behind you: your children in Lekki, walking.', sizes: '100vw', cls: 'cover', plate: '' }),
            host,
          ),
        ),
        h('div', { class: 'tn-dawn', 'aria-hidden': 'true' }),
        h('h2', { id: 'turn-h', class: 'sr-only' }, 'Look behind you'),
        h('div', { class: 'tn-cue' }, h('p', { class: 'tn-cue__listen caps' }, s.listen), h('p', { class: 'tn-cue__look display-l' }, s.look)),
        h('div', { class: 'tn-after' }, verse(s.verse, 'tn-verse'), h('p', { class: 'tn-walking display-m' }, s.walking)),
        h('div', { class: 'tn-anchor', 'data-line': 'turn:0' }),
      ),
    );
    return el;
  },

  mount({ story }, el) {
    const s = story.turn;
    const q = gsap.utils.selector(el);
    let turned = false;
    let tw: gsap.core.Tween | gsap.core.Timeline | null = null;

    // Hand the GL the plates once (front = the doors already open, so the pan starts where the
    // DOM leaves off). Also on enter / stage-ready, since deep links skip scene:near.
    let plated = false;
    const loadPlates = () => {
      if (plated || !fx.stage) return;
      const front = bestUrl(s.front);
      const back = bestUrl(s.back);
      if (!front || !back) return;
      plated = true;
      openDoorsPlate(front)
        .catch(() => front)
        .then((open) => fx.stage?.turnPlates({ front: open, walls: bestUrl(s.walls), back }))
        .catch(() => (plated = false));
    };
    bus.on('scene:near', ({ id }) => id === 'turn' && loadPlates());
    bus.on('scene:enter', ({ id }) => id === 'turn' && loadPlates());
    bus.on('mode', () => {
      const r = el.getBoundingClientRect();
      if (r.top < innerHeight * 2 && r.bottom > -innerHeight) loadPlates();
    });

    const crowd = crossing(0.04, () => fx.sfx('crowd'));

    const doTurn = (on: boolean) => {
      turned = on;
      tw?.kill();
      el.classList.toggle('is-turned', on);
      const useGL = !!fx.stage && fx.mode.tier > 0 && !reduced();
      if (useGL) {
        const o = { v: on ? 0 : 1 };
        tw = gsap.to(o, {
          v: on ? 1 : 0,
          duration: 1.6,
          ease: 'power3.inOut',
          onUpdate: () => {
            fx.stage?.turn(o.v);
            // swap the DOM plates while the canvas is opaque (mid-pan)
            const mid = o.v > 0.5;
            gsap.set(q('.tn-front'), { autoAlpha: mid ? 0 : 1 });
            gsap.set(q('.tn-back'), { autoAlpha: mid ? 1 : 0 });
          },
          onComplete: () => on && afterTurn(),
        });
      } else {
        tw = gsap
          .timeline({ onComplete: () => on && afterTurn() })
          .to(q('.tn-front'), { autoAlpha: on ? 0 : 1, xPercent: on ? -6 : 0, duration: 0.6, ease: 'power2.inOut' }, 0)
          .fromTo(q('.tn-back'), { xPercent: on ? 6 : 0 }, { autoAlpha: on ? 1 : 0, xPercent: on ? 0 : 6, duration: 0.6, ease: 'power2.inOut' }, 0);
      }
      gsap.to(q('.tn-dawn'), { autoAlpha: on ? 1 : 0, duration: 1.6, ease: 'power2.out' });
      gsap.to(q('.tn-cue'), { autoAlpha: on ? 0 : 1, duration: 0.4 });
      if (!on) shout?.pause();
    };
    const afterTurn = () => {
      fx.motif('b');
      if (shout && fx.sound && !fx.jumping && !fx.mode.autoplay) shout.play().catch(() => {});
    };

    gsap.set(q('.tn-back, .tn-dawn'), { autoAlpha: 0 });
    gsap.set(q('.tn-cue__listen, .tn-cue__look'), { autoAlpha: 0 });
    const text = gsap
      .timeline({ paused: true, defaults: { ease: 'none' } })
      .fromTo(q('.tn-cue__listen'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.04 }, 0.02)
      .fromTo(q('.tn-cue__look'), { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.06 }, 0.05)
      .fromTo(q('.tn-verse'), { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.08 }, 0.6)
      .fromTo(q('.tn-walking'), { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.08 }, 0.8)
      .to({}, { duration: 0.12 }, 0.88);

    // The doors part, p .12 → .25 (fully open before the turn commits at .30 / reverses at .25).
    const DOOR_A = 0.12, DOOR_B = 0.25;
    const doors = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
    if (reduced()) {
      doors.to(q('.tn-leaf'), { autoAlpha: 0, duration: 1 }, 0).to(q('.tn-spill'), { opacity: 1, duration: 1 }, 0);
    } else {
      doors
        .to(q('.tn-leaf--l'), { rotationY: -100, duration: 1, ease: 'power2.inOut' }, 0)
        .to(q('.tn-leaf--r'), { rotationY: 100, duration: 1, ease: 'power2.inOut' }, 0)
        .fromTo(q('.tn-leaf'), { filter: 'brightness(1)' }, { filter: 'brightness(0.45)', duration: 0.7, ease: 'power1.in' }, 0)
        .to(q('.tn-spill'), { opacity: 1, duration: 0.8, ease: 'power2.out' }, 0.15);
    }
    const creak = crossing(DOOR_A + 0.01, () => fx.sfx('door'));

    onProgress('turn', (p) => {
      doors.progress(Math.min(1, Math.max(0, (p - DOOR_A) / (DOOR_B - DOOR_A))));
      creak(p);
      if (!turned && p >= 0.3) doTurn(true);
      else if (turned && p < 0.25) doTurn(false);
      text.progress(turned ? p : Math.min(p, 0.3));
      crowd(p);
      fx.scene('turn', p);
    });
    bus.on('nav:jump', ({ to, phase }) => {
      if (phase === 'end' && to !== 'turn' && turned) {
        // landed elsewhere: settle without animation
        tw?.progress(1);
      }
    });
  },

  beats: () => [
    { scroll: 0.14, dur: 4 },
    { wait: 3 },
    { scroll: 0.32, dur: 4 },
    { wait: 2.4 },
    { play: () => shout, maxWait: 90 },
    { scroll: 0.7, dur: 4 },
    { wait: 1.5 },
    { scroll: 0.92, dur: 5 },
    { wait: 3 },
    { scroll: 1, dur: 2 },
  ],
};
