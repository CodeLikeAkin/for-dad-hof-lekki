/** 12 — Heritage. The flame opens into the logo's circle, rising as the sun; the gold line rewrites "Heritage"; LEKKI settles beneath. */
import { gsap } from 'gsap';
import { fx } from '../core/fx';
import { bus } from '../core/bus';
import { h } from '../core/dom';
import { picture, loop } from '../core/assets';
import { logoSVG } from '../content/logo';
import { reduced, section, onProgress, crossing, MQ, type SceneModule } from './kit';

export const heritage: SceneModule = {
  id: 'heritage',
  title: 'Heritage',
  layout: 'sticky',
  available: () => true,

  build({ story }) {
    const s = story.heritage;
    const wrap = h('div', { class: 'heritage-wrap' });
    const el = section('heritage', 'Heritage', 'sticky', [1.5, 1.5]);
    const logo = logoSVG({ label: 'Heritage of Faith, Lekki' });
    logo.classList.add('he-logo');
    logo.dataset.goldline = 'rewrite';
    el.append(
      h(
        'div',
        { class: 'stage' },
        h('div', { class: 'bg' }, loop(s.sunrise, 'heritage', 'loop he-sun'), h('div', { class: 'he-shade' })),
        h('div', { class: 'he-logo-wrap', 'data-line': 'heritage:0' }, logo),
        h('div', { class: 'he-copy' }, h('h2', { id: 'heritage-h', class: 'he-line display-xl' }, s.line), h('p', { class: 'he-from display-s' }, s.from)),
        h(
          'figure',
          { class: 'he-mum' },
          h('div', { class: 'he-mum__pic' }, picture(s.mum.slot, { alt: `DAD and MUM, ${s.mum.name}.`, sizes: '(min-width: 1024px) 18vw, 40vw' })),
          h('figcaption', null, h('p', { class: 'display-s' }, s.mum.line), h('p', { class: 'caps-s' }, s.mum.name)),
        ),
      ),
    );
    const credits = h(
      'footer',
      { class: 'he-credits wrap', 'aria-labelledby': 'credits-h' },
      h('h2', { id: 'credits-h', class: 'eyebrow' }, 'With love from'),
      h(
        'dl',
        { class: 'credits' },
        s.credits.flatMap((c) => [h('dt', { class: 'caps' }, c.role), h('dd', { class: 'body-l' }, c.names.join(' · '))]),
      ),
      h(
        'div',
        { class: 'he-actions' },
        h('a', { class: 'btn btn--primary', href: '#archive', 'data-action': 'archive' }, 'See everything'),
        h('button', { type: 'button', class: 'btn btn--ghost', 'data-action': 'again' }, 'Walk again'),
      ),
      h('p', { class: 'caps-s he-fine' }, 'Heritage of Faith · Lekki'),
    );
    wrap.append(el, credits);
    return wrap;
  },

  mount({ mm }, wrap) {
    const el = wrap.querySelector<HTMLElement>('#heritage')!;
    const q = gsap.utils.selector(el);
    const resolve = crossing(0.45, () => fx.motif('resolve'));

    bus.on('scene:enter', ({ id }) => {
      if (id !== 'heritage') return;
      // E2: the GL flame opens into a ring fitted to the whole logo <svg> and is gone 2.2s later;
      // our DOM ring fades in over 1.85-2.2s so the hand-off is seamless. Tier 0 keeps the scrub.
      const svg = el.querySelector<SVGSVGElement>('.he-logo');
      if (fx.stage && svg) {
        fx.stage.flame(1, { ring: svg.getBoundingClientRect() });
        const ringG = svg.querySelector('[data-part="ring"]');
        if (ringG && !reduced()) gsap.fromTo(ringG, { opacity: 0 }, { opacity: 1, duration: 0.35, delay: 1.85, overwrite: true });
      }
    });

    mm.add({ motion: MQ.motion, rm: MQ.rm }, (c) => {
      const { rm } = c.conditions as { rm: boolean };
      const tl = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
      const strokeIn = (sel: string, at: number, dur: number) =>
        tl
          .fromTo(q(`${sel} path`), { strokeDashoffset: 1, fillOpacity: 0 }, { strokeDashoffset: 0, duration: dur, stagger: dur / 12 }, at)
          .to(q(`${sel} path`), { fillOpacity: 1, duration: dur * 0.6 }, at + dur * 0.7);
      if (rm) {
        tl.from(q('.he-logo'), { autoAlpha: 0, duration: 0.2 }, 0).from(q('.he-copy, .he-mum'), { autoAlpha: 0, duration: 0.15, stagger: 0.15 }, 0.35);
      } else {
        tl.from(q('.he-logo-wrap'), { scale: 0.9, yPercent: 12, duration: 0.5 }, 0);
        strokeIn('[data-part="ring"]', 0, 0.16);
        strokeIn('[data-part="script"]', 0.06, 0.3);
        strokeIn('[data-part="offaith"]', 0.34, 0.1);
        strokeIn('[data-part="lekki"]', 0.42, 0.1);
        tl.from(q('.he-line'), { autoAlpha: 0, y: 30, duration: 0.1 }, 0.52)
          .from(q('.he-from'), { autoAlpha: 0, y: 20, duration: 0.1 }, 0.6)
          .from(q('.he-mum'), { autoAlpha: 0, y: 24, duration: 0.12 }, 0.75)
          .to({}, { duration: 0.1 }, 0.9);
      }
      const off = onProgress('heritage', (p) => {
        tl.progress(p);
        fx.goldline?.rewrite(Math.min(1, p / 0.5));
        resolve(p);
        fx.scene('heritage', p);
      });
      return () => {
        off();
        tl.kill();
      };
    });
  },

  beats: () => [{ scroll: 0.5, dur: 7 }, { wait: 3 }, { scroll: 1, dur: 5 }, { wait: 4 }, { el: '.he-credits', dur: 6 }, { wait: 6 }],
};
