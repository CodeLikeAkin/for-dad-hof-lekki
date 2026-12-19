/**
 * 10 — The Turn. "DAD, look behind you." The shared door set (doors.ts) stands in front of you:
 * a crack of light, the leaves swing toward you, you walk into the light (p .06 → .29, ending in
 * a Dawn veil), then E2's GL whip-pan commits the 180° turn into the members (p .30, reverses
 * below .25). The pan starts from the same veil (veilPlate), so the hand-over has no seam.
 * Tier 0: the same doors, then a crossfade with a 6% slide. Reduced motion: the leaves fade and
 * the light is simply on.
 */
import { gsap } from 'gsap';
import { fx } from '../core/fx';
import { bus } from '../core/bus';
import { h } from '../core/dom';
import { playable, picture, entry } from '../core/assets';
import type { PlayerHandle } from '../core/contracts';
import { section, verse, onProgress, crossing, reduced, type SceneModule } from './kit';
import { createDoors, veilPlate, type Doors } from './doors';
import '../gl/doors.css';

/** The doors' span of the scene: closed at DOOR_A, through the doorway at DOOR_B. */
const DOOR_A = 0.06, DOOR_B = 0.29;
const sm = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
let doors: Doors | null = null;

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
    doors = createDoors({ end: 'veil' });
    const v = playable(s.video);
    if (v) shout = fx.player(host, v, { id: 'turn:shout', kind: 'video', label: 'Hear them', variant: 'bleed' });
    el.append(
      h(
        'div',
        { class: 'stage' },
        h(
          'div',
          { class: 'tn-plates' },
          h('div', { class: 'tn-plate tn-front', role: 'img', 'aria-label': 'Ahead of you: the doors.' }, doors.el),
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
      const back = bestUrl(s.back);
      const front = veilPlate();
      if (!front || !back) return;
      plated = true;
      Promise.resolve(fx.stage.turnPlates({ front, walls: bestUrl(s.walls), back })).catch(() => (plated = false));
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

    // The doors: one number from the scene's progress. The cue steps back as you walk in.
    const toD = (p: number) => Math.min(1, Math.max(0, (p - DOOR_A) / (DOOR_B - DOOR_A)));
    if (import.meta.env.DEV) ((window as unknown as { __doorsQA?: Record<string, (d: number) => number> }).__doorsQA ??= {}).turn = (d) => DOOR_A + d * (DOOR_B - DOOR_A);
    const cue = q('.tn-cue');
    const creak = crossing(DOOR_A + 0.005, () => fx.sfx('door'));
    doors?.set(0);

    onProgress('turn', (p) => {
      const d = toD(p);
      doors?.set(d);
      creak(p);
      if (!turned && p >= 0.3) doTurn(true);
      else if (turned && p < 0.25) doTurn(false);
      gsap.set(cue, { autoAlpha: turned ? 0 : 1 - sm(0.5, 0.75, d) });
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
