/**
 * 6 — The Doors: The Film. The corridor ends at tall doors (the shared door set, doors.ts). Scroll
 * cracks them, swings them open and walks you through the doorway; the film screen waits in the
 * room behind and grows to fill the frame (FEEDBACK 1 and 2). The screen's resting size is fixed,
 * so the gold line can pass (its transform is lifted while the line measures: data-line-pose).
 */
import { fx } from '../core/fx';
import { h } from '../core/dom';
import { playable, picture } from '../core/assets';
import type { PlayerHandle } from '../core/contracts';
import { section, heading, onProgress, crossing, onMedia, type SceneModule } from './kit';
import { createDoors, type Doors } from './doors';

let cut: PlayerHandle | null = null;
let doors: Doors | null = null;
/** Scene progress where the walk-through ends and the film holds. */
const DOOR_END = 0.75;

export const film: SceneModule = {
  id: 'film',
  title: 'Through the doors',
  layout: 'sticky',
  available: () => true,

  build({ story }) {
    const s = story.film;
    const el = section('film', s.title, 'sticky', [2, 2]);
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

    const screen = h(
      'div',
      { class: 'fl-screen' },
      h('header', { class: 'fl-head' }, heading('film', s.title), h('p', { class: 'display-s' }, s.lead)),
      host,
      fullBtn,
      fullHost,
    );
    doors = createDoors({ end: 'room', slot: screen });
    el.append(h('div', { class: 'stage' }, h('div', { class: 'fl-theatre' }, doors.el)));
    return el;
  },

  mount() {
    const creak = crossing(0.02 * DOOR_END, () => fx.sfx('door'));
    const toD = (p: number) => Math.min(1, p / DOOR_END);
    if (import.meta.env.DEV) ((window as unknown as { __doorsQA?: Record<string, (d: number) => number> }).__doorsQA ??= {}).film = (d) => d * DOOR_END;
    doors?.set(0);
    onProgress('film', (p) => {
      doors?.set(toD(p));
      creak(p);
      fx.scene('film', p);
    });
  },

  beats: () => [{ scroll: 0.82, dur: 6 }, { wait: 1 }, { play: () => cut, maxWait: 240 }, { scroll: 1, dur: 2 }],
};
