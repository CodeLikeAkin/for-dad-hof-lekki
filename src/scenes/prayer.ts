/** 11 — A Father's Prayer. His prayer; the light gathered on the walk becomes one flame. His prayer, our Amen. */
import { gsap } from 'gsap';
import { fx } from '../core/fx';
import { sceneP } from '../core/scroll';
import { bus } from '../core/bus';
import { h, words, qsa } from '../core/dom';
import { playable, picture, entry } from '../core/assets';
import type { PlayerHandle } from '../core/contracts';
import { section, onProgress, crossing, onMedia, type SceneModule } from './kit';

let voice: PlayerHandle | null = null;
/** Lit on arrival: E2's GL flame ignites from ~.5, the CSS flame is visible from 0. */
const FLAME_MIN = 0.62;

export const prayer: SceneModule = {
  id: 'prayer',
  title: 'A Father’s Prayer',
  layout: 'sticky',
  available: () => true,

  build({ story }) {
    const s = story.prayer;
    const el = section('prayer', s.title, 'sticky', [1.5, 1.5]);
    const host = h('div', { class: 'pr-player' });
    const e = playable(s.voice);
    if (e) voice = fx.player(host, e, { id: 'prayer:voice', kind: 'prayer', label: 'Hear the prayer', variant: 'audio' });
    const lines = h('div', { class: 'pr-lines' });
    s.lines.forEach((l) => {
      const p = h('p', { class: 'pr-line display-s', 'data-t': l.t });
      words(p, l.text);
      lines.append(p);
    });
    el.append(
      h(
        'div',
        { class: 'stage' },
        // The congregation, hands raised, barely there; with no such still the room is simply dark.
        entry(s.still) ? h('div', { class: 'bg pr-faces', 'aria-hidden': 'true' }, picture(s.still, { alt: '', sizes: '100vw', cls: 'cover' })) : null,
        h('div', { class: 'pr-warm', 'aria-hidden': 'true' }),
        h('div', { class: 'pr-flame', 'aria-hidden': 'true' }, h('span'), h('span'), h('span')),
        h('div', { class: 'pr-copy' }, h('h2', { id: 'prayer-h', class: 'caps pr-title' }, s.title), s.lines.length ? lines : h('p', { class: 'pr-fallback display-s' }, s.fallback), host),
        h('button', { type: 'button', class: 'btn btn--ghost pr-hold', 'aria-pressed': 'false' }, 'Hold to brighten the flame'),
        h('p', { class: 'pr-amen display-l', 'aria-live': 'polite' }),
        h('div', { class: 'pr-anchor', 'data-line': 'prayer:0' }),
      ),
    );
    return el;
  },

  mount({ story }, el) {
    const q = gsap.utils.selector(el);
    const amenEl = el.querySelector<HTMLElement>('.pr-amen')!;
    const lineEls = qsa<HTMLElement>('.pr-line', el);
    let playing = false;
    let raf = 0;
    let said = false;

    // The flame is already lit when he arrives; the prayer (or the scroll) only makes it grow.
    const setFlame = (f: number) => {
      const v = FLAME_MIN + f * (1 - FLAME_MIN);
      el.style.setProperty('--flame', v.toFixed(3));
      fx.stage?.flame(v);
    };
    const amen = () => {
      if (said) return;
      said = true;
      amenEl.textContent = story.prayer.amen;
      gsap.fromTo(amenEl, { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 1.2, ease: 'power2.out' });
      fx.sfx('amen');
    };
    const follow = () => {
      if (!voice) return;
      const d = voice.duration || 1;
      const t = voice.currentTime;
      setFlame(Math.min(0.8, (t / d) * 0.8));
      lineEls.forEach((l, i) => l.toggleAttribute('data-now', t >= Number(l.dataset.t) && t < Number(lineEls[i + 1]?.dataset.t ?? Infinity)));
      raf = requestAnimationFrame(follow);
    };
    onMedia('prayer:voice', {
      play: () => {
        playing = true;
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(follow);
      },
      pause: () => {
        playing = false;
        cancelAnimationFrame(raf);
      },
      end: () => {
        playing = false;
        cancelAnimationFrame(raf);
        amen();
      },
    });

    bus.on('scene:enter', ({ id }) => {
      if (id !== 'prayer') return;
      if (!playing) setFlame(Math.min(0.8, sceneP('prayer') * 0.95));
      if (voice && fx.sound && !fx.jumping && !fx.mode.autoplay) voice.play().catch(() => {});
    });
    bus.on('scene:leave', ({ id }) => id === 'prayer' && voice?.pause());

    el.style.setProperty('--flame', String(FLAME_MIN));
    const noVoiceAmen = crossing(0.78, amen);
    const intro = gsap.timeline({ paused: true }).from(q('.pr-copy > *'), { autoAlpha: 0, y: 18, stagger: 0.08, duration: 0.2 }, 0.05);
    onProgress('prayer', (p) => {
      intro.progress(Math.min(1, p / 0.4));
      if (!playing) setFlame(Math.min(0.8, p * 0.95));
      if (!voice) noVoiceAmen(p);
      fx.scene('prayer', p);
    });

    // An optional hold only brightens the flame.
    const hold = el.querySelector<HTMLButtonElement>('.pr-hold')!;
    const set = (on: boolean) => {
      hold.setAttribute('aria-pressed', String(on));
      el.classList.toggle('is-held', on);
      bus.emit('prayer:hold', { on });
    };
    hold.addEventListener('pointerdown', () => set(true));
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((t) => hold.addEventListener(t, () => set(false)));
    hold.addEventListener('keydown', (e) => (e.key === ' ' || e.key === 'Enter') && (e.preventDefault(), set(true)));
    hold.addEventListener('keyup', () => set(false));
    hold.addEventListener('contextmenu', (e) => e.preventDefault());
  },

  beats: () => [{ scroll: 0.3, dur: 4 }, { play: () => voice, maxWait: 400 }, { scroll: 0.85, dur: 8 }, { wait: 4 }, { scroll: 1, dur: 2 }],
};
