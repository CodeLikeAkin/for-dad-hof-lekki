/**
 * 10 — The Turn. "DAD, look behind you." E2's GL whip-pan does the 180° turn between
 * two plates; the DOM holds the front plate before and the flat shout-out after.
 * Tier 0 / reduced motion: a crossfade with a 6% slide. Commits at p .30, reverses below .25.
 */
import { gsap } from 'gsap';
import { fx } from '../core/fx';
import { bus } from '../core/bus';
import { h } from '../core/dom';
import { playable, picture, entry } from '../core/assets';
import type { PlayerHandle } from '../core/contracts';
import { section, verse, onProgress, crossing, reduced, type SceneModule } from './kit';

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
    const v = playable(s.video);
    if (v) shout = fx.player(host, v, { id: 'turn:shout', kind: 'video', label: 'Hear them', variant: 'bleed' });
    el.append(
      h(
        'div',
        { class: 'stage' },
        h(
          'div',
          { class: 'tn-plates' },
          h('div', { class: 'tn-plate tn-front' }, picture(s.front, { alt: 'Ahead of you: the doors.', sizes: '100vw', cls: 'cover', plate: '' })),
          h(
            'div',
            { class: 'tn-plate tn-back' },
            picture(s.back, { alt: 'Behind you: your children in Lekki, walking.', sizes: '100vw', cls: 'cover', plate: '' }),
            host,
          ),
        ),
        h('div', { class: 'tn-dawn', 'aria-hidden': 'true' }),
        h('h2', { id: 'turn-h', class: 'sr-only' }, 'Look behind you'),
        h('p', { class: 'tn-listen caps' }, s.listen),
        h('p', { class: 'tn-look display-l' }, s.look),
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

    bus.on('scene:near', ({ id }) => {
      if (id !== 'turn' || !fx.stage) return;
      const front = bestUrl(s.front);
      const back = bestUrl(s.back);
      if (front && back) fx.stage.turnPlates({ front, walls: bestUrl(s.walls), back }).catch(() => {});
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
      gsap.to(q('.tn-look, .tn-listen'), { autoAlpha: on ? 0 : 1, duration: 0.4 });
      if (!on) shout?.pause();
    };
    const afterTurn = () => {
      fx.motif('b');
      if (shout && fx.sound && !fx.jumping && !fx.mode.autoplay) shout.play().catch(() => {});
    };

    gsap.set(q('.tn-back, .tn-dawn'), { autoAlpha: 0 });
    gsap.set(q('.tn-listen, .tn-look'), { autoAlpha: 0 });
    const text = gsap
      .timeline({ paused: true, defaults: { ease: 'none' } })
      .fromTo(q('.tn-listen'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.05 }, 0.02)
      .fromTo(q('.tn-look'), { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.08 }, 0.12)
      .fromTo(q('.tn-verse'), { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.08 }, 0.6)
      .fromTo(q('.tn-walking'), { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.08 }, 0.8)
      .to({}, { duration: 0.12 }, 0.88);

    onProgress('turn', (p) => {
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
    { scroll: 0.32, dur: 2.5 },
    { wait: 2.4 },
    { play: () => shout, maxWait: 90 },
    { scroll: 0.7, dur: 4 },
    { wait: 1.5 },
    { scroll: 0.92, dur: 5 },
    { wait: 3 },
    { scroll: 1, dur: 2 },
  ],
};
