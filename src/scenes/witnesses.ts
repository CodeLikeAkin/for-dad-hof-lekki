/**
 * 5 — The Witnesses. An honour guard of the people he shaped; Heritage Kids last, the pure note.
 * Spec: docs/10-teardown.md, Pick 1 ("Our version spec: Witnesses").
 *
 *  - One constant background for the whole scene (the backplate loop), with one dark shade
 *    above it. Cards have NO background of their own, so there is never a card edge or seam.
 *  - Each witness gets one screen: a sticky card inside a tall step. It fades in through the
 *    shade and out through it again, scrubbed by the scroll. Steps overlap by one screen, so the
 *    next card is already under the shade as this one leaves (dark, never empty for long).
 *  - Card: a landscape screen (16:9, gold rule round it) holding their video in the site's shared
 *    player, and the words (role, big name, one quiet line). Until the video arrives the screen
 *    shows their photo or a dark lit field, the play disc dimmed and "Video coming soon".
 *    Sides alternate on desktop; on phone and tablet the screen sits on top, words below.
 *  - Motion: opacity and transform only, except a soft blur on the name for desktop mice.
 *    Reduced motion: plain 0.4 s cross-fades, nothing slides.
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { fx } from '../core/fx';
import { h, qsa, words } from '../core/dom';
import { playable, picture, loop, firstImage } from '../core/assets';
import type { PlayerHandle } from '../core/contracts';
import { section, heading, verse, light, onProgress, MQ, type SceneModule } from './kit';

let kidsPlayer: PlayerHandle | null = null;

/** The site player's play disc, drawn dimmed on a screen whose video has not arrived yet. */
const DISC = '<svg class="wt-disc__ring" viewBox="0 0 70 70"><circle cx="35" cy="35" r="34"/></svg><svg class="wt-disc__icon" viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>';
const SOON = 'Video coming soon';
/** Faceless plates for the kids block until their film arrives. */
const FALLBACK_PLATES = ['witnesses.backplate', 'lamps.candle', 'table.candles', 'prayer.flame'];
/** Darkest the shade gets while the cards are up (Night Ink over the backplate). */
const SHADE = 0.72;

export const witnesses: SceneModule = {
  id: 'witnesses',
  title: 'The witnesses',
  layout: 'flow',
  available: (s) => s.witnesses.items.length > 0,

  build({ story }) {
    const s = story.witnesses;
    const el = section('witnesses', s.title, 'flow');

    const steps = s.items.map((w, i) => {
      const names = w.people.map((p) => p.name).join(', ');
      // Dev only: ?wtdemo gives the first witness a stand-in clip, to check the player before theirs arrives.
      const demo = import.meta.env.DEV && i === 0 && new URLSearchParams(location.search).has('wtdemo');
      const e = playable(demo ? s.backplate : w.slot);
      // Their own still (photo, or the poster of their clip) shows on the screen until they press play.
      const own = firstImage(w.slot);
      const card = h(
        'div',
        { class: 'wt-card', 'data-side': i % 2 ? 'r' : 'l', 'data-status': e?.status ?? 'placeholder', 'data-own': own ? '' : null, 'data-live': e ? '' : null },
        h(
          'figure',
          { class: 'wt-frame' },
          // Waiting for their video: their photo (or a dark, softly lit screen) with the play disc
          // dimmed and "Video coming soon". The real player takes the whole screen once it arrives.
          e
            ? null
            : h(
                'div',
                { class: 'wt-photo' },
                own ? picture(own, { alt: names, sizes: '(min-width: 1024px) 46vw, 92vw', cls: 'cover' }) : h('div', { class: 'wt-blank', 'aria-hidden': 'true' }),
              ),
          e ? null : h('figcaption', { class: 'wt-soon' }, h('span', { class: 'wt-disc', 'aria-hidden': 'true', html: DISC }), h('span', { class: 'wt-soon__t' }, SOON)),
        ),
        h(
          'div',
          { class: 'wt-text' },
          h('p', { class: 'wt-role' }, w.note ?? s.role),
          (() => { const n = h('h3', { class: 'wt-name' }); words(n, names); return n; })(),
          w.quote ? h('blockquote', { class: 'wt-quote' }, h('p', null, `“${w.quote}”`)) : null,
        ),
      );
      if (e) fx.player(card.querySelector<HTMLElement>('.wt-frame')!, e, { id: `witness:${i}`, kind: 'video', label: `Play ${names}`, variant: 'inline' });
      return h('li', { class: 'wt-step' }, card);
    });

    const k = s.kids;
    const ke = playable(k.slot);
    const kidsHost = h('div', { class: 'wt-media wt-media--kids' });
    const kidsPlate = ke ? undefined : firstImage(s.plates[0], ...FALLBACK_PLATES);
    const kids = h(
      'div',
      { class: 'wt-kids', 'data-status': ke?.status ?? 'placeholder', 'data-line': 'witnesses:kids' },
      kidsPlate ? h('div', { class: 'wt-plate', 'aria-hidden': 'true' }, picture(kidsPlate, { alt: '', sizes: '100vw', cls: 'cover' })) : null,
      h('h3', { class: 'display-l' }, k.title),
      h('p', { class: 'body-l' }, k.note),
      kidsHost,
    );
    if (ke) kidsPlayer = fx.player(kidsHost, ke, { id: 'witness:kids', kind: 'video', label: `Play: ${k.title}`, variant: 'bleed' });

    el.append(
      // The one constant background: never changes between cards. The line may cross it.
      h(
        'div',
        { class: 'wt-bgwrap', 'aria-hidden': 'true', 'data-line-allow': '' },
        loop(s.backplate, 'witnesses', 'loop wt-loop'),
        h('div', { class: 'wt-rim' }),
        h('div', { class: 'wt-shade' }),
      ),
      h('header', { class: 'wrap wt-intro' }, heading('witnesses', s.title), h('p', { class: 'display-s' }, s.lead), verse(s.verse, 'wt-verse')),
      h('ol', { class: 'wt-guard', role: 'list', 'data-line': 'witnesses:0' }, steps),
      kids,
    );
    return el;
  },

  mount({ mm }, el) {
    const guard = el.querySelector<HTMLElement>('.wt-guard')!;
    const shade = el.querySelector<HTMLElement>('.wt-shade')!;
    const stepEls = qsa<HTMLElement>('.wt-step', el);

    // The shade rises as the guard arrives and falls before Heritage Kids (who get no shade).
    gsap.fromTo(shade, { opacity: 0 }, { opacity: SHADE, ease: 'none', scrollTrigger: { trigger: guard, start: 'top 85%', end: 'top top', scrub: true } });
    gsap.fromTo(
      shade,
      { opacity: SHADE },
      { opacity: 0, ease: 'none', immediateRender: false, scrollTrigger: { trigger: guard, start: 'bottom bottom', end: 'bottom 30%', scrub: true } },
    );

    mm.add({ motion: MQ.motion, rm: MQ.rm, wide: MQ.corridor, fine: MQ.fine }, (c) => {
      const { rm, wide, fine } = c.conditions as { rm: boolean; wide: boolean; fine: boolean };
      stepEls.forEach((step) => {
        const card = step.querySelector<HTMLElement>('.wt-card')!;
        const frame = card.querySelector<HTMLElement>('.wt-frame')!;
        // Counter-moves inside the screen while it waits; a live player's stage stays put.
        const photo = card.querySelector<HTMLElement>('.wt-photo');
        const role = card.querySelector<HTMLElement>('.wt-role')!;
        const ws = qsa<HTMLElement>('.wt-name .w', card);
        const after = qsa<HTMLElement>('.wt-quote, .wt-soon', card);
        // Pinned window: from the step's top reaching the screen top until its bottom does.
        const win = { trigger: step, start: 'top top', end: 'bottom bottom' };
        gsap.set(card, { autoAlpha: 0 });

        if (rm) {
          ScrollTrigger.create({
            ...win,
            onToggle: (st) => {
              gsap.to(card, { autoAlpha: st.isActive ? 1 : 0, duration: 0.4, ease: 'none', overwrite: true });
              light(card, st.isActive);
            },
          });
          return;
        }

        // In through the shade over the first fifth of the hold, out over the last fifth.
        gsap
          .timeline({ defaults: { ease: 'none' }, scrollTrigger: { ...win, scrub: true } })
          .to(card, { autoAlpha: 1, duration: 0.2 })
          .to(card, { autoAlpha: 1, duration: 0.6 })
          .to(card, { autoAlpha: 0, duration: 0.2 });

        // The reveal plays once on arrival and reverses on leaving (time-based, not scrubbed).
        // Desktop: the photo glides out from the middle of the screen to its own half, never in
        // from the screen edge (the left edge is the gold line's lane). The picture inside
        // counter-moves, so its edge reads as a mask opening, not a box sliding.
        const dir = card.dataset.side === 'r' ? -1 : 1;
        const from = wide ? { xPercent: 16 * dir } : { yPercent: 10 };
        const inner = wide ? { xPercent: -5 * dir } : { yPercent: -4 };
        const blur = wide && fine;
        // Built on first arrival, never at start-up: the story is still hidden then, and measuring
        // hidden words makes GSAP lift them out and put them back with the spaces shuffled.
        // c.add keeps it inside this matchMedia context so a breakpoint change reverts it.
        let rv: gsap.core.Timeline | null = null;
        const reveal = () => {
          if (!rv)
            c.add(() => {
              rv = gsap
                .timeline({ paused: true, defaults: { ease: 'power3.out' } })
                .from(frame, { ...from, duration: 1 }, 0)
                .from(photo ?? [], { ...inner, duration: 1 }, 0)
                .from(ws, { y: 18, autoAlpha: 0, ...(blur ? { filter: 'blur(6px)' } : {}), duration: 0.9, stagger: 0.06, clearProps: blur ? 'filter' : '' }, 0.15)
                .from(role, { autoAlpha: 0, duration: 0.6, ease: 'power2.out' }, 0.45)
                .from(after, { autoAlpha: 0, y: 10, duration: 0.7, stagger: 0.08 }, 0.6);
            });
          return rv!;
        };
        ScrollTrigger.create({
          ...win,
          onEnter: () => reveal().play(),
          onEnterBack: () => reveal().play(),
          onLeave: () => rv?.reverse(),
          onLeaveBack: () => rv?.reverse(),
          onToggle: (st) => light(card, st.isActive),
        });
      });
    });

    ScrollTrigger.create({ trigger: el.querySelector('.wt-kids')!, start: 'top 65%', end: 'bottom 35%', onToggle: (st) => light(st.trigger!, st.isActive) });
    onProgress('witnesses', (p) => {
      el.style.setProperty('--rim', p.toFixed(3));
      el.style.setProperty('--drift', p.toFixed(4));
      fx.scene('witnesses', p);
    });
  },

  beats: ({ story }) => [
    { el: '.wt-intro', dur: 3 },
    { wait: 4 },
    // Centre of a step = middle of its pinned hold, where the card is fully up.
    ...story.witnesses.items.flatMap((_, i) => [{ el: `.wt-step:nth-child(${i + 1})`, dur: 1.8, at: 'center' as const }, { wait: 1.6 }]),
    { el: '.wt-kids', dur: 2.5, at: 'center' },
    { play: () => kidsPlayer, maxWait: 120 },
    { wait: 2 },
  ],
};
