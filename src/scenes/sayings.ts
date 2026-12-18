/**
 * 3 — The Things You Always Say. Six phrases, each alone; then the Chorus: all six
 * overlap and swell, cut to silence, the type collapses into a line — and DAD says it himself.
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';
import { fx } from '../core/fx';
import { h, qsa } from '../core/dom';
import { playable } from '../core/assets';
import type { PlayerHandle } from '../core/contracts';
import { section, heading, light, onProgress, reduced, onMedia, type SceneModule } from './kit';

gsap.registerPlugin(DrawSVGPlugin);

let dadPlayer: PlayerHandle | null = null;
let chorusDone: Promise<void> = Promise.resolve();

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
        e ? host : h('p', { class: 'sy-soon caps-s' }, 'Recording arrives soon'),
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
          if (st.isActive) fx.goldline?.setMode('underline', li.querySelector('.sy-phrase'));
          else if (!el.querySelector('.sy-item[data-lit]')) fx.goldline?.setMode('hidden', null);
        },
      }),
    );
    // The chorus has its own gold (the waveform): the line rests while it is on screen, so it
    // never crosses DAD's video or the heading. It comes back on the next lit phrase.
    ScrollTrigger.create({
      trigger: el.querySelector('.sy-chorus'),
      start: 'top 60%',
      end: 'bottom 40%',
      onToggle: (st) => st.isActive && fx.goldline?.setMode('hidden', null),
    });
    onProgress('sayings', (p) => fx.scene('sayings', p));

    const chorus = el.querySelector<HTMLElement>('.sy-chorus')!;
    const cs = qsa<HTMLElement>('.sy-c', el);
    const q = gsap.utils.selector(el);
    let tl: gsap.core.Timeline | null = null;

    const endState = () => {
      gsap.set(q('.sy-chorus__lead'), { autoAlpha: 1 });
      gsap.set(cs, { autoAlpha: 0 });
      gsap.set(q('.sy-line'), { scaleX: 1, autoAlpha: 0.6 });
      gsap.set(q('.sy-wave path'), { drawSVG: '100%' });
      gsap.set(q('.sy-wave'), { autoAlpha: 1 });
      gsap.set(q('.sy-dad'), { autoAlpha: 1, y: 0 });
    };
    const reset = () => {
      gsap.set(q('.sy-chorus__lead, .sy-dad, .sy-wave'), { autoAlpha: 0 });
      gsap.set(cs, { autoAlpha: 0, scale: 1, scaleY: 1 });
      gsap.set(q('.sy-line'), { scaleX: 0, autoAlpha: 0 });
      gsap.set(q('.sy-wave path'), { drawSVG: '0%' });
    };
    reset();

    const run = () => {
      tl?.kill();
      if (fx.jumping || reduced()) {
        endState();
        return;
      }
      reset();
      const sound = fx.sound && !!fx.audio;
      tl = gsap.timeline();
      tl.to(q('.sy-chorus__lead'), { autoAlpha: 1, duration: 0.8 }, 0);
      cs.forEach((c, i) => {
        const t = 0.8 + i * 0.55;
        tl!.fromTo(c, { autoAlpha: 0 }, { autoAlpha: 0.85, duration: 0.12, repeat: 3, yoyo: true, ease: 'steps(2)' }, t).to(c, { autoAlpha: 0.75, duration: 0.3 }, t + 0.5);
      });
      tl.to(cs, { scale: 1.08, autoAlpha: 0.95, duration: 2.2, ease: 'power1.in' }, 4.2);
      tl.addLabel('cut', 6.5);
      if (sound) {
        tl.addPause('cut');
        startChorus().then(() => tl?.play());
        setTimeout(() => tl?.paused() && tl.play(), 9000);
      }
      tl.to(cs, { scaleY: 0.02, autoAlpha: 0, duration: 0.32, ease: 'power4.in' }, 'cut')
        .to(q('.sy-chorus__lead'), { autoAlpha: 0, duration: 0.2 }, 'cut')
        .fromTo(q('.sy-line'), { scaleX: 0.2, autoAlpha: 1 }, { scaleX: 1, duration: 0.5, ease: 'power3.out' }, 'cut+=0.28')
        .set(q('.sy-wave'), { autoAlpha: 1 }, 'cut+=1.3')
        .fromTo(q('.sy-wave path'), { drawSVG: '50% 50%' }, { drawSVG: '0% 100%', duration: 1.4, ease: 'power2.inOut' }, 'cut+=1.3')
        .to(q('.sy-line'), { autoAlpha: 0.3, duration: 0.6 }, 'cut+=1.3')
        .fromTo(q('.sy-dad'), { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.9, ease: 'power2.out' }, 'cut+=2.2');
    };

    function startChorus(): Promise<void> {
      const els = story.sayings.items
        .map((it) => playable(it.slot)?.audio?.m4a)
        .filter(Boolean)
        .map((src) => new Audio(src!));
      if (!els.length) {
        const st = playable(story.sayings.chorus)?.audio?.m4a;
        if (st) els.push(new Audio(st));
      }
      if (!els.length || !fx.audio) return new Promise((r) => setTimeout(r, 400));
      chorusDone = fx.audio.chorus(els).catch(() => {});
      return chorusDone;
    }

    ScrollTrigger.create({
      trigger: chorus,
      start: 'top 20%',
      end: 'bottom 30%',
      onEnter: run,
      onEnterBack: endState,
      onLeave: () => {
        tl?.progress(1);
        endState();
      },
    });
  },

  beats: ({ story }) => [
    ...story.sayings.items.flatMap((_, i) => [{ el: `.sy-item:nth-child(${i + 1})`, dur: 2.6, at: 'center' as const }, { wait: 2.4 }]),
    { el: '.sy-chorus', dur: 3 },
    { wait: 11 },
    { play: () => dadPlayer, maxWait: 40 },
    { scroll: 1, dur: 3 },
  ],
};
