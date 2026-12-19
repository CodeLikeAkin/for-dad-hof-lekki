/**
 * 3 — The Things You Always Say. Six phrases, each alone; then the Chorus: all six flash in,
 * swell, fold into one gold line, the wave opens out of it — and DAD says it himself.
 * The whole chorus follows the scroll (owner, 2026-12-19). It used to run on a timer, so people
 * who kept scrolling left before DAD arrived and only saw him on the way back.
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { fx } from '../core/fx';
import { bus } from '../core/bus';
import { h, qsa } from '../core/dom';
import { playable } from '../core/assets';
import type { PlayerHandle } from '../core/contracts';
import { section, heading, light, onProgress, reduced, onMedia, type SceneModule } from './kit';

let dadPlayer: PlayerHandle | null = null;

function wavePath(peaks: number[] | undefined): string {
  const n = 96;
  const pts: string[] = [];
  for (let i = 0; i < n; i++) {
    const v = peaks?.length ? peaks[Math.floor((i / n) * peaks.length)] : 0.35 + 0.35 * Math.abs(Math.sin(i * 0.7) * Math.cos(i * 0.23));
    const x = (i / (n - 1)) * 1000;
    const a = Math.max(0.04, Math.min(1, v)) * 40;
    pts.push(`${i ? 'L' : 'M'}${x.toFixed(1)},${(50 - a).toFixed(1)} L${x.toFixed(1)},${(50 + a).toFixed(1)}`);
  }
  return pts.join(' ');
}

export const sayings: SceneModule = {
  id: 'sayings',
  title: 'The things you always say',
  layout: 'flow',
  available: (s) => s.sayings.items.length > 0,

  build({ story }) {
    const s = story.sayings;
    const el = section('sayings', s.title, 'flow');
    const items = s.items.map((it, i) => {
      const e = playable(it.slot);
      const host = h('div', { class: 'sy-player' });
      const li = h(
        'li',
        { class: 'sy-item', 'data-status': it.status, 'data-line': `sayings:${i}` },
        h('blockquote', { class: 'sy-phrase display-l' }, h('p', null, `“${it.phrase}”`)),
        h('p', { class: 'sy-who caps' }, it.person.name),
        e ? host : null,
      );
      if (e) {
        fx.player(host, e, { id: `saying:${i}`, kind: 'voice', label: `Hear ${it.person.name} say it`, variant: 'audio' });
        onMedia(`saying:${i}`, {
          play: () => li.setAttribute('data-speaking', ''),
          pause: () => li.removeAttribute('data-speaking'),
          end: () => li.removeAttribute('data-speaking'),
        });
      }
      return li;
    });

    const dadEntry = playable(s.dad);
    const dadHost = h('div', { class: 'sy-dad__player' });
    const dad = h('div', { class: 'sy-dad', 'data-line-avoid': '' }, h('p', { class: 'sy-dad__label display-m' }, s.dadLabel), dadHost);
    if (dadEntry) dadPlayer = fx.player(dadHost, dadEntry, { id: 'sayings:dad', kind: 'video', label: 'Hear DAD say it', variant: 'inline' });

    const peaks = dadEntry?.audio?.peaks;
    const wave = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    wave.setAttribute('viewBox', '0 0 1000 100');
    wave.setAttribute('preserveAspectRatio', 'none');
    wave.setAttribute('class', 'sy-wave');
    wave.setAttribute('aria-hidden', 'true');
    wave.innerHTML = `<path d="${wavePath(peaks)}" />`;

    el.append(
      h('header', { class: 'wrap sy-intro' }, heading('sayings', s.title), h('p', { class: 'display-s' }, s.lead)),
      h('ol', { class: 'sy-list', role: 'list' }, items),
      h(
        'div',
        { class: 'sy-chorus' },
        h(
          'div',
          { class: 'sy-stage' },
          h('p', { class: 'sy-chorus__lead caps' }, s.chorusLead),
          h(
            'div',
            { class: 'sy-stack', 'aria-hidden': 'true' },
            s.items.map((it, i) => h('p', { class: 'sy-c display-l', style: `--i:${i}` }, it.phrase)),
          ),
          h('div', { class: 'sy-line', 'aria-hidden': 'true', 'data-line': 'sayings:chorus' }),
          wave,
          dad,
        ),
        h('div', { class: 'sy-done', 'aria-hidden': 'true' }),
      ),
    );
    return el;
  },

  mount({ story }, el) {
    const items = qsa<HTMLElement>('.sy-item', el);
    items.forEach((li) =>
      ScrollTrigger.create({
        trigger: li,
        start: 'top 62%',
        end: 'bottom 38%',
        onToggle: (st) => {
          light(li, st.isActive);
        },
      }),
    );
    onProgress('sayings', (p) => fx.scene('sayings', p));

    const chorus = el.querySelector<HTMLElement>('.sy-chorus')!;
    const lead = el.querySelector<HTMLElement>('.sy-chorus__lead')!;
    const cs = qsa<HTMLElement>('.sy-c', el);
    const line = el.querySelector<HTMLElement>('.sy-line')!;
    const wave = el.querySelector<SVGSVGElement>('.sy-wave')!;
    const dad = el.querySelector<HTMLElement>('.sy-dad')!;

    // Reduced motion: no chorus, DAD's clip with the line and wave at rest.
    if (reduced()) {
      gsap.set([lead, ...cs], { autoAlpha: 0 });
      return;
    }

    // Wave: one scroll proxy (open: unmasked from the middle out, rise: its height) and a separate
    // breath (scroll speed), so the speed tween can never cancel the scroll one.
    const r = { open: 0, rise: 0.06 };
    const b = { v: 1 };
    const paint = () => {
      const side = (50 * (1 - r.open)).toFixed(2);
      gsap.set(wave, { scaleY: r.rise * b.v, clipPath: `inset(0% ${side}% 0% ${side}%)` });
    };
    gsap.set([lead, ...cs, dad], { autoAlpha: 0 });
    gsap.set(line, { scaleX: 0, autoAlpha: 0 });
    paint();

    // The chorus, scrubbed across the pinned stage. Units are the old timer's seconds; the scroll
    // maps them onto the pin. DAD is fully in at 9.6 of 12, and the last stretch holds on him, so
    // he is always there before the stage lets go. `.sy-done` marks that point for the director.
    let sang = false;
    const tl = gsap.timeline({
      defaults: { ease: 'none', immediateRender: false },
      scrollTrigger: {
        trigger: chorus,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 0.4,
        onUpdate: (st) => {
          // The voices are sound, not scrubbable: they start once as the swell begins.
          if (!sang && st.direction > 0 && st.progress > 4.2 / 12 && fx.sound && !fx.jumping) {
            sang = true;
            startChorus();
          }
        },
      },
    });
    tl.to(lead, { autoAlpha: 1, duration: 0.8 }, 0);
    cs.forEach((c, i) => {
      const t = 0.8 + i * 0.55;
      tl.fromTo(c, { autoAlpha: 0 }, { autoAlpha: 0.85, duration: 0.12, repeat: 3, yoyo: true, ease: 'steps(2)' }, t).to(c, { autoAlpha: 0.75, duration: 0.3 }, t + 0.5);
    });
    tl.to(cs, { scale: 1.08, autoAlpha: 0.95, duration: 2.2, ease: 'power1.in' }, 4.2)
      .to(cs, { scaleY: 0.02, autoAlpha: 0, duration: 0.32, ease: 'power4.in' }, 6.5)
      .to(lead, { autoAlpha: 0, duration: 0.2 }, 6.5)
      .fromTo(line, { scaleX: 0.2, autoAlpha: 0 }, { scaleX: 1, autoAlpha: 1, duration: 0.5, ease: 'power3.out' }, 6.78)
      .to(r, { open: 1, duration: 1.4, ease: 'power2.inOut', onUpdate: paint }, 7.8)
      .to(r, { rise: 1, duration: 1.2, ease: 'power2.out', onUpdate: paint }, 8)
      .to(line, { autoAlpha: 0.6, duration: 0.6 }, 7.8)
      .fromTo(dad, { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.9, ease: 'power2.out' }, 8.7)
      .to({}, { duration: 2.4 }, 9.6);

    // Breath: the wave swells a little with scroll speed and settles when the scroll stops.
    const near = ScrollTrigger.create({ trigger: chorus, start: 'top bottom', end: 'bottom top' });
    let rest = 0;
    const breathe = (to: number) => gsap.to(b, { v: to, duration: 0.6, ease: 'power3.out', overwrite: true, onUpdate: paint });
    bus.on('scroll:velocity', ({ v }) => {
      if (!near.isActive || tl.progress() < 0.65) return;
      breathe(1 + Math.min(0.4, Math.abs(v) / 30));
      clearTimeout(rest);
      rest = window.setTimeout(() => breathe(1), 140);
    });

    function startChorus() {
      const els = story.sayings.items
        .map((it) => playable(it.slot)?.audio?.m4a)
        .filter(Boolean)
        .map((src) => new Audio(src!));
      if (!els.length) {
        const st = playable(story.sayings.chorus)?.audio?.m4a;
        if (st) els.push(new Audio(st));
      }
      if (els.length && fx.audio) fx.audio.chorus(els).catch(() => {});
    }
  },

  beats: ({ story }) => [
    ...story.sayings.items.flatMap((_, i) => [{ el: `.sy-item:nth-child(${i + 1})`, dur: 2.6, at: 'center' as const }, { wait: 2.4 }]),
    { el: '.sy-chorus', dur: 3 },
    { el: '.sy-done', dur: 9 },
    { wait: 1 },
    { play: () => dadPlayer, maxWait: 40 },
    { scroll: 1, dur: 3 },
  ],
};
