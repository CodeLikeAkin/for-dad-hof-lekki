/** 5 — The Witnesses. An honour guard of the people he shaped; Heritage Kids last, the pure note. */
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { fx } from '../core/fx';
import { h, qsa } from '../core/dom';
import { playable, picture, loop, entry, firstImage } from '../core/assets';
import type { PlayerHandle } from '../core/contracts';
import { section, heading, verse, light, onProgress, type SceneModule } from './kit';

let kidsPlayer: PlayerHandle | null = null;

/** Atmospheric plates for the title cards: E3's witness plates first, then other faceless loops' stills. */
const FALLBACK_PLATES = ['witnesses.backplate', 'lamps.candle', 'table.candles', 'prayer.flame'];

export const witnesses: SceneModule = {
  id: 'witnesses',
  title: 'The witnesses',
  layout: 'flow',
  available: (s) => s.witnesses.items.length > 0,

  build({ story }) {
    const s = story.witnesses;
    const el = section('witnesses', s.title, 'flow');
    // Each witness is a cinematic title card: a muted, faceless plate, a dark scrim, the name.
    // Their own poster takes over the plate when their clip arrives.
    const plates = s.plates.filter((p) => entry(p));
    const pool = plates.length ? plates : FALLBACK_PLATES.filter((p) => firstImage(p));
    const cards = s.items.map((w, i) => {
      const names = w.people.map((p) => p.name).join(', ');
      const e = playable(w.slot);
      const own = e && firstImage(w.slot);
      const plateSlot = own ?? pool[i % Math.max(1, pool.length)];
      const host = h('div', { class: 'wt-media' });
      const card = h(
        'li',
        { class: 'wt-card', 'data-side': i % 2 ? 'r' : 'l', 'data-status': e?.status ?? 'placeholder', 'data-own': own ? '' : null },
        h(
          'div',
          { class: 'wt-plate', 'aria-hidden': 'true' },
          plateSlot ? picture(plateSlot, { alt: '', sizes: '(min-width: 1024px) 40vw, 100vw', cls: 'cover' }) : null,
        ),
        h(
          'div',
          { class: 'wt-title' },
          h('p', { class: 'wt-note caps' }, w.note ?? s.role),
          h('h3', { class: 'wt-name' }, names),
          host,
        ),
      );
      if (e) fx.player(host, e, { id: `witness:${i}`, kind: 'video', label: `Hear ${names}`, variant: 'inline' });
      else host.append(h('p', { class: 'wt-soon' }, s.pending));
      return card;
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
    else kidsHost.append(h('p', { class: 'wt-soon' }, 'Their film arrives with their voices'));

    el.append(
      h('div', { class: 'wt-bgwrap', 'aria-hidden': 'true' }, loop(s.backplate, 'witnesses', 'loop wt-loop'), h('div', { class: 'wt-rim' })),
      h('header', { class: 'wrap wt-intro' }, heading('witnesses', s.title), h('p', { class: 'display-s' }, s.lead), verse(s.verse, 'wt-verse')),
      h('ol', { class: 'wt-guard', role: 'list', 'data-line': 'witnesses:0' }, cards),
      kids,
    );
    return el;
  },

  mount(_ctx, el) {
    qsa<HTMLElement>('.wt-card, .wt-kids', el).forEach((c) =>
      ScrollTrigger.create({ trigger: c, start: 'top 65%', end: 'bottom 35%', onToggle: (st) => light(c, st.isActive) }),
    );
    onProgress('witnesses', (p) => {
      el.style.setProperty('--rim', p.toFixed(3));
      fx.scene('witnesses', p);
    });
  },

  beats: ({ story }) => [
    { el: '.wt-intro', dur: 3 },
    { wait: 4 },
    ...story.witnesses.items.flatMap((_, i) => [{ el: `.wt-card:nth-child(${i + 1})`, dur: 1.8, at: 'center' as const }, { wait: 1.2 }]),
    { el: '.wt-kids', dur: 2.5, at: 'center' },
    { play: () => kidsPlayer, maxWait: 120 },
    { wait: 2 },
  ],
};
