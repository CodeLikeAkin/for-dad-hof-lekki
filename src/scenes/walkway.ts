/**
 * 2 — The Walkway. Phone: a depth stack (each photo grows toward you on a sticky
 * wrapper, lights at centre, exits to its side). Desktop: a CSS-3D one-point corridor
 * of real <img>s on alternating walls; scroll dollies the camera, the cursor turns the head.
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { fx } from '../core/fx';
import { h, qsa, clamp } from '../core/dom';
import { picture, loop } from '../core/assets';
import { section, heading, light, onProgress, MQ, isCorridor, type SceneModule } from './kit';

const D = 720; // corridor spacing (px of depth between stations)

export const walkway: SceneModule = {
  id: 'walkway',
  title: 'The walkway',
  layout: 'flow',
  available: (s) => s.walkway.stations.length > 0,

  build({ story }) {
    const w = story.walkway;
    const el = section('walkway', w.title, 'flow');
    const stations = w.stations.map((st, i) =>
      h(
        'div',
        { class: 'wk-station', 'data-i': i, 'data-side': i % 2 ? 'r' : 'l', 'data-status': st.status },
        h(
          'figure',
          { class: 'wk-fig', tabindex: '0' },
          h('div', { class: 'wk-frame' }, picture(st.slot, { alt: st.alt, sizes: '(min-width: 1024px) 34vw, 86vw', plate: '', focal: st.focal })),
          h('figcaption', { class: 'wk-cap body-l' }, st.caption),
        ),
      ),
    );
    el.style.setProperty('--n', String(stations.length));
    el.append(
      h(
        'header',
        { class: 'wk-intro wrap' },
        heading('walkway', w.title),
        h('p', { class: 'display-s wk-lead', 'data-line': 'walkway:0' }, w.lead),
      ),
      h(
        'div',
        { class: 'wk-walk' },
        h(
          'div',
          { class: 'wk-stage' },
          h('div', { class: 'wk-bg', 'aria-hidden': 'true' }, loop(w.flowers[0], 'walkway', 'loop wk-flowers'), h('div', { class: 'wk-vanish', 'data-line': 'walkway:1' })),
          h('div', { class: 'wk-corridor' }, h('div', { class: 'wk-world' }, stations)),
          h('p', { class: 'wk-caption body-l', 'aria-hidden': 'true' }),
        ),
      ),
    );
    return el;
  },

  mount({ mm }, el) {
    const stations = qsa<HTMLElement>('.wk-station', el);
    const figs = stations.map((s) => s.querySelector<HTMLElement>('.wk-fig')!);
    const capPanel = el.querySelector<HTMLElement>('.wk-caption')!;
    const walk = el.querySelector<HTMLElement>('.wk-walk')!;
    const world = el.querySelector<HTMLElement>('.wk-world')!;
    let litIdx = -1;

    const setLit = (i: number) => {
      if (i === litIdx) return;
      if (litIdx >= 0) figs[litIdx]?.removeAttribute('data-lit');
      litIdx = i;
      if (i < 0) return;
      light(figs[i]);
      const side = stations[i].dataset.side === 'r' ? 1 : -1;
      fx.sfx('shimmer', { pan: side * 0.6 });
      const cap = figs[i].querySelector('figcaption')?.textContent ?? '';
      capPanel.textContent = cap;
      capPanel.dataset.side = stations[i].dataset.side;
      gsap.fromTo(capPanel, { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.6, ease: 'power2.out', overwrite: true });
    };

    figs.forEach((f, i) => {
      const act = () => {
        light(f);
        if (!isCorridor()) return;
        setLit(i);
      };
      f.addEventListener('click', act);
      f.addEventListener('keydown', (e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), act()));
    });

    const off = onProgress('walkway', (p) => fx.scene('walkway', p));

    /* Phone / portrait: depth stack on sticky wrappers */
    mm.add({ stack: MQ.stack, rm: MQ.rm }, (c) => {
      const { stack, rm } = c.conditions as { stack: boolean; rm: boolean };
      if (!stack) return;
      el.classList.remove('is-corridor');
      const sts = stations.map((st, i) => {
        const fig = figs[i];
        const side = st.dataset.side === 'r' ? 1 : -1;
        const tl = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
        if (rm) tl.fromTo(fig, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.2 }, 0.15).to(fig, { autoAlpha: 0, duration: 0.15 }, 0.85);
        else
          tl.fromTo(fig, { scale: 0.42, autoAlpha: 0, yPercent: 6 }, { scale: 1, autoAlpha: 1, yPercent: 0, duration: 0.38, ease: 'power1.out' }, 0)
            .to(fig, { xPercent: side * 70, autoAlpha: 0, rotate: side * 3, duration: 0.25, ease: 'power1.in' }, 0.75);
        return ScrollTrigger.create({
          trigger: st,
          start: 'top bottom',
          end: 'bottom top',
          onUpdate: (s) => {
            tl.progress(s.progress);
            const on = s.progress > 0.36 && s.progress < 0.78;
            if (on && litIdx !== i) {
              litIdx = i;
              light(fig);
              fx.sfx('shimmer', { pan: side * 0.6 });
            } else if (!on && litIdx === i) {
              fig.removeAttribute('data-lit');
              litIdx = -1;
            }
          },
        });
      });
      return () => {
        sts.forEach((s) => s.kill());
        gsap.set(figs, { clearProps: 'all' });
      };
    });

    /* Desktop landscape: CSS-3D corridor, pinned by sticky */
    mm.add({ corridor: MQ.corridor, rm: MQ.rm, fine: MQ.fine }, (c) => {
      const { corridor, rm, fine } = c.conditions as { corridor: boolean; rm: boolean; fine: boolean };
      if (!corridor) return;
      el.classList.add('is-corridor');
      const n = stations.length;
      const X = () => Math.min(window.innerWidth * 0.29, 520);
      const place = () =>
        stations.forEach((st, i) => {
          const side = st.dataset.side === 'r' ? 1 : -1;
          gsap.set(st, { x: side * X(), z: -(i + 1) * D, rotationY: -side * 26, xPercent: -50, yPercent: -50 });
        });
      place();
      let camZ = 0;
      const total = (n + 0.6) * D;
      const render = () => {
        gsap.set(world, { z: camZ });
        let best = -1;
        stations.forEach((st, i) => {
          const rel = -(i + 1) * D + camZ;
          const fadeIn = clamp((rel + 4600) / 1400);
          const fadeOut = 1 - clamp((rel - 120) / 260);
          const o = fadeIn * fadeOut;
          st.style.opacity = String(o);
          st.style.visibility = rel > 400 || o < 0.01 ? 'hidden' : 'visible';
          if (rel > -1000 && rel < 60) best = i;
        });
        setLit(best);
      };
      const st = ScrollTrigger.create({
        trigger: walk,
        start: 'top top',
        end: 'bottom bottom',
        onUpdate: (s) => {
          camZ = s.progress * total;
          if (rm) {
            // no dolly in reduced motion: step through stations with crossfades
            const i = Math.min(n - 1, Math.floor(s.progress * n));
            stations.forEach((x, k) => {
              x.style.opacity = k === i ? '1' : '0';
              x.style.visibility = k === i ? 'visible' : 'hidden';
            });
            gsap.set(stations[i], { x: 0, z: -600, rotationY: 0 });
            setLit(i);
            return;
          }
          render();
        },
        onRefresh: () => (rm ? null : (place(), render())),
      });
      render();

      // cursor turns the head slightly
      let raf = 0;
      const head = { x: 0, y: 0 };
      const target = { x: 0, y: 0 };
      const corridorEl = el.querySelector<HTMLElement>('.wk-corridor')!;
      const onMove = (e: PointerEvent) => {
        target.x = (e.clientX / innerWidth - 0.5) * 2;
        target.y = (e.clientY / innerHeight - 0.5) * 2;
      };
      const tick = () => {
        head.x += (target.x - head.x) * 0.08;
        head.y += (target.y - head.y) * 0.08;
        corridorEl.style.perspectiveOrigin = `${50 + head.x * 6}% ${46 + head.y * 4}%`;
        world.style.rotate = `y ${-head.x * 3}deg`;
        raf = requestAnimationFrame(tick);
      };
      if (fine && !rm) {
        addEventListener('pointermove', onMove, { passive: true });
        raf = requestAnimationFrame(tick);
      }
      return () => {
        st.kill();
        cancelAnimationFrame(raf);
        removeEventListener('pointermove', onMove);
        el.classList.remove('is-corridor');
        gsap.set([...stations, world], { clearProps: 'all' });
        stations.forEach((s) => ((s.style.opacity = ''), (s.style.visibility = '')));
        setLit(-1);
      };
    });

    void off;
  },

  beats: ({ story }) => [{ scroll: 1, dur: Math.max(16, story.walkway.stations.length * 4.2) }],
};
