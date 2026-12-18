/** 6 — The Doors: The Film. The corridor ends at tall doors; scroll parts them into a cinema frame. */
import { gsap } from 'gsap';
import { fx } from '../core/fx';
import { h } from '../core/dom';
import { playable, picture } from '../core/assets';
import type { PlayerHandle } from '../core/contracts';
import { section, heading, onProgress, crossing, onMedia, MQ, type SceneModule } from './kit';

let cut: PlayerHandle | null = null;

export const film: SceneModule = {
  id: 'film',
  title: 'Through the doors',
  layout: 'sticky',
  available: () => true,

  build({ story }) {
    const s = story.film;
    const el = section('film', s.title, 'sticky', [1, 1]);
    const host = h('div', { class: 'fl-player' });
    const fullHost = h('div', { class: 'fl-full', hidden: true });
    const e = playable(s.cut3);
    const full = playable(s.full);
    if (e) {
      cut = fx.player(host, e, { id: 'film:cut3', kind: 'video', label: 'Play the film', variant: 'inline' });
      onMedia('film:cut3', { play: () => fx.sfx('projector') });
    } else {
      host.append(picture(s.poster, { alt: 'The film', plate: 'The film arrives on the day' }));
    }
    let fullPlayer: PlayerHandle | null = null;
    const fullBtn = full
      ? h(
          'button',
          {
            type: 'button',
            class: 'btn btn--ghost fl-fullbtn',
            onclick: () => {
              cut?.pause();
              if (!fullPlayer) fullPlayer = fx.player(fullHost, full, { id: 'film:full', kind: 'video', label: 'The full film', variant: 'bleed' });
              fullHost.hidden = false;
              fullPlayer.play().catch(() => {});
              fullPlayer.fullscreen();
            },
          },
          'Watch the full film',
        )
      : null;

    el.append(
      h(
        'div',
        { class: 'stage' },
        h(
          'div',
          { class: 'fl-theatre' },
          h(
            'div',
            { class: 'fl-screen' },
            h('header', { class: 'fl-head' }, heading('film', s.title), h('p', { class: 'display-s' }, s.lead)),
            host,
            fullBtn,
            fullHost,
          ),
          h('div', { class: 'fl-door fl-door--l', 'aria-hidden': 'true' }),
          h('div', { class: 'fl-door fl-door--r', 'aria-hidden': 'true' }),
          h('div', { class: 'fl-crack', 'aria-hidden': 'true', 'data-line': 'film:0' }),
        ),
      ),
    );
    return el;
  },

  mount({ mm }, el) {
    const q = gsap.utils.selector(el);
    const door = crossing(0.12, () => fx.sfx('door'));
    mm.add({ motion: MQ.motion, rm: MQ.rm }, (c) => {
      const { rm } = c.conditions as { rm: boolean };
      const tl = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
      if (rm) tl.to(q('.fl-door, .fl-crack'), { autoAlpha: 0, duration: 0.3 }, 0.2);
      else
        tl.to(q('.fl-crack'), { scaleX: 6, autoAlpha: 0, duration: 0.3 }, 0.05)
          .to(q('.fl-door--l'), { rotationY: -100, duration: 0.5, ease: 'power2.inOut' }, 0.08)
          .to(q('.fl-door--r'), { rotationY: 100, duration: 0.5, ease: 'power2.inOut' }, 0.08)
          .from(q('.fl-screen'), { scale: 0.92, autoAlpha: 0.2, duration: 0.45 }, 0.15)
          .to(q('.fl-door'), { autoAlpha: 0, duration: 0.1 }, 0.55);
      const off = onProgress('film', (p) => {
        tl.progress(Math.min(1, p / 0.7));
        door(p);
        fx.scene('film', p);
      });
      return () => {
        off();
        tl.kill();
      };
    });
  },

  beats: () => [{ scroll: 0.75, dur: 4 }, { wait: 1 }, { play: () => cut, maxWait: 240 }, { scroll: 1, dur: 2 }],
};
