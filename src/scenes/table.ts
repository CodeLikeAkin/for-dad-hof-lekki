/** 9 — The Table. Candle-lit: the cake, the gifts, and the basket. Letters lie flat, one at a time. */
import { fx } from '../core/fx';
import { h, icon, qsa, append } from '../core/dom';
import { picture, loop, entry, firstImage } from '../core/assets';
import { stopScroll, startScroll } from '../core/scroll';
import type { Letter } from '../content/types';
import { section, heading, light, onProgress, type SceneModule } from './kit';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

let openViewer: (i: number) => void = () => {};

function letterFigure(l: Letter, i: number, n: number) {
  const scan = l.scan ? entry(l.scan) : undefined;
  return h(
    'figure',
    { class: 'lt-letter', 'data-i': i, 'data-status': l.status, 'aria-label': `Letter ${i + 1} of ${n}, from ${l.writer.name}` },
    h(
      'div',
      { class: 'lt-paper' },
      scan?.image
        ? picture(l.scan, { alt: `Handwritten letter from ${l.writer.name}.`, sizes: '(min-width: 1024px) 50vw, 92vw', cls: 'lt-scan' })
        : h('p', { class: 'lt-hand', 'aria-hidden': 'true' }, l.text),
      h('blockquote', { class: 'lt-type body-l' }, h('p', null, l.text)),
      h('figcaption', { class: 'lt-sign' }, h('span', { class: 'lt-sign__name' }, l.writer.name), l.writer.role ? h('span', { class: 'caps-s' }, l.writer.role) : null),
    ),
  );
}

export const table: SceneModule = {
  id: 'table',
  title: 'The table',
  layout: 'flow',
  available: (s) => s.table.letters.length > 0 || s.table.gifts.some((g) => entry(g.slot)) || !!entry(s.table.cake),

  build({ story }) {
    const s = story.table;
    const el = section('table', s.title, 'flow');
    const n = s.letters.length;

    // The fan / index scales with how many letters there are.
    let fan: HTMLElement | null = null;
    if (n > 5) {
      const shown = n > 20 ? s.letters.slice(0, 12) : s.letters;
      fan = h(
        'div',
        { class: 'tb-fan', style: `--n:${shown.length}` },
        shown.map((l, i) =>
          h(
            'button',
            { type: 'button', class: 'tb-fan__card', style: `--k:${i - (shown.length - 1) / 2}`, 'aria-label': `Open the letter from ${l.writer.name}`, onclick: () => openViewer(i) },
            h('span', { class: 'tb-fan__hand', 'aria-hidden': 'true' }, l.text.slice(0, 80)),
          ),
        ),
      );
    }
    const index =
      n > 20
        ? h(
            'details',
            { class: 'tb-index' },
            h('summary', { class: 'btn btn--ghost' }, `All letters (${n})`),
            h(
              'ol',
              { class: 'tb-index__list' },
              s.letters
                .map((l, i) => ({ l, i }))
                .sort((a, b) => a.l.writer.name.localeCompare(b.l.writer.name))
                .map(({ l, i }) => h('li', null, h('button', { type: 'button', class: 'linkish', onclick: () => openViewer(i) }, l.writer.name))),
            ),
          )
        : null;

    const viewer = h(
      'dialog',
      { class: 'lt-viewer', 'aria-label': 'Letters' },
      h(
        'div',
        { class: 'lt-bar' },
        h('p', { class: 'caps lt-count', 'aria-live': 'polite' }),
        h('button', { type: 'button', class: 'btn btn--ghost lt-toggle', 'aria-pressed': 'false' }, 'Read in type'),
        h('button', { type: 'button', class: 'icon-btn lt-close', 'aria-label': 'Close the letters', html: icon.close }),
      ),
      h('div', { class: 'lt-track', tabindex: '0' }, s.letters.map((l, i) => letterFigure(l, i, n))),
      h(
        'div',
        { class: 'lt-nav' },
        h('button', { type: 'button', class: 'icon-btn lt-prev', 'aria-label': 'Previous letter', html: icon.prev }),
        h('button', { type: 'button', class: 'icon-btn lt-next', 'aria-label': 'Next letter', html: icon.next }),
      ),
    );

    append(el, [
      h('header', { class: 'wrap tb-intro' }, heading('table', s.title), h('p', { class: 'display-s' }, s.lead)),
      h(
        'div',
        { class: 'tb-still', 'data-line': 'table:0' },
        loop(s.cake, 'table', 'loop tb-cake'),
        h('div', { class: 'tb-candle', 'aria-hidden': 'true' }),
      ),
      h(
        'ul',
        { class: 'tb-gifts', role: 'list', 'aria-label': 'Gifts' },
        s.gifts.map((g) => h('li', { class: 'tb-gift' }, picture(g.slot, { alt: g.label, sizes: '(min-width: 1024px) 22vw, 45vw', plate: '' }), h('p', { class: 'caps-s' }, g.label))),
      ),
      n
        ? h(
            'div',
            { class: 'tb-basket' },
            h(
              'button',
              { type: 'button', class: 'tb-basket__btn', onclick: () => openViewer(0) },
              picture(firstImage(s.basket, ...s.basketFallback), { alt: '', sizes: '(min-width: 1024px) 30vw, 70vw', cls: 'tb-basket__pic' }),
              h('span', { class: 'display-s' }, 'The basket of letters'),
              h('span', { class: 'caps-s' }, `${n} letters · open`),
            ),
            h('p', { class: 'body-l tb-letters-lead' }, s.lettersLead),
            fan,
            index,
          )
        : null,
      viewer,
    ]);
    return el;
  },

  mount(_ctx, el) {
    const dlg = el.querySelector<HTMLDialogElement>('.lt-viewer')!;
    const track = dlg.querySelector<HTMLElement>('.lt-track')!;
    const letters = qsa<HTMLElement>('.lt-letter', dlg);
    const count = dlg.querySelector<HTMLElement>('.lt-count')!;
    const toggle = dlg.querySelector<HTMLButtonElement>('.lt-toggle')!;
    let cur = 0;

    const go = (i: number, smooth = true) => {
      const k = Math.max(0, Math.min(letters.length - 1, i));
      track.scrollTo({ left: letters[k].offsetLeft - track.offsetLeft, behavior: smooth ? 'smooth' : 'instant' });
    };
    openViewer = (i: number) => {
      if (!letters.length) return;
      stopScroll();
      dlg.showModal();
      fx.sfx('paper');
      requestAnimationFrame(() => go(i, false));
    };
    dlg.addEventListener('close', () => startScroll());
    dlg.querySelector('.lt-close')!.addEventListener('click', () => dlg.close());
    dlg.querySelector('.lt-prev')!.addEventListener('click', () => go(cur - 1));
    dlg.querySelector('.lt-next')!.addEventListener('click', () => go(cur + 1));
    track.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') (e.preventDefault(), go(cur + 1));
      if (e.key === 'ArrowLeft') (e.preventDefault(), go(cur - 1));
    });
    toggle.addEventListener('click', () => {
      const on = toggle.getAttribute('aria-pressed') !== 'true';
      toggle.setAttribute('aria-pressed', String(on));
      dlg.classList.toggle('is-type', on);
    });
    const io = new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          if (!e.isIntersecting) return;
          const i = Number((e.target as HTMLElement).dataset.i);
          if (i !== cur) fx.sfx('paper');
          cur = i;
          count.textContent = `Letter ${i + 1} of ${letters.length}`;
        }),
      { root: track, threshold: 0.6 },
    );
    letters.forEach((l) => io.observe(l));

    qsa<HTMLElement>('.tb-gift, .tb-still, .tb-basket__btn', el).forEach((c) =>
      ScrollTrigger.create({ trigger: c, start: 'top 70%', end: 'bottom 30%', onToggle: (st) => light(c, st.isActive) }),
    );
    onProgress('table', (p) => fx.scene('table', p));
  },

  beats: () => [
    { el: '.tb-intro', dur: 3 },
    { wait: 2 },
    { el: '.tb-still', dur: 3, at: 'center' },
    { wait: 3 },
    { el: '.tb-gifts', dur: 3, at: 'center' },
    { wait: 3 },
    { el: '.tb-basket', dur: 3, at: 'center' },
    { wait: 4 },
    { scroll: 1, dur: 4 },
  ],
};
