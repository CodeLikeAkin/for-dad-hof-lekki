/**
 * Null-safe facade over the parallel modules (E2 GL + gold line, E3 audio + player).
 * Scenes only ever talk to `fx`. Every module is optional: if it is missing or fails,
 * the call is a no-op and the DOM/CSS path carries the experience.
 */
import type {
  AudioEngine, CreateAudio, CreateGoldline, CreateStage, Goldline, MediaEntry,
  MountPlayer, PlayerHandle, PlayerOptions, ProbeTier, SfxName, Stage,
} from './contracts';
import { bus, type MediaKind, type Mode, type SceneId, type Tier } from './bus';
import { mountNativePlayer } from './nativePlayer';

type Loader<T> = () => Promise<T>;
const first = <T>(m: Record<string, Loader<T>>): Loader<T> | undefined => Object.values(m)[0];

/* Lazy chunks (resolved at build time; an absent file simply yields no loader). */
const probeMod = first(import.meta.glob<{ probeTier?: ProbeTier; probe?: ProbeTier; default?: ProbeTier }>('../gl/probe.ts'));
const stageMod = first(import.meta.glob<{ createStage?: CreateStage; default?: CreateStage }>('../gl/stage.ts'));
const lineMod = first(import.meta.glob<{ createGoldline?: CreateGoldline; default?: CreateGoldline }>('../gl/goldline.ts'));
const audioMod = first(import.meta.glob<{ createAudio?: CreateAudio; default?: CreateAudio }>('../audio/engine.ts'));
/* The player ships with the app chunk (needed by every scene's DOM). */
const playerMods = import.meta.glob<{ mountPlayer?: MountPlayer; default?: MountPlayer }>('../media/player.ts', { eager: true });
const mountE3 = (() => {
  const m = Object.values(playerMods)[0];
  return m?.mountPlayer ?? m?.default;
})();

class FX {
  mode: Mode = { sound: false, autoplay: false, reducedMotion: false, saveData: false, tier: 0 };
  stage: Stage | null = null;
  goldline: Goldline | null = null;
  audio: AudioEngine | null = null;
  ctx: AudioContext | null = null;
  /** True between nav:jump start and end: scenes must not fire SFX or auto-triggers. */
  jumping = false;
  private players = new Set<PlayerHandle>();

  constructor() {
    bus.on('nav:jump', ({ phase }) => (this.jumping = phase === 'start'));
    bus.on('mode', (m) => (this.mode = m));
    bus.on('gl:tier', ({ tier }) => {
      document.documentElement.dataset.tier = String(tier);
      if (tier !== this.mode.tier) bus.emit('mode', { ...this.mode, tier });
    });
  }

  get sound() {
    return this.mode.sound;
  }

  /* ── audio ── */
  sfx(name: SfxName, opts?: { pan?: number; gain?: number }) {
    if (this.jumping || !this.mode.sound) return;
    try {
      this.audio?.sfx(name, opts);
    } catch (e) {
      console.warn('[fx] sfx', e);
    }
  }
  scene(id: SceneId, p?: number) {
    try {
      this.audio?.scene(id, p);
    } catch (e) {
      console.warn('[fx] scene', e);
    }
  }
  motif(take: 'a' | 'b' | 'resolve') {
    if (this.jumping || !this.mode.sound) return;
    try {
      this.audio?.motif(take);
    } catch {}
  }
  attach(el: HTMLMediaElement, id: string, kind: MediaKind) {
    try {
      this.audio?.attach(el, id, kind);
    } catch {}
  }
  level(): number {
    try {
      return this.audio?.level() ?? 0;
    } catch {
      return 0;
    }
  }

  /* ── media ── */
  player(host: HTMLElement, entry: MediaEntry, opts: PlayerOptions): PlayerHandle {
    const o = { captions: !this.mode.sound || this.mode.autoplay, ...opts };
    let p: PlayerHandle;
    try {
      p = mountE3 ? mountE3(host, entry, o) : mountNativePlayer(host, entry, o);
    } catch (e) {
      console.warn('[fx] player fallback', e);
      p = mountNativePlayer(host, entry, o);
    }
    this.players.add(p);
    return p;
  }
  pauseAll() {
    this.players.forEach((p) => {
      try {
        p.pause();
      } catch {}
    });
  }

  /* ── loaders ── */
  async probe(o: { saveData: boolean; reducedMotion: boolean; force?: Tier }): Promise<Tier> {
    if (!probeMod) return 0;
    try {
      const m = await probeMod();
      const fn = m.probeTier ?? m.probe ?? m.default;
      return fn ? fn(o) : 0;
    } catch (e) {
      console.warn('[fx] probe failed', e);
      return 0;
    }
  }

  async loadStage(canvas: HTMLCanvasElement, tier: Tier): Promise<Stage | null> {
    if (!stageMod || tier === 0) return null;
    try {
      const m = await stageMod();
      const fn = m.createStage ?? m.default;
      if (!fn) return null;
      this.stage = await fn(canvas, bus, tier);
      return this.stage;
    } catch (e) {
      console.warn('[fx] stage failed; CSS fallback', e);
      bus.emit('gl:tier', { tier: 0 });
      return null;
    }
  }

  async loadGoldline(overlay: SVGSVGElement, logo: SVGSVGElement): Promise<Goldline | null> {
    if (!lineMod) return null;
    try {
      const m = await lineMod();
      const fn = m.createGoldline ?? m.default;
      if (!fn) return null;
      this.goldline = fn(overlay, logo, bus);
      return this.goldline;
    } catch (e) {
      console.warn('[fx] goldline failed', e);
      return null;
    }
  }

  async loadAudio(ctx: AudioContext | null): Promise<AudioEngine | null> {
    if (this.audio) return this.audio;
    if (!audioMod || !ctx) return null;
    try {
      const m = await audioMod();
      const fn = m.createAudio ?? m.default;
      if (!fn) return null;
      this.ctx = ctx;
      this.audio = fn(bus, ctx);
      return this.audio;
    } catch (e) {
      console.warn('[fx] audio failed', e);
      return null;
    }
  }
}

export const fx = new FX();
