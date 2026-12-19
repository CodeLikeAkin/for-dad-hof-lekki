/** 4 — Seven Lamps. The countdown week: lessons, words and smiles. Native scroll-snap row; each lamp catches as it arrives. */
import { fx } from '../core/fx';
import { h, icon, qsa } from '../core/dom';
import { playable, loop, picture, firstImage } from '../core/assets';
import type { PlayerHandle } from '../core/contracts';
import type { LampKind } from '../content/types';
import { section, heading, verse, light, onProgress, type SceneModule } from './kit';

const KIND: Record<LampKind, string> = { lesson: 'A lesson', word: 'A word', smile: 'A smile' };
const players: (PlayerHandle | null)[] = [];

export const lamps: SceneModule = {
  id: 'lamps',
  title: 'Seven lamps',
  layout: 'flow',
  available: (s) => s.lamps.items.length > 0,

  build({ story }) {
    const s = story.lamps;
    const el = section('lamps', s.title, 'flow');
    const cards = s.items.map((it, i) => {
      const e = playable(it.slot);
      const host = h('div', { class: 'lp-media' });
      const card = h(
        'li',
        { class: 'lp-card', 'data-kind': it.kind, 'data-i': i, 'data-status': it.status, 'aria-label': `${KIND[it.kind]}: ${it.title}` },
        h('div', { class: 'lp-lamp', 'aria-hidden': 'true' }, h('span', { class: 'lp-glass' }), h('span', { class: 'lp-flame' })),
        h('p', { class: 'lp-kind caps' }, KIND[it.kind]),
        h('h3', { class: 'lp-title display-s' }, it.title),
        h('p', { class: 'lp-people caps-s' }, it.people.map((p) => p.name).join(' · ')),
        host,
      );
      if (e) {
        players[i] = fx.player(host, e, { id: `lamp:${i}`, kind: 'video', label: `Play: ${it.title}`, variant: 'inline' });
      } else {
        players[i] = null;
        // Pending: a real still (its own poster when E3 ships one, else the lamp candle) and a quiet chip.
        const still = firstImage(it.poster, it.slot, 'lamps.candle', 'lamps.flame');
        host.append(
          h(
            'div',
            { class: 'lp-poster' },
            picture(still, { alt: '', sizes: '(min-width: 1024px) 26rem, 82vw', cls: 'cover' }),
            h('span', { class: 'lp-chip caps-s' }, 'Arrives soon'),
          ),
        );
      }
      return card;
    });
    const track = h('ul', { class: 'lp-track', role: 'list', tabindex: '0', 'aria-label': 'Seven lamps' }, cards);
    const pager = h(
      'div',
      { class: 'lp-pager', role: 'group', 'aria-label': 'Choose a lamp' },
      s.items.map((it, i) => h('button', { type: 'button', class: 'lp-dot', 'data-i': i, 'aria-label': `Lamp ${i + 1}: ${KIND[it.kind]}` })),
    );
    el.append(
      h('div', { class: 'bg lp-bg', 'aria-hidden': 'true' }, loop('lamps.flame', 'lamps', 'loop lp-loop')),
      h('header', { class: 'wrap lp-intro' }, heading('lamps', s.title), h('p', { class: 'display-s' }, s.lead), verse(s.verse, 'lp-verse')),
      h(
        'div',
        { class: 'lp-row', 'data-line': 'lamps:0' },
        h('button', { type: 'button', class: 'lp-nav lp-prev', 'aria-label': 'Previous lamp', html: icon.prev }),
        track,
        h('button', { type: 'button', class: 'lp-nav lp-next', 'aria-label': 'Next lamp', html: icon.next }),
      ),
      pager,
    );
    return el;
  },

  mount(_ctx, el) {
    const track = el.querySelector<HTMLElement>('.lp-track')!;
    const cards = qsa<HTMLElement>('.lp-card', el);
    const dots = qsa<HTMLButtonElement>('.lp-dot', el);
    let active = 0;

    const go = (i: number) => {
      const c = cards[Math.max(0, Math.min(cards.length - 1, i))];
      track.scrollTo({ left: c.offsetLeft - (track.clientWidth - c.clientWidth) / 2, behavior: 'smooth' });
    };
    const setActive = (i: number) => {
      active = i;
      dots.forEach((d, k) => d.toggleAttribute('aria-current', k === i));
      const c = cards[i];
      if (!c.hasAttribute('data-lit')) fx.sfx('wick', { pan: 0 });
      light(c);
      const r = c.getBoundingClientRect();
      (fx.stage as { setSource?: (x: number, y: number) => void } | null)?.setSource?.(r.left + r.width / 2, r.top + r.height * 0.3);
    };

    const io = new IntersectionObserver(
      (es) => es.forEach((e) => e.isIntersecting && setActive(Number((e.target as HTMLElement).dataset.i))),
      { root: track, threshold: 0.6 },
    );
    cards.forEach((c) => io.observe(c));
    el.querySelector('.lp-prev')!.addEventListener('click', () => go(active - 1));
    el.querySelector('.lp-next')!.addEventListener('click', () => go(active + 1));
    dots.forEach((d, i) => d.addEventListener('click', () => go(i)));
    track.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') (e.preventDefault(), go(active + 1));
      if (e.key === 'ArrowLeft') (e.preventDefault(), go(active - 1));
    });
    onProgress('lamps', (p) => fx.scene('lamps', p));
    (lamps as unknown as { go: (i: number) => void }).go = go;
  },

  beats: ({ story }) => {
    const go = (i: number) => (lamps as unknown as { go?: (i: number) => void }).go?.(i);
    const firstWord = story.lamps.items.findIndex((it, i) => it.kind === 'word' && players[i]);
    return [
      { el: '.lp-intro', dur: 3 },
      { wait: 3 },
      { el: '.lp-row', dur: 2.5, at: 'center' },
      ...story.lamps.items.flatMap((_, i) => {
        const b: ({ call: () => void } | { wait: number } | { play: () => PlayerHandle | null; maxWait: number })[] = [{ call: () => go(i) }, { wait: 2.6 }];
        if (i === firstWord) b.push({ play: () => players[i], maxWait: 75 });
        return b;
      }),
      { scroll: 1, dur: 3 },
    ];
  },
};
