/** Shared scene plumbing: the module shape, section scaffolding and small helpers. */
import type { gsap as GSAP } from 'gsap';
import type { PlayerHandle } from '../core/contracts';
import type { SceneId } from '../core/bus';
import { bus } from '../core/bus';
import type { SceneLayout } from '../core/scroll';
import type { Story } from '../content/types';
import { h } from '../core/dom';

export interface Ctx {
  story: Story;
  /** Global gsap.matchMedia: scenes add their own conditions inside mount(). */
  mm: ReturnType<typeof GSAP.matchMedia>;
}

export type Beat =
  | { scroll: number; dur: number }
  /** Scroll so the element (selector inside the scene) sits at the top (or centre) of the viewport. */
  | { el: string; dur: number; at?: 'top' | 'center' }
  | { play: () => PlayerHandle | null | undefined; maxWait?: number }
  | { wait: number }
  | { call: () => void | Promise<void> };

export interface SceneModule {
  id: SceneId;
  title: string;
  layout: SceneLayout;
  /** False → not built, absent from the chapters list and the director. */
  available(s: Story): boolean;
  build(ctx: Ctx): HTMLElement;
  /** Timelines and listeners; runs once after every scene is in the DOM. */
  mount(ctx: Ctx, el: HTMLElement): void;
  /** "Walk me through" script for this scene. */
  beats(ctx: Ctx): Beat[];
}

/** media queries shared by every scene (keep in sync with styles/tokens.css). */
export const MQ = {
  corridor: '(min-width: 1024px) and (orientation: landscape)',
  stack: 'not all and (min-width: 1024px) and (orientation: landscape)',
  rm: '(prefers-reduced-motion: reduce)',
  motion: '(prefers-reduced-motion: no-preference)',
  fine: '(hover: hover) and (pointer: fine)',
};

export const isCorridor = () => matchMedia(MQ.corridor).matches;
export const reduced = () => document.documentElement.dataset.rm === '1';

/** <section> scaffold. len = sticky length in viewports beyond the first (phone / desktop). */
export function section(id: SceneId, _title: string, layout: SceneLayout, len: [number, number] = [0, 0]) {
  const el = h('section', {
    id,
    class: `scene scene--${layout} s-${id}`,
    'data-scene': id,
    'aria-labelledby': `${id}-h`,
    style: layout === 'sticky' ? `--len-m:${len[0]};--len-d:${len[1]}` : null,
  });
  return el;
}

export function heading(id: SceneId, text: string, cls = 'eyebrow', level: 'h2' | 'h3' = 'h2') {
  return h(level, { id: `${id}-h`, class: cls }, text);
}

export function verse(v: { text: string; ref: string }, cls = '') {
  return h(
    'blockquote',
    { class: `verse ${cls}`.trim() },
    h('p', null, `“${v.text}”`),
    h('cite', null, v.ref),
  );
}

/** Mark an element lit (once) and send a mote of light to the pool from its centre. */
const litOnce = new WeakSet<Element>();
export function light(el: Element, on = true) {
  (el as HTMLElement).toggleAttribute('data-lit', on);
  if (!on || litOnce.has(el)) return;
  litOnce.add(el);
  const r = el.getBoundingClientRect();
  bus.emit('light:gather', { x: r.left + r.width / 2, y: r.top + r.height / 2 });
}

/** Fire fn once each time p crosses `at` going forward (re-arms when p drops below `rearm`). */
export function crossing(at: number, fn: () => void, rearm = at - 0.08) {
  let armed = true;
  return (p: number) => {
    if (armed && p >= at) {
      armed = false;
      fn();
    } else if (!armed && p < rearm) armed = true;
  };
}

/** Progress subscription for one scene. */
export function onProgress(id: SceneId, fn: (p: number) => void) {
  return bus.on('scene:progress', (e) => e.id === id && fn(e.p));
}

/** Subscribe to one player's lifecycle by id (E3's element is only borrowed at play time). */
export function onMedia(id: string, h: { play?: () => void; pause?: () => void; end?: () => void }) {
  const offs = [
    bus.on('media:play', (e) => e.id === id && h.play?.()),
    bus.on('media:pause', (e) => e.id === id && h.pause?.()),
    bus.on('media:end', (e) => e.id === id && h.end?.()),
  ];
  return () => offs.forEach((o) => o());
}
