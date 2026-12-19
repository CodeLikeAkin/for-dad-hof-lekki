/** 1 — This Way. The "Heritage" script lifts off into the gold floor line; "DAD" rises; "This way." */
import { gsap } from 'gsap';
import { fx } from '../core/fx';
import { bus } from '../core/bus';
import { sceneP } from '../core/scroll';
import { h, words } from '../core/dom';
import { loop } from '../core/assets';
import { logoSVG } from '../content/logo';
import { section, heading, verse, onProgress, crossing, MQ, type SceneModule } from './kit';

/** Scene progress over which the logo unspools into the gold line (the logo stays put). */
const UNSPOOL = 0.32;

export const thisway: SceneModule = {
  id: 'thisway',
  title: 'This way',
  layout: 'sticky',
  available: () => true,

  build({ story }) {
    const s = story.thisway;
    const el = section('thisway', 'This way', 'sticky', [2, 2]);
    const logo = logoSVG({ ids: true, preferReveal: true });
    logo.classList.add('tw-logo');
    const lead = h('p', { class: 'tw-lead body-l' });
    words(lead, s.lead);
    el.append(
      h(
        'div',
        { class: 'stage' },
        h('div', { class: 'bg' }, loop(s.sky, 'thisway', 'loop tw-sky'), h('div', { class: 'tw-sky-shade' })),
        h('div', { class: 'tw-logo-wrap' }, logo),
        h('div', { class: 'tw-dad' }, heading('thisway', 'DAD', 'tw-dad__word display-xxl')),
        h('div', { class: 'tw-copy' }, lead, h('p', { class: 'tw-solstice display-s' }, s.solstice), verse(s.verse, 'tw-verse')),
        h('p', { class: 'tw-thisway display-m', 'data-line': 'thisway:0' }, 'This way.'),
        h('div', { class: 'tw-floor', 'aria-hidden': 'true' }),
        h('p', { class: 'tw-cue caps-s', 'aria-hidden': 'true' }, matchMedia('(pointer: coarse)').matches ? 'Swipe up to walk' : 'Scroll to walk'),
      ),
    );
    return el;
  },

  mount({ mm }, el) {
    const q = gsap.utils.selector(el);
    const logoParts = Array.from(el.querySelectorAll<SVGElement>('.tw-logo [data-part]'));
    const step = crossing(0.84, () => {
      fx.sfx('step');
      fx.motif('a');
    });

    mm.add({ motion: MQ.motion, rm: MQ.rm }, (c) => {
      const { rm } = c.conditions as { rm: boolean };
      const tl = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
      if (rm) {
        tl.to(q('.tw-logo-wrap'), { autoAlpha: 0.25, duration: 0.3 }, 0.1)
          .from(q('.tw-dad'), { autoAlpha: 0, duration: 0.15 }, 0.35)
          .from(q('.tw-copy > *'), { autoAlpha: 0, duration: 0.1, stagger: 0.08 }, 0.5)
          .from(q('.tw-thisway'), { autoAlpha: 0, duration: 0.08 }, 0.84);
      } else {
        // 0–UNSPOOL: the logo stays pinned while E2's gold line unspools the script out of it
        // (driven from onProgress below). Then what is left of the logo dims away and DAD rises.
        tl.to(q('.tw-logo-wrap'), { autoAlpha: 0, duration: 0.06 }, UNSPOOL)
          .from(q('.tw-dad__word'), { yPercent: 40, autoAlpha: 0, scale: 0.92, duration: 0.14, ease: 'power2.out' }, UNSPOOL)
          .from(q('.tw-lead .w'), { autoAlpha: 0, duration: 0.02, stagger: 0.008 }, 0.48)
          .from(q('.tw-solstice'), { autoAlpha: 0, y: 24, duration: 0.08 }, 0.62)
          .from(q('.tw-verse'), { autoAlpha: 0, y: 24, duration: 0.08 }, 0.7)
          .to(q('.tw-dad'), { yPercent: -30, autoAlpha: 0.42, duration: 0.12, ease: 'power2.inOut' }, 0.44)
          .from(q('.tw-thisway'), { autoAlpha: 0, y: 30, duration: 0.08, ease: 'power2.out' }, 0.84)
          .fromTo(q('.tw-floor'), { scaleY: 0 }, { scaleY: 1, duration: 0.1 }, 0.88)
          .to(q('.tw-copy'), { autoAlpha: 0.35, duration: 0.1 }, 0.86);
      }
      tl.to(q('.tw-cue'), { autoAlpha: 0, duration: 0.04 }, 0.01);
      tl.progress(0);
      // Returning to This Way: restore the logo/thread state for the current position.
      const unspool = (p: number) => {
        const u = Math.min(1, p / UNSPOOL);
        if (fx.goldline) fx.goldline.unspool(u);
        // No gold line (it failed to load): the logo simply feathers out in place.
        else logoParts.forEach((n) => (n.style.opacity = String(1 - u * 0.88)));
      };
      const offEnter = bus.on('scene:enter', ({ id }) => id === 'thisway' && unspool(sceneP('thisway')));
      const off = onProgress('thisway', (p) => {
        tl.progress(p);
        unspool(p);
        fx.scene('thisway', p);
        step(p);
      });
      return () => {
        off();
        offEnter();
        tl.kill();
      };
    });
  },

  beats: () => [{ wait: 1.2 }, { scroll: 0.4, dur: 6 }, { scroll: 0.8, dur: 6 }, { wait: 1.5 }, { scroll: 1, dur: 3 }],
};
