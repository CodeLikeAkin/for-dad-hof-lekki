/**
 * "Walk me through": a lean-back autoplay that walks the whole story like a film.
 * Each scene contributes beats (scroll / element / play / wait / call). Any real input
 * pauses the walk; an accidental tap resumes on its own after 8 s; a real scroll waits
 * for "Continue walking".
 */
import { bus, SCENE_ORDER, type SceneId } from './bus';
import { fx } from './fx';
import type { PlayerHandle } from './contracts';
import { scrollToY, yFor, scrollY_, haltScroll, currentScene, sceneEl, hasScene } from './scroll';
import type { Beat, Ctx, SceneModule } from '../scenes/kit';

type State = 'idle' | 'walking' | 'paused' | 'done';
interface Item {
  scene: SceneId;
  beat: Beat;
}

export interface Director {
  start(): void;
  pause(kind?: 'user' | 'accidental' | 'blocked'): void;
  resume(): void;
  readonly state: State;
  readonly blocked: boolean;
}

export function createDirector(scenes: SceneModule[], ctx: Ctx): Director {
  let state: State = 'idle';
  let token = 0;
  let items: Item[] = [];
  let index = 0;
  let resumeTimer = 0;
  let blocked = false;
  let wake: { release(): Promise<void> } | null = null;

  const set = (s: State) => {
    state = s;
    document.documentElement.dataset.director = s;
    bus.emit('director', { state: s });
    if (s === 'walking') lockWake();
    else releaseWake();
  };

  const build = () => {
    items = scenes.filter((s) => hasScene(s.id)).flatMap((s) => s.beats(ctx).map((beat) => ({ scene: s.id, beat })));
  };

  const sleep = (ms: number, t: number) =>
    new Promise<boolean>((r) => {
      const start = performance.now();
      const tick = () => {
        if (t !== token) return r(false);
        if (performance.now() - start >= ms) return r(true);
        setTimeout(tick, 100);
      };
      tick();
    });

  const elY = (scene: SceneId, sel: string, at: 'top' | 'center' = 'top') => {
    const root = sceneEl(scene);
    const el = root?.querySelector<HTMLElement>(sel) ?? (root?.parentElement?.querySelector<HTMLElement>(sel) || null);
    if (!el) return null;
    const r = el.getBoundingClientRect();
    const y = r.top + scrollY_();
    return at === 'center' ? y - Math.max(0, (innerHeight - r.height) / 2) : y - innerHeight * 0.06;
  };

  const targetY = (it: Item): number | null => {
    const b = it.beat;
    if ('scroll' in b) return yFor(it.scene, b.scroll);
    if ('el' in b) return elY(it.scene, b.el, b.at);
    return null;
  };

  async function playAndWait(p: PlayerHandle | null | undefined, maxWait: number, t: number) {
    if (!p) return;
    try {
      await p.play();
    } catch (e) {
      if ((e as DOMException)?.name === 'NotAllowedError') {
        pause('blocked');
        return;
      }
      return; // could not play: move on
    }
    const el = p.el;
    const deadline = performance.now() + maxWait * 1000;
    if (!el) {
      // YouTube: wait for it to start within 6 s, then for its end.
      let started = false;
      let ended = false;
      const offA = bus.on('media:play', () => (started = true));
      const offB = bus.on('media:end', () => (ended = true));
      const startBy = performance.now() + 6000;
      while (t === token && !ended && performance.now() < deadline) {
        if (!started && performance.now() > startBy) break;
        await sleep(250, t);
      }
      offA();
      offB();
      return;
    }
    await new Promise<void>((r) => {
      const done = () => {
        clearInterval(iv);
        el.removeEventListener('ended', done);
        r();
      };
      el.addEventListener('ended', done);
      const iv = window.setInterval(() => {
        if (t !== token || performance.now() > deadline || (el.paused && el.currentTime > 0 && !el.ended && state !== 'walking')) done();
      }, 250);
    });
  }

  async function run() {
    const t = ++token;
    set('walking');
    while (index < items.length && t === token) {
      const it = items[index];
      const b = it.beat;
      if ('scroll' in b || 'el' in b) {
        const y = targetY(it);
        if (y != null) await scrollToY(y, { duration: b.dur });
      } else if ('wait' in b) {
        await sleep(b.wait * 1000, t);
      } else if ('play' in b) {
        await playAndWait(b.play(), b.maxWait ?? 120, t);
      } else if ('call' in b) {
        try {
          await b.call();
        } catch {}
      }
      if (t !== token) return;
      index++;
    }
    if (t === token) set('done');
  }

  function pause(kind: 'user' | 'accidental' | 'blocked' = 'user') {
    if (state !== 'walking') return;
    token++;
    haltScroll();
    blocked = kind === 'blocked';
    set('paused');
    clearTimeout(resumeTimer);
    if (kind === 'accidental') resumeTimer = window.setTimeout(() => state === 'paused' && resume(), 8000);
  }

  function resume() {
    clearTimeout(resumeTimer);
    if (state === 'walking') return;
    blocked = false;
    build();
    // continue from the current scene, skipping moves we are already past
    const cur = currentScene() ?? SCENE_ORDER[1];
    const ci = SCENE_ORDER.indexOf(cur);
    let i = items.findIndex((x) => SCENE_ORDER.indexOf(x.scene) >= ci);
    if (i < 0) i = items.length;
    const y = scrollY_();
    for (let k = i; k < items.length && items[k].scene === cur; k++) {
      const ty = targetY(items[k]);
      if (ty != null && ty <= y + 4) i = k + 1;
    }
    index = i;
    run();
  }

  function start() {
    build();
    index = 0;
    run();
  }

  /* ── input: any real interaction pauses ── */
  let tx = 0;
  let ty = 0;
  let moved = false;
  const inChrome = (e: Event) => !!(e.target as Element)?.closest?.('.dir-pill, .chrome-sound');
  addEventListener('wheel', (e) => !inChrome(e) && pause('user'), { passive: true });
  addEventListener(
    'touchstart',
    (e) => {
      tx = e.touches[0].clientX;
      ty = e.touches[0].clientY;
      moved = false;
    },
    { passive: true },
  );
  addEventListener(
    'touchmove',
    (e) => {
      if (moved) return;
      if (Math.hypot(e.touches[0].clientX - tx, e.touches[0].clientY - ty) > 10) {
        moved = true;
        pause('user');
      }
    },
    { passive: true },
  );
  addEventListener('pointerup', (e) => {
    if (inChrome(e) || moved || state !== 'walking') return;
    const interactive = (e.target as Element)?.closest?.('button, a, input, video, audio, iframe, [role="button"], summary');
    pause(interactive ? 'user' : 'accidental');
  });
  addEventListener('keydown', (e) => !inChrome(e) && pause('user'));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause('user');
    else if (state === 'walking') lockWake();
  });

  async function lockWake() {
    try {
      const nav = navigator as Navigator & { wakeLock?: { request(t: 'screen'): Promise<{ release(): Promise<void> }> } };
      if (!wake && nav.wakeLock) wake = await nav.wakeLock.request('screen');
    } catch {}
  }
  function releaseWake() {
    wake?.release().catch(() => {});
    wake = null;
  }

  void fx;
  return {
    start,
    pause,
    resume,
    get state() {
      return state;
    },
    get blocked() {
      return blocked;
    },
  };
}
