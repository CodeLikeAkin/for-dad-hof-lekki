/** 9 — The Table. Candle-lit: the cake, the gifts, and the basket. Letters lie flat, one at a time. */
import { fx } from '../core/fx';
import { h, icon, qsa, append } from '../core/dom';
import { picture, loop, entry, firstImage } from '../core/assets';
import { stopScroll, startScroll } from '../core/scroll';
import type { Letter } from '../content/types';
import { section, heading, light, onProgress, type SceneModule } from './kit';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

let openViewer: (i: number) => void = () => {};

/* ───────── written live ─────────
   Every glyph of the calligraphy gets its own delay (--t) so the letter is written in front of
   him: ~35-60 characters a second with a hand's unevenness, a breath at commas, a longer one at
   full stops and line breaks, and the signature last, slower. Delays are deterministic (seeded
   by the letter) so the same letter is always written the same way. */
const PAUSE: Record<string, number> = { ',': 170, ';': 220, ':': 220, '.': 380, '!': 380, '?': 380, '—': 240, '\n': 460 };

function seeded(seed: number) {
  let x = seed * 9301 + 49297;
  return () => ((x = (x * 9301 + 49297) % 233280) / 233280);
}

/** Splits text into word-wrapped glyph spans; returns the time (ms) the last glyph starts. */
function ink(into: HTMLElement, text: string, t0: number, cps: [number, number], rnd: () => number, dur = 190) {
  let t = t0;
  const lines = text.split('\n');
  lines.forEach((line, li) => {
    if (li) {
      into.append(h('br'));
      t += PAUSE['\n'];
    }
    line.split(/(\s+)/).forEach((tok) => {
      if (!tok) return;
      if (/^\s+$/.test(tok)) {
        into.append(tok);
        t += 1000 / cps[1];
        return;
      }
      const w = h('span', { class: 'lt-w' });
      for (const ch of tok) {
        w.append(h('span', { class: 'lt-g', style: `--t:${Math.round(t)}ms;--d:${dur}ms` }, ch));
        t += 1000 / (cps[0] + rnd() * (cps[1] - cps[0])) + (PAUSE[ch] ?? 0);
      }
      into.append(w);
    });
  });
  return t;
}

function letterFigure(l: Letter, i: number, n: number) {
  const scan = l.scan ? entry(l.scan) : undefined;
  const live = !scan?.image;
  const sign = h('span', { class: 'lt-sign__name' });
  let hand: HTMLElement | null = null;
  let total = 0;
  if (live) {
    const rnd = seeded(i + 1);
    hand = h('p', { class: 'lt-hand', 'aria-hidden': 'true' });
    const end = ink(hand, l.text, 250, [38, 58], rnd);
    total = ink(sign, l.writer.name, end + 650, [14, 20], rnd, 320) + 320;
    sign.setAttribute('aria-hidden', 'true');
  } else sign.textContent = l.writer.name;
  return h(
    'figure',
    {
      class: 'lt-letter',
      'data-i': i,
      'data-status': l.status,
      'data-ink': live ? 'idle' : 'done',
      'data-ink-ms': Math.round(total),
      'aria-label': `Letter ${i + 1} of ${n}, from ${l.writer.name}`,
    },
    h(
      'div',
      { class: 'lt-paper' },
      live ? hand : picture(l.scan, { alt: `Handwritten letter from ${l.writer.name}.`, sizes: '(min-width: 1024px) 50vw, 92vw', cls: 'lt-scan' }),
      h('blockquote', { class: 'lt-type body-l' }, h('p', null, l.text)),
      h('figcaption', { class: 'lt-sign' }, sign, live ? h('span', { class: 'sr-only' }, l.writer.name) : null, l.writer.role ? h('span', { class: 'caps-s' }, l.writer.role) : null),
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
      { class: 'lt-viewer', 'aria-label': 'Letters', 'data-lenis-prevent': '' },
      h(
        'div',
        { class: 'lt-bar' },
        h('p', { class: 'caps lt-count', 'aria-live': 'polite' }),
        h('button', { type: 'button', class: 'btn btn--ghost lt-toggle', 'aria-pressed': 'false' }, 'Read in print'),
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
    /* writing */
    const rm = () => document.documentElement.dataset.rm === '1' || matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timers = new Map<HTMLElement, number>();
    const finish = (l: HTMLElement | undefined) => {
      if (!l || l.dataset.ink !== 'writing') return;
      clearTimeout(timers.get(l));
      l.dataset.ink = 'done';
    };
    const write = (l: HTMLElement) => {
      if (l.dataset.ink !== 'idle') return;
      if (rm() || dlg.classList.contains('is-type')) {
        l.dataset.ink = 'done';
        return;
      }
      l.dataset.ink = 'writing';
      timers.set(l, window.setTimeout(() => (l.dataset.ink = 'done'), Number(l.dataset.inkMs) + 250));
    };
    // A tap, a click, the start of a swipe, or a key: the letter is finished at once.
    track.addEventListener('pointerdown', () => finish(letters[cur]));
    dlg.addEventListener('keydown', (e) => e.key !== 'Tab' && e.key !== 'Escape' && finish(letters[cur]));
    track.addEventListener('wheel', () => finish(letters[cur]), { passive: true });

    dlg.addEventListener('close', () => {
      letters.forEach(finish);
      startScroll();
    });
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
      if (on) letters.forEach(finish); // print is never animated; back in ink, the letter stays written
    });
    const io = new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          if (!e.isIntersecting) return;
          const i = Number((e.target as HTMLElement).dataset.i);
          if (i !== cur) {
            finish(letters[cur]);
            fx.sfx('paper');
          }
          cur = i;
          write(letters[i]);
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
