/** 8 — The Song. Joyful Sounds; the dust breathes with the music. */
import { gsap } from 'gsap';
import { fx } from '../core/fx';
import { h, qsa } from '../core/dom';
import { playable, picture } from '../core/assets';
import type { PlayerHandle } from '../core/contracts';
import { bus } from '../core/bus';
import { section, onProgress, heading, onMedia, type SceneModule } from './kit';

let song: PlayerHandle | null = null;

export const songScene: SceneModule = {
  id: 'song',
  title: 'The song',
  layout: 'sticky',
  available: () => true,

  build({ story }) {
    const s = story.song;
    const el = section('song', s.title, 'sticky', [1, 1]);
    const host = h('div', { class: 'sg-player' });
    const e = playable(s.audio);
    if (e) song = fx.player(host, e, { id: 'song', kind: 'song', label: 'Hear the song', variant: 'audio' });
    const lyrics = h(
      'div',
      { class: 'sg-lyrics', 'aria-live': 'off', 'data-status': s.status },
      s.lines.map((l) => h('p', { class: 'sg-line display-s', 'data-t': l.t }, l.text)),
    );
    el.append(
      h(
        'div',
        { class: 'stage' },
        h('div', { class: 'bg sg-bg' }, picture(s.still, { alt: '', sizes: '100vw', cls: 'cover', focal: s.stillFocal }), h('div', { class: 'sg-shade' })),
        h(
          'div',
          { class: 'sg-copy' },
          h('p', { class: 'caps sg-by' }, s.by),
          heading('song', s.title, 'sg-title display-xl'),
          h('p', { class: 'display-s sg-lead', 'data-line': 'song:0' }, s.lead),
          host,
          lyrics,
        ),
      ),
    );
    return el;
  },

  mount(_ctx, el) {
    const lines = qsa<HTMLElement>('.sg-line', el);
    let raf = 0;
    const tick = () => {
      fx.stage?.setAudioLevel(fx.level());
      if (song && lines.length) {
        const t = song.currentTime;
        lines.forEach((l, i) => l.toggleAttribute('data-now', t >= Number(l.dataset.t) && t < Number(lines[i + 1]?.dataset.t ?? Infinity)));
      }
      raf = requestAnimationFrame(tick);
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      fx.stage?.setAudioLevel(0);
      el.classList.remove('is-playing');
    };
    // Leaving stops the choir, so the site song comes back (it resumes where it paused).
    bus.on('scene:leave', ({ id }) => id === 'song' && song?.pause());
    onMedia('song', {
      play: () => {
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(tick);
        el.classList.add('is-playing');
      },
      pause: stop,
      end: stop,
    });
    const q = gsap.utils.selector(el);
    const tl = gsap.timeline({ paused: true, defaults: { ease: 'none' } })
      .from(q('.sg-copy > *'), { autoAlpha: 0, y: 24, duration: 0.12, stagger: 0.06 }, 0.05)
      .fromTo(q('.sg-bg .pic, .sg-bg .plate'), { scale: 1.08 }, { scale: 1, duration: 1 }, 0);
    onProgress('song', (p) => {
      tl.progress(p);
      // Quiet: the refrain lights line by line with the scroll; with the song playing, with the song.
      if (!el.classList.contains('is-playing') && lines.length) {
        const k = Math.floor(((p - 0.35) / 0.5) * lines.length);
        lines.forEach((l, i) => l.toggleAttribute('data-now', i === k));
      }
      fx.scene('song', p);
    });
  },

  beats: () => [{ scroll: 0.4, dur: 4 }, { play: () => song, maxWait: 300 }, { scroll: 1, dur: 3 }],
};
