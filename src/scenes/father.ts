/** 7 — FATHER. The spoken word: words appear in time with her voice (or with scroll, when quiet). */
import { gsap } from 'gsap';
import { fx } from '../core/fx';
import { bus } from '../core/bus';
import { h, words, qsa } from '../core/dom';
import { playable } from '../core/assets';
import type { PlayerHandle } from '../core/contracts';
import { section, onProgress, reduced, onMedia, type SceneModule } from './kit';

let voice: PlayerHandle | null = null;

export const father: SceneModule = {
  id: 'father',
  title: 'FATHER',
  layout: 'sticky',
  available: () => true,

  build({ story }) {
    const s = story.father;
    const el = section('father', s.title, 'sticky', [1.5, 1.5]);
    const title = h('h2', { id: 'father-h', class: 'fa-title display-xxl', 'aria-label': s.title });
    s.title.split('').forEach((ch) => title.append(h('span', { class: 'fa-l', 'aria-hidden': 'true' }, ch)));
    const lines = h('div', { class: 'fa-lines' });
    s.lines.forEach((ln) => {
      const p = h('p', { class: 'fa-line display-s', 'data-t': ln.t });
      words(p, ln.text);
      lines.append(p);
    });
    // Until her words arrive: scripture about fathers, revealed word by word on scroll.
    const standIn = h(
      'div',
      { class: 'fa-lines fa-standin', 'data-status': s.status },
      s.standIn.map((v) => {
        const p = h('p', { class: 'fa-line fa-verse' });
        words(p, v.text);
        return h('blockquote', { class: 'fa-q' }, p, h('cite', { class: 'fa-ref caps-s' }, v.ref));
      }),
    );
    const e = playable(s.voice);
    const host = h('div', { class: 'fa-player' });
    if (e) voice = fx.player(host, e, { id: 'father:voice', kind: 'voice', label: 'Hear the spoken word', variant: 'audio' });
    el.append(
      h(
        'div',
        { class: 'stage' },
        h('div', { class: 'fa-ink', 'aria-hidden': 'true' }),
        title,
        h('p', { class: 'fa-by caps' }, s.lines.length ? `${s.by.role ?? ''} by ${s.by.name}`.trim() : s.pending),
        s.lines.length ? lines : standIn,
        host,
        h('div', { class: 'fa-anchor', 'data-line': 'father:0' }),
      ),
    );
    return el;
  },

  mount({ story }, el) {
    const q = gsap.utils.selector(el);
    const letters = qsa('.fa-l', el);
    const ws = qsa('.fa-line .w', el);
    const lineEls = qsa<HTMLElement>('.fa-line', el);
    let timed = false;
    let raf = 0;

    // Never a blank screen: the title and credit are there on arrival; the letters settle,
    // then the words light one by one.
    const tl = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
    tl.fromTo(letters, { autoAlpha: 0.35, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.05, stagger: 0.015 }, 0)
      .fromTo(q('.fa-ref'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.04, stagger: 0.22 }, 0.3);
    if (ws.length) tl.fromTo(ws, { autoAlpha: 0.12 }, { autoAlpha: 1, duration: 0.01, stagger: 0.66 / ws.length }, 0.1);

    // Voice-timed reveal: words light with her recording.
    const follow = () => {
      if (!voice) return;
      const t = voice.currentTime;
      lineEls.forEach((l, i) => {
        const start = Number(l.dataset.t);
        const next = Number(lineEls[i + 1]?.dataset.t ?? Infinity);
        l.toggleAttribute('data-now', t >= start && t < next);
        l.toggleAttribute('data-done', t >= start);
      });
      raf = requestAnimationFrame(follow);
    };
    onMedia('father:voice', {
      play: () => {
        timed = true;
        el.classList.add('is-timed');
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(follow);
      },
      pause: () => cancelAnimationFrame(raf),
      end: () => cancelAnimationFrame(raf),
    });

    bus.on('scene:enter', ({ id }) => {
      if (id !== 'father') return;
      if (voice && fx.sound && !fx.jumping && !fx.mode.autoplay) voice.play().catch(() => {});
    });
    bus.on('scene:leave', ({ id }) => id === 'father' && voice?.pause());

    onProgress('father', (p) => {
      if (!timed || reduced()) tl.progress(Math.min(1, p / 0.8));
      else tl.progress(Math.min(0.3, p));
      fx.scene('father', p);
    });
    void story;
  },

  beats: () => [{ scroll: 0.35, dur: 4 }, { play: () => voice, maxWait: 300 }, { scroll: 0.9, dur: 6 }, { wait: 2 }, { scroll: 1, dur: 2 }],
};
