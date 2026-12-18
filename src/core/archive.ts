/**
 * "See everything": the plain, accessible view of every item, grouped in walking order.
 * Native media controls only. Works with no WebGL, no audio engine, no animation.
 */
import type { Story } from '../content/types';
import type { MediaEntry } from './contracts';
import { h } from './dom';
import { entry, picture } from './assets';
import { getLenis } from './scroll';

let root: HTMLElement | null = null;

function nativeMedia(e: MediaEntry | undefined, title: string): HTMLElement | null {
  if (!e) return h('p', { class: 'ar-soon caps-s' }, 'Arrives soon');
  if (e.kind === 'video' && e.video) {
    const v = h('video', { controls: true, preload: 'none', playsinline: true, poster: e.video.poster, class: 'ar-video' });
    v.append(h('source', { src: e.video.p720, type: 'video/mp4' }));
    if (e.captions) v.append(h('track', { kind: 'captions', src: e.captions, srclang: 'en', label: 'English' }));
    return v;
  }
  if (e.kind === 'audio' && e.audio) {
    const a = h('audio', { controls: true, preload: 'none', class: 'ar-audio' });
    a.append(h('source', { src: e.audio.m4a, type: 'audio/mp4' }));
    if (e.audio.webm) a.append(h('source', { src: e.audio.webm, type: 'audio/webm' }));
    return a;
  }
  if (e.kind === 'youtube' && e.youtube) {
    const y = e.youtube;
    const box = h('div', { class: 'ar-yt' });
    const btn = h('button', { type: 'button', class: 'btn btn--ghost' }, `Load the video: ${title}`);
    btn.addEventListener('click', () => {
      const q = new URLSearchParams({ autoplay: '1', rel: '0', cc_load_policy: '1' });
      if (y.start) q.set('start', String(Math.floor(y.start)));
      if (y.end) q.set('end', String(Math.floor(y.end)));
      box.replaceChildren(
        h('iframe', { src: `https://www.youtube-nocookie.com/embed/${y.id}?${q}`, title, allow: 'autoplay; encrypted-media; fullscreen', allowfullscreen: true }),
      );
    });
    box.append(btn);
    return box;
  }
  if (e.kind === 'image') return null;
  return null;
}

function item(title: string, people: string | null, slot: string | undefined, extra?: HTMLElement | null) {
  const e = entry(slot);
  return h(
    'li',
    { class: 'ar-item', 'data-status': e?.status ?? 'placeholder' },
    h('h3', { class: 'ar-title' }, title),
    people ? h('p', { class: 'caps-s' }, people) : null,
    e?.kind === 'image' ? picture(slot, { alt: title, sizes: '(min-width: 800px) 40vw, 90vw' }) : nativeMedia(e, title),
    extra ?? null,
  );
}

function group(title: string, items: HTMLElement[], lead?: string) {
  return h('section', { class: 'ar-group' }, h('h2', { class: 'display-m' }, title), lead ? h('p', { class: 'body-l' }, lead) : null, h('ul', { class: 'ar-list', role: 'list' }, items));
}

function render(s: Story) {
  return h(
    'main',
    // Its own scroller (fixed, native overflow). data-lenis-prevent lets wheel and touch
    // through while Lenis is stopped, and the story keeps its scroll position underneath.
    { id: 'archive', class: 'archive', tabindex: '-1', 'aria-labelledby': 'archive-h', 'data-lenis-prevent': '' },
    h(
      'header',
      { class: 'ar-head' },
      h('p', { class: 'caps' }, 'For DAD, from Heritage of Faith, Lekki'),
      h('h1', { id: 'archive-h', class: 'display-l' }, 'Everything, in one place'),
      h('button', { type: 'button', class: 'btn btn--primary ar-back' }, 'Back to the walk'),
    ),
    group('The walkway', s.walkway.stations.map((st, i) => item(st.caption, null, st.slot, h('p', { class: 'sr-only' }, `Photograph ${i + 1}. ${st.alt}`))), s.walkway.lead),
    group(
      s.sayings.title,
      [
        ...s.sayings.items.map((it) => item(`“${it.phrase}”`, it.person.name, it.slot)),
        item('And then, you', 'DAD', s.sayings.dad),
      ],
      s.sayings.lead,
    ),
    group(s.lamps.title, s.lamps.items.map((it) => item(it.title, it.people.map((p) => p.name).join(', '), it.slot)), s.lamps.lead),
    group(
      s.witnesses.title,
      [...s.witnesses.items.map((w) => item(w.people.map((p) => p.name).join(', '), w.note ?? null, w.slot)), item(s.witnesses.kids.title, null, s.witnesses.kids.slot)],
      s.witnesses.lead,
    ),
    group('The film', [item('The film (short)', null, s.film.cut3), item('The full film', null, s.film.full)]),
    group(s.father.title, [item(`${s.father.by.role ?? ''} by ${s.father.by.name}`, null, s.father.voice, s.father.lines.length ? h('div', { class: 'body-l' }, s.father.lines.map((l) => h('p', null, l.text))) : null)]),
    group('The song', [item(s.song.title, s.song.by, s.song.audio)]),
    group(
      'The letters',
      s.table.letters.map((l, i) =>
        h('li', { class: 'ar-item ar-letter', 'data-status': l.status }, h('h3', { class: 'ar-title' }, `Letter ${i + 1}, from ${l.writer.name}`), h('blockquote', { class: 'body-l' }, h('p', null, l.text))),
      ),
      s.table.lettersLead,
    ),
    group('The table', s.table.gifts.map((g) => item(g.label, null, g.slot))),
    group('The shout-out', [item('Happy birthday, DAD', 'Your children in Lekki', s.turn.video)]),
    group(s.prayer.title, [item(s.prayer.title, 'DAD', s.prayer.voice, entry(s.prayer.voice) ? null : h('p', { class: 'body-l' }, s.prayer.fallback)), item('Closing', 'Pastor Dan Kalu', s.prayer.closing)]),
    h(
      'section',
      { class: 'ar-group' },
      h('h2', { class: 'display-m' }, 'With love from'),
      h('dl', { class: 'credits' }, s.heritage.credits.flatMap((c) => [h('dt', { class: 'caps' }, c.role), h('dd', { class: 'body-l' }, c.names.join(' · '))])),
      h('p', { class: 'body-l' }, `${s.heritage.line} ${s.heritage.from}`),
      h('p', { class: 'body-l' }, s.heritage.mum.line),
    ),
  );
}

let restore: (() => void) | null = null;

export function openArchive(s: Story, onClose?: () => void) {
  if (!root) {
    root = render(s);
    root.querySelector('.ar-back')!.addEventListener('click', () => closeArchive(onClose));
    document.body.append(root);
  }
  // Put things back as they were on close: behind the gate, scroll stays locked and the story inert.
  if (!document.documentElement.classList.contains('is-archive')) {
    const lenis = getLenis();
    const behind = Array.from(document.querySelectorAll<HTMLElement>('#story, #chrome, #gate'));
    const inert = behind.map((e) => e.inert);
    const stopped = !!lenis?.isStopped;
    restore = () => {
      behind.forEach((e, i) => (e.inert = inert[i]));
      if (!stopped) lenis?.start();
    };
    lenis?.stop();
    behind.forEach((e) => (e.inert = true));
  }
  document.documentElement.classList.add('is-archive');
  root.hidden = false;
  root.scrollTop = 0;
  if (location.hash !== '#archive') history.pushState(null, '', '#archive');
  root.focus();
}

export function closeArchive(onClose?: () => void) {
  if (!root) return;
  root.querySelectorAll('video, audio').forEach((m) => (m as HTMLMediaElement).pause());
  root.hidden = true;
  document.documentElement.classList.remove('is-archive');
  restore?.();
  restore = null;
  history.replaceState(null, '', location.pathname);
  onClose?.();
}

export const archiveOpen = () => !!root && !root.hidden;
