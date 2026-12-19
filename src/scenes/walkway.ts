/**
 * 2 — The Walkway.
 * Phone and tablet (stack): one sticky stage, one photo at a time. Each photo rises out of the
 * depth, holds lit in the middle while its caption shows, then grows toward you and leaves to its
 * own side. Behind it, tint layers follow the light clock (Night Ink, HOF Blue, dusk, Lamp Gold).
 * Spec: docs/10-teardown.md, Pick 2, "Our version spec: Walkway on phone". Opacity and transform only.
 * Desktop landscape: a CSS-3D one-point corridor of real <img>s on alternating walls; scroll dollies
 * the camera, the cursor turns the head. The two layouts have their own DOM; CSS shows one.
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { fx } from '../core/fx';
import { h, qsa, clamp } from '../core/dom';
import { picture, loop } from '../core/assets';
import { section, heading, light, onProgress, MQ, isCorridor, type SceneModule } from './kit';
import type { Station } from '../content/types';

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
          h('div', { class: 'wk-bg', 'aria-hidden': 'true', 'data-line-allow': '' }, loop(w.flowers[0], 'walkway', 'loop wk-flowers'), h('div', { class: 'wk-vanish', 'data-line': 'walkway:1' })),
          h('div', { class: 'wk-corridor' }, h('div', { class: 'wk-world' }, stations)),
          h('p', { class: 'wk-caption body-l', 'aria-hidden': 'true' }),
        ),
      ),
      deck(w.stations),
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

    /* Phone / tablet: the depth stage */
    mm.add({ stack: MQ.stack, rm: MQ.rm }, (c) => {
      const { stack, rm } = c.conditions as { stack: boolean; rm: boolean };
      if (!stack) return;
      el.classList.remove('is-corridor');
      return mountDeck(el, rm);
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

/* ───────── Phone / tablet: the depth stage ───────── */

/** Card shape (width / height): the crop every stage photo gets. */
const CARD = 4 / 5;
/** Where p starts and ends, relative to the first and last photo: a short rise in, a short rest out. */
const P_IN = -0.55, P_OUT = 0.25;
/** Tint layers on the light clock: pre-dawn ink, HOF Blue, dusk, Lamp Gold. */
const TINTS = 4;

/**
 * object-position that puts the focal point as near the card's middle as the photo allows.
 * (A raw focal as object-position only says how far to slide the crop, not where he lands.)
 */
function cropFor(pic: HTMLElement, focal?: [number, number]) {
  if (!focal) return;
  const [w, hgt] = (pic.style.aspectRatio || '').split('/').map((v) => parseFloat(v));
  const a = w && hgt ? w / hgt : CARD;
  const pos = (f: number, seen: number) => (seen >= 1 ? 0.5 : clamp((f - seen / 2) / (1 - seen)));
  const x = pos(focal[0], a > CARD ? CARD / a : 1);
  const y = pos(focal[1], a < CARD ? a / CARD : 1);
  pic.style.setProperty('--focal', `${(x * 100).toFixed(1)}% ${(y * 100).toFixed(1)}%`);
}

function deck(stations: Station[]) {
  const n = stations.length;
  const slides = stations.map((st, i) => {
    const pic = picture(st.slot, { alt: st.alt, sizes: '(min-width: 600px) 430px, 62vw', plate: '' });
    cropFor(pic, st.focal);
    return h(
      'div',
      // Earlier photos sit in front: they are the ones coming toward you.
      { class: 'wk-slide', 'data-i': i, 'data-side': i % 2 ? 'r' : 'l', 'data-status': st.status, style: `z-index:${n - i}` },
      h('figure', { class: 'wk-card', tabindex: '0', 'aria-describedby': `wk-w-${i}` }, h('div', { class: 'wk-card__frame' }, pic, h('div', { class: 'wk-card__scrim', 'aria-hidden': 'true' }))),
      h(
        'div',
        { class: 'wk-word', id: `wk-w-${i}` },
        st.label ? h('p', { class: 'wk-word__label' }, st.label) : null,
        h('p', { class: 'wk-word__line' }, st.caption),
      ),
    );
  });
  return h(
    'div',
    { class: 'wk-deck', style: `--n:${n}` },
    h(
      // The stage fills the screen while photos sweep across both sides, so the gold line fades
      // out over it (a full-width keep-out) and comes back after; nothing inside moves the lane.
      'div',
      { class: 'wk-deck__stage', 'data-line-avoid': '' },
      h('div', { class: 'wk-tint', 'aria-hidden': 'true', 'data-line-allow': '' }, ...Array.from({ length: TINTS }, (_, j) => h('div', { class: `wk-tint__l wk-tint__l--${j}` })), h('div', { class: 'wk-tint__floor' }), h('div', { class: 'wk-tint__grain' })),
      h('div', { class: 'wk-slides', 'data-line-allow': '' }, slides),
    ),
  );
}

function mountDeck(el: HTMLElement, rm: boolean) {
  const deckEl = el.querySelector<HTMLElement>('.wk-deck')!;
  const slides = qsa<HTMLElement>('.wk-slide', deckEl);
  const cards = slides.map((s) => s.querySelector<HTMLElement>('.wk-card')!);
  const frames = slides.map((s) => s.querySelector<HTMLElement>('.wk-card__frame')!);
  const scrims = slides.map((s) => s.querySelector<HTMLElement>('.wk-card__scrim')!);
  const words = slides.map((s) => s.querySelector<HTMLElement>('.wk-word')!);
  const tints = qsa<HTMLElement>('.wk-tint__l', deckEl);
  const n = slides.length;
  let litIdx = -1;

  const setLit = (i: number) => {
    if (i === litIdx) return;
    if (litIdx >= 0) cards[litIdx]?.removeAttribute('data-lit');
    litIdx = i;
    if (i < 0) return;
    light(cards[i]);
    fx.sfx('shimmer', { pan: (slides[i].dataset.side === 'r' ? 1 : -1) * 0.6 });
  };
  const onTap = (i: number) => () => light(cards[i]);
  const taps = cards.map((c, i) => {
    const f = onTap(i);
    c.addEventListener('click', f);
    return f;
  });

  // Reduced motion: a plain list of the same photos and captions, no 3D, no scrub.
  if (rm) {
    deckEl.classList.add('is-still');
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => e.isIntersecting && light(e.target)),
      { rootMargin: '-35% 0px -35% 0px' },
    );
    cards.forEach((c) => io.observe(c));
    return () => {
      io.disconnect();
      deckEl.classList.remove('is-still');
      cards.forEach((c, i) => c.removeEventListener('click', taps[i]));
    };
  }

  // Breath: the lit photo swells up to 2% with scroll speed and settles in 0.4 s.
  const breath = frames.map((f) => gsap.quickTo(f, 'scale', { duration: 0.4, ease: 'power3.out' }));
  const settle = gsap.delayedCall(0.15, () => breath.forEach((b) => b(1))).pause();

  const render = (p: number, v = 0) => {
    let lit = -1;
    for (let i = 0; i < n; i++) {
      const d = i - p;
      const side = slides[i].dataset.side === 'r' ? 1 : -1;
      let z: number, x = 0, ry = 0, o: number;
      if (d >= 0) {
        // Ahead: waits in the depth, rises toward the middle.
        z = -d * 520;
        o = clamp(1 - (d - 0.1) * 1.8);
      } else {
        // Passed: grows toward you and leaves to its side. The steep fade (3.2) keeps two faces
        // from ever showing at once.
        const k = -d;
        z = k * 700;
        x = side * k * 70;
        ry = side * k * 10;
        o = clamp(1 - (k - 0.1) * 3.2);
      }
      const on = o > 0.005;
      const card = cards[i];
      card.style.visibility = on ? 'visible' : 'hidden';
      if (on) {
        card.style.transform = `perspective(900px) translate3d(${x.toFixed(2)}vw,0,${z.toFixed(1)}px) rotateY(${ry.toFixed(2)}deg)`;
        card.style.opacity = o.toFixed(3);
      }
      // Lit: full colour through the 10% hold, the Night Ink scrim returns as it leaves the middle.
      const L = clamp(1 - (Math.abs(d) - 0.1) / 0.3);
      if (on) scrims[i].style.opacity = ((1 - L) * 0.45).toFixed(3);
      const w = clamp((L - 0.45) / 0.55);
      words[i].style.visibility = w > 0.005 ? 'visible' : 'hidden';
      words[i].style.opacity = w.toFixed(3);
      words[i].style.transform = `translate3d(0,${((1 - w) * 10).toFixed(1)}px,0)`;
      if (Math.abs(d) < 0.2) lit = i;
    }
    // The clock, sampled half a photo ahead so the light starts changing before the next one arrives.
    const c = clamp((p + 0.5) / Math.max(1, n - 1)) * (TINTS - 1);
    tints.forEach((t, j) => (t.style.opacity = clamp(1 - Math.abs(c - j)).toFixed(3)));
    setLit(lit);
    const near = Math.round(clamp(p, 0, n - 1));
    if (v) {
      breath[near]?.(1 + Math.min(1, Math.abs(v) / 2500) * 0.02);
      settle.restart(true);
    }
  };

  const span = n - 1 + P_OUT - P_IN;
  const st = ScrollTrigger.create({
    trigger: deckEl,
    start: 'top top',
    end: 'bottom bottom',
    onUpdate: (s) => render(P_IN + s.progress * span, s.getVelocity()),
    onRefresh: (s) => render(P_IN + s.progress * span),
  });
  render(P_IN + st.progress * span);

  return () => {
    st.kill();
    settle.kill();
    gsap.killTweensOf(frames);
    setLit(-1);
    cards.forEach((c, i) => {
      c.removeEventListener('click', taps[i]);
      c.style.cssText = '';
    });
    [...scrims, ...words, ...frames, ...tints].forEach((e) => (e.style.cssText = ''));
  };
}
