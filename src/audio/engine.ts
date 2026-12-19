/**
 * Web Audio engine (E3). Spec: docs/eng-E3-audio-media.md §1–2.
 *
 * Graph: music ─ lowpass ─┐
 *        ambience ────────┼─ duck gains ─ master ─ limiter ─ destination
 *        sfx ─────────────┤                 └─ analyser (music + voice) → level()
 *        voice ───────────┘
 *
 * - Ambience beds: short seamless loops, decoded AudioBuffers (gapless).
 * - One site song (SITE_SONG) runs under every scene after the gate and carries on across them.
 *   Streamed through two pooled <audio> → MediaElementSource; near its end the other element
 *   starts it again from the top with a crossfade, so it loops without a seam.
 * - Scenes only set its level (BedSpec.level) and their own room sound (ambience).
 * - The piano motif never overlaps the song (it dips while the motif plays).
 * - The Joyful Sounds song and the prayer recording pause the site song (not just mute it);
 *   when they stop, it fades back in from where it paused.
 * - Ducking is keyed by media id (idempotent): voice/video → music −15 dB, ambience −9 dB;
 *   song/prayer → every other bus silent.
 */
import type { AudioEngine, CreateAudio, SfxName } from '../core/contracts';
import type { Bus, MediaKind, SceneId } from '../core/bus';
import { media, sfxSprite } from '../media/manifest.generated';
import { borrow } from '../media/pool';
import { setEngine } from '../media/registry';

type BedSpec = { ambience?: string; organ?: boolean; xfade?: number; /** site song level, 0..1 (default 1) */ level?: number };

/** The one song under the whole site (owner, FEEDBACK 12). Stand-in until the final track arrives. */
const SITE_SONG = 'walkway.music';
const LOOP_XF = 4; // seconds of crossfade when the song starts again from the top

const BEDS: Partial<Record<SceneId, BedSpec>> = {
  gate: { level: 0 },
  thisway: { ambience: 'thisway.ambience', xfade: 3 },
  walkway: { xfade: 4 },
  sayings: { ambience: 'sayings.roomtone', xfade: 1.2 },
  lamps: { xfade: 2.5 },
  witnesses: { xfade: 2.5 },
  film: { xfade: 1.5 },
  father: { ambience: 'father.drone', xfade: 2.5 },
  song: { xfade: 1.5 },
  table: { ambience: 'table.murmur', xfade: 2.5 },
  turn: { xfade: 2.5 },
  prayer: { organ: true, xfade: 3, level: 0.4 }, // quieter, the organ pad stays (owner's pick, 2026-12-18)
  heritage: { ambience: 'heritage.birds', xfade: 3 },
};

const BUS_GAIN = { music: 1, ambience: 0.5, sfx: 0.4, voice: 1 } as const; // 0, −6, −8, 0 dB
const DUCK_VOICE = { music: 0.178, ambience: 0.355 }; // −15 dB, −9 dB
const ATTACK_TAU = 0.133; // ≈400 ms to settle
const RELEASE_TAU = 0.4; // ≈1.2 s
const db = (d: number) => 10 ** (d / 20);

const canM4a = (() => {
  try {
    return !!document.createElement('audio').canPlayType('audio/mp4; codecs="mp4a.40.2"');
  } catch {
    return true;
  }
})();
const pick = (a?: { m4a: string; webm?: string }) => (a ? (canM4a || !a.webm ? a.m4a : a.webm) : undefined);

/** Equal-power fade curves. */
function curve(from: number, to: number, n = 64): Float32Array {
  const c = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    // fade in: sin, fade out: cos, scaled between from and to
    const k = to > from ? Math.sin((t * Math.PI) / 2) : Math.cos((t * Math.PI) / 2);
    c[i] = to > from ? from + (to - from) * k : to + (from - to) * k;
  }
  return c;
}

class Engine implements AudioEngine {
  private master: GainNode;
  private limiter: DynamicsCompressorNode;
  private analyser: AnalyserNode;
  private bus: Record<'music' | 'ambience' | 'sfx' | 'voice', GainNode>;
  private duck: Record<'music' | 'ambience' | 'sfx', GainNode>;
  private lowpass: BiquadFilterNode;
  private motifGain: GainNode;
  private enabled = false;
  private hidden = false;
  private jumping = false;
  private current: SceneId | null = null;

  private buffers = new Map<string, Promise<AudioBuffer | null>>();
  private ambience: { slot: string; src: AudioBufferSourceNode; gain: GainNode } | null = null;
  private musicEls: { el: HTMLAudioElement; gain: GainNode; slot: string | null }[] = [];
  private musicActive = -1;
  private songLevel = 1;
  private soloPauseTimer = 0;
  private organ: { oscs: OscillatorNode[]; gain: GainNode } | null = null;

  private sources = new WeakMap<HTMLMediaElement, MediaElementAudioSourceNode>();
  private active = new Map<string, MediaKind>();
  private releaseTimer = 0;
  private suspendTimer = 0;
  private sprite: Promise<AudioBuffer | null> | null = null;
  private levelValue = 0;
  private levelT = 0;
  private timeBuf: Float32Array<ArrayBuffer>;
  private offs: (() => void)[] = [];

  constructor(events: Bus, private ctx: AudioContext) {
    const c = ctx;
    this.master = c.createGain();
    this.master.gain.value = 0;
    this.limiter = c.createDynamicsCompressor();
    this.limiter.threshold.value = -3;
    this.limiter.knee.value = 0;
    this.limiter.ratio.value = 20;
    this.limiter.attack.value = 0.003;
    this.limiter.release.value = 0.25;
    this.analyser = c.createAnalyser();
    this.analyser.fftSize = 1024;
    this.timeBuf = new Float32Array(this.analyser.fftSize);
    this.master.connect(this.limiter).connect(c.destination);
    // Older WebKit only runs an analyser that is pulled by the destination.
    const sink = c.createGain();
    sink.gain.value = 0;
    this.analyser.connect(sink).connect(c.destination);

    const g = (v: number) => {
      const n = c.createGain();
      n.gain.value = v;
      return n;
    };
    this.bus = { music: g(0), ambience: g(0), sfx: g(0), voice: g(BUS_GAIN.voice) };
    this.duck = { music: g(1), ambience: g(1), sfx: g(1) };
    this.lowpass = c.createBiquadFilter();
    this.lowpass.type = 'lowpass';
    this.lowpass.frequency.value = 20000;
    this.lowpass.Q.value = 0.5;
    this.motifGain = g(1);

    this.bus.music.connect(this.lowpass).connect(this.duck.music).connect(this.master);
    this.motifGain.connect(this.duck.music);
    this.bus.ambience.connect(this.duck.ambience).connect(this.master);
    this.bus.sfx.connect(this.duck.sfx).connect(this.master);
    this.bus.voice.connect(this.master);
    this.duck.music.connect(this.analyser);
    this.bus.voice.connect(this.analyser);

    for (let i = 0; i < 2; i++) {
      const el = borrow('audio');
      el.preload = 'auto';
      el.crossOrigin = null;
      const src = c.createMediaElementSource(el);
      const gain = g(0);
      src.connect(gain).connect(this.bus.music);
      const m = { el, gain, slot: null as string | null };
      this.musicEls.push(m);
      el.addEventListener('timeupdate', () => this.watchLoop(m));
      el.addEventListener('ended', () => {
        // safety net if the crossfade was missed (tab was hidden): start again from the top
        if (m.slot && this.musicEls[this.musicActive] === m) {
          el.currentTime = 0;
          if (this.canPlaySong()) el.play().catch(() => {});
        }
      });
    }

    this.offs.push(
      events.on('media:play', ({ id, kind }) => this.setActive(id, kind)),
      events.on('media:pause', ({ id }) => this.clearActive(id)),
      events.on('media:end', ({ id }) => this.clearActive(id)),
      events.on('nav:jump', ({ phase }) => {
        this.jumping = phase === 'start';
        this.ramp(this.duck.sfx.gain, this.jumping ? 0 : this.duckTargets().sfx, 0.05);
      }),
      events.on('scene:near', ({ id }) => this.preload(id)),
      events.on('sound', ({ on }) => this.setEnabled(on)),
    );
    const vis = () => this.onVisibility();
    document.addEventListener('visibilitychange', vis);
    this.offs.push(() => document.removeEventListener('visibilitychange', vis));
    const onState = () => {
      if ((c.state as string) === 'interrupted' || (c.state === 'suspended' && this.wantsRunning())) {
        const resume = () => {
          if (this.wantsRunning()) c.resume().catch(() => {});
        };
        window.addEventListener('pointerdown', resume, { once: true, capture: true });
      }
    };
    c.addEventListener('statechange', onState);
    this.offs.push(() => c.removeEventListener('statechange', onState));
    setEngine(this);
    if (import.meta.env.DEV) (window as unknown as { __audioQA?: () => unknown }).__audioQA = () => ({
      scene: this.current,
      enabled: this.enabled,
      active: this.musicActive,
      solo: this.soloActive(),
      level: this.songLevel,
      els: this.musicEls.map((m) => ({ slot: m.slot, src: m.el.src.split('/').pop(), t: +m.el.currentTime.toFixed(1), paused: m.el.paused, gain: +m.gain.gain.value.toFixed(2) })),
      duck: +this.duck.music.gain.value.toFixed(2),
    });
    if (import.meta.env.DEV) (window as unknown as { __audioSeekEnd?: (s: number) => void }).__audioSeekEnd = (sec) => {
      const m = this.musicEls[this.musicActive];
      if (m) m.el.currentTime = m.el.duration - sec;
    };
  }

  /* ───────────── state ───────────── */

  private wantsRunning() {
    return !this.hidden && (this.enabled || this.active.size > 0);
  }

  private ramp(p: AudioParam, v: number, tau: number) {
    const t = this.ctx.currentTime;
    p.cancelScheduledValues(t);
    p.setValueAtTime(p.value, t);
    p.setTargetAtTime(v, t, tau);
  }

  private wake() {
    clearTimeout(this.suspendTimer);
    if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
  }

  private sleepSoon() {
    clearTimeout(this.suspendTimer);
    this.suspendTimer = window.setTimeout(() => {
      if (!this.wantsRunning()) this.ctx.suspend().catch(() => {});
    }, 1200);
  }

  setEnabled(on: boolean): void {
    this.enabled = on;
    if (on) {
      this.wake();
      this.ramp(this.master.gain, 0.9, 0.15);
      this.ramp(this.bus.music.gain, BUS_GAIN.music, 0.2);
      this.ramp(this.bus.ambience.gain, BUS_GAIN.ambience, 0.2);
      this.ramp(this.bus.sfx.gain, BUS_GAIN.sfx, 0.05);
      this.loadSprite();
      if (this.current) {
        const id = this.current;
        this.current = null;
        this.scene(id);
      }
    } else {
      // Quiet: beds and SFX off; attached media (voice bus) stays audible when the user taps play.
      this.ramp(this.bus.music.gain, 0, 0.2);
      this.ramp(this.bus.ambience.gain, 0, 0.2);
      this.ramp(this.bus.sfx.gain, 0, 0.05);
      window.setTimeout(() => {
        if (!this.enabled) {
          this.stopBeds();
          this.master.gain.value = this.active.size ? 0.9 : 0;
          this.sleepSoon();
        }
      }, 800);
    }
  }

  private onVisibility() {
    this.hidden = document.hidden;
    if (this.hidden) {
      this.ramp(this.master.gain, 0, 0.1);
      this.musicEls.forEach((m) => m.el.pause());
      window.setTimeout(() => {
        if (document.hidden) this.ctx.suspend().catch(() => {});
      }, 350);
    } else if (this.wantsRunning()) {
      this.wake();
      this.ramp(this.master.gain, 0.9, 0.2);
      const m = this.musicEls[this.musicActive];
      if (m?.slot && this.canPlaySong()) m.el.play().catch(() => {});
    }
  }

  /* ───────────── loading ───────────── */

  private buffer(url: string | undefined): Promise<AudioBuffer | null> {
    if (!url) return Promise.resolve(null);
    let p = this.buffers.get(url);
    if (!p) {
      p = fetch(url)
        .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
        .then((ab) => this.ctx.decodeAudioData(ab))
        .catch((e) => {
          console.warn('[audio] decode failed', url, e);
          this.buffers.delete(url);
          return null;
        });
      this.buffers.set(url, p);
      if (this.buffers.size > 8) {
        // keep memory bounded: forget the oldest decoded buffer
        const first = this.buffers.keys().next().value;
        if (first) this.buffers.delete(first);
      }
    }
    return p;
  }

  private loadSprite() {
    this.sprite ??= this.buffer(pick(media('sfx')?.audio));
    return this.sprite;
  }

  private preload(id: SceneId) {
    if (!this.enabled) return;
    const spec = BEDS[id];
    if (spec?.ambience) void this.buffer(pick(media(spec.ambience)?.audio));
    if (id === 'thisway') void this.buffer(pick(media('motif.a')?.audio));
    if (id === 'turn') void this.buffer(pick(media('motif.b')?.audio));
    if (id === 'heritage') void this.buffer(pick(media('motif.resolve')?.audio));
  }

  /* ───────────── beds ───────────── */

  scene(id: SceneId, p = 0): void {
    if (id === 'walkway') {
      // blue → gold, in sound: the lowpass opens as he walks
      // the song is already playing when you arrive, so start only slightly muffled
      const f = 3000 * (18000 / 3000) ** Math.min(1, Math.max(0, p));
      this.lowpass.frequency.setTargetAtTime(f, this.ctx.currentTime, 0.25);
    }
    if (id === this.current) return;
    this.current = id;
    if (id !== 'walkway') this.lowpass.frequency.setTargetAtTime(20000, this.ctx.currentTime, 0.5);
    if (!this.enabled || this.hidden) return;
    const spec = BEDS[id] ?? {};
    const xf = spec.xfade ?? 2.5;
    this.setAmbience(spec.ambience ?? null, xf);
    this.setMusic(spec.level === 0 ? null : SITE_SONG, xf);
    this.setSongLevel(spec.level ?? 1, xf);
    this.setOrgan(!!spec.organ, xf);
  }

  private stopBeds() {
    this.setAmbience(null, 0.3);
    this.setMusic(null, 0.3);
    this.setOrgan(false, 0.3);
  }

  private fade(gain: GainNode, from: number, to: number, secs: number) {
    const t = this.ctx.currentTime;
    const p = gain.gain;
    if (p.cancelAndHoldAtTime) p.cancelAndHoldAtTime(t);
    else p.cancelScheduledValues(t);
    if (secs <= 0.05) {
      p.setValueAtTime(to, t);
      return;
    }
    try {
      p.setValueCurveAtTime(curve(from, to), t + 0.01, secs);
    } catch {
      p.setValueAtTime(from, t);
      p.setTargetAtTime(to, t, secs / 3);
    }
  }

  private async setAmbience(slot: string | null, xf: number) {
    if (this.ambience?.slot === slot) return;
    const old = this.ambience;
    this.ambience = null;
    if (old) {
      this.fade(old.gain, old.gain.gain.value, 0, xf);
      old.src.stop(this.ctx.currentTime + xf + 0.1);
    }
    if (!slot) return;
    const buf = await this.buffer(pick(media(slot)?.audio));
    if (!buf || !this.enabled || BEDS[this.current!]?.ambience !== slot || this.ambience) return;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const gain = this.ctx.createGain();
    gain.gain.value = 0;
    src.connect(gain).connect(this.bus.ambience);
    src.start();
    this.fade(gain, 0, 1, xf);
    this.ambience = { slot, src, gain };
  }

  private soloActive() {
    return [...this.active.values()].some((k) => k === 'song' || k === 'prayer');
  }

  private canPlaySong() {
    return this.enabled && !this.hidden && !this.soloActive();
  }

  private setSongLevel(v: number, xf: number) {
    if (v === this.songLevel) return;
    this.songLevel = v;
    const m = this.musicEls[this.musicActive];
    if (m?.slot) this.fade(m.gain, m.gain.gain.value, v, xf);
  }

  /** Near the end, start the song again on the other element and crossfade (no seam, no gap). */
  private watchLoop(m: { el: HTMLAudioElement; gain: GainNode; slot: string | null }) {
    const d = m.el.duration;
    if (!m.slot || this.musicEls[this.musicActive] !== m || !isFinite(d) || d < LOOP_XF * 3) return;
    if (d - m.el.currentTime > LOOP_XF) return;
    const i = this.musicActive === 0 ? 1 : 0;
    const next = this.musicEls[i];
    if (next.slot) return;
    const slot = m.slot;
    this.fade(m.gain, m.gain.gain.value, 0, LOOP_XF);
    m.slot = null;
    window.setTimeout(() => {
      if (!m.slot) m.el.pause();
    }, LOOP_XF * 1000 + 100);
    this.musicActive = i;
    next.slot = slot;
    if (!next.el.src.endsWith(m.el.src.split('/').pop()!)) next.el.src = m.el.src;
    next.el.currentTime = 0;
    next.gain.gain.value = 0;
    next.el
      .play()
      .then(() => this.fade(next.gain, 0, this.songLevel, LOOP_XF))
      .catch((e) => console.warn('[audio] song loop blocked', e));
  }

  private setMusic(slot: string | null, xf: number) {
    const cur = this.musicEls[this.musicActive];
    if ((cur?.slot ?? null) === slot) return;
    if (cur) {
      const el = cur.el;
      this.fade(cur.gain, cur.gain.gain.value, 0, xf);
      cur.slot = null;
      window.setTimeout(() => {
        if (!this.musicEls.some((m) => m.el === el && m.slot)) el.pause();
      }, xf * 1000 + 100);
    }
    if (!slot) {
      this.musicActive = -1;
      return;
    }
    const url = pick(media(slot)?.audio);
    if (!url) {
      this.musicActive = -1;
      return;
    }
    // Prefer the element that already holds the song: it carries on from where it stopped
    // (sound switched off and on again, or back past the gate).
    let i = this.musicEls.findIndex((m) => !m.slot && m.el.src.endsWith(url));
    if (i < 0) i = this.musicActive === 0 ? 1 : 0;
    const next = this.musicEls[i];
    this.musicActive = i;
    next.slot = slot;
    if (!next.el.src.endsWith(url)) {
      next.el.src = url;
      next.el.currentTime = 0;
    }
    next.gain.gain.value = 0;
    this.fade(next.gain, 0, this.songLevel, xf);
    if (!this.canPlaySong()) return; // a solo is playing: it starts when the solo stops
    next.el.play().catch((e) => console.warn('[audio] site song blocked', e));
  }

  /** Prayer pad: three detuned triangle voices per chord tone, low-passed, in the motif key (E♭). */
  private setOrgan(on: boolean, xf: number) {
    if (on === !!this.organ) return;
    const c = this.ctx;
    if (!on && this.organ) {
      const o = this.organ;
      this.organ = null;
      this.fade(o.gain, o.gain.gain.value, 0, xf);
      o.oscs.forEach((x) => x.stop(c.currentTime + xf + 0.1));
      return;
    }
    const gain = c.createGain();
    gain.gain.value = 0;
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1200;
    lp.connect(gain).connect(this.bus.ambience);
    const oscs: OscillatorNode[] = [];
    for (const f of [77.78, 155.56, 196.0, 233.08, 311.13]) {
      for (const det of [-6, 0, 5]) {
        const o = c.createOscillator();
        o.type = 'triangle';
        o.frequency.value = f;
        o.detune.value = det;
        const v = c.createGain();
        v.gain.value = f < 100 ? 0.05 : 0.035;
        o.connect(v).connect(lp);
        o.start();
        oscs.push(o);
      }
    }
    this.fade(gain, 0, db(-6), xf);
    this.organ = { oscs, gain };
  }

  /* ───────────── one-shots ───────────── */

  sfx(name: SfxName, opts: { pan?: number; gain?: number } = {}): void {
    if (!this.enabled || this.jumping || this.hidden) return;
    const at = sfxSprite[name];
    if (!at) return;
    void this.loadSprite()?.then((buf) => {
      if (!buf) return;
      const c = this.ctx;
      const src = c.createBufferSource();
      src.buffer = buf;
      const g = c.createGain();
      g.gain.value = opts.gain ?? 1;
      const pan = c.createStereoPanner();
      pan.pan.value = Math.max(-1, Math.min(1, opts.pan ?? 0));
      src.connect(g).connect(pan).connect(this.bus.sfx);
      src.start(0, at[0], at[1]);
    });
  }

  motif(take: 'a' | 'b' | 'resolve'): void {
    if (!this.enabled || this.hidden) return;
    const url = pick(media(`motif.${take}`)?.audio);
    void this.buffer(url).then((buf) => {
      if (!buf || !this.enabled) return;
      const c = this.ctx;
      // The motif never sits on top of a music bed: dip whichever bed is playing.
      const m = this.musicEls[this.musicActive];
      if (m?.slot) {
        this.ramp(m.gain.gain, db(-14) * this.songLevel, 0.5);
        window.setTimeout(() => {
          if (m.slot && this.musicEls[this.musicActive] === m) this.ramp(m.gain.gain, this.songLevel, 1.2);
        }, (buf.duration - 3) * 1000);
      }
      const src = c.createBufferSource();
      src.buffer = buf;
      src.connect(this.motifGain);
      src.start(c.currentTime + 0.05);
    });
  }

  /* ───────────── media routing + ducking ───────────── */

  /** Elements are pooled and reused: listeners are bound once and read the element's current id. */
  private owners = new WeakMap<HTMLMediaElement, { id: string; kind: MediaKind }>();

  attach(el: HTMLMediaElement, id: string, kind: MediaKind): void {
    const prev = this.owners.get(el);
    if (prev && prev.id !== id) this.clearActive(prev.id);
    this.owners.set(el, { id, kind });
    if (!this.sources.has(el)) {
      try {
        const src = this.ctx.createMediaElementSource(el);
        src.connect(this.bus.voice);
        this.sources.set(el, src);
      } catch (e) {
        console.warn('[audio] attach failed; element plays natively', e);
        return;
      }
      const play = () => {
        const o = this.owners.get(el);
        if (o) this.setActive(o.id, o.kind);
      };
      const stop = () => {
        const o = this.owners.get(el);
        if (o) this.clearActive(o.id);
      };
      el.addEventListener('playing', play);
      el.addEventListener('pause', stop);
      el.addEventListener('ended', stop);
      el.addEventListener('emptied', stop);
    }
    if (!el.paused) this.setActive(id, kind);
  }

  private setActive(id: string, kind: MediaKind) {
    this.active.set(id, kind);
    this.wake();
    if (!this.enabled) this.ramp(this.master.gain, 0.9, 0.05);
    this.applyDuck();
  }

  private clearActive(id: string) {
    if (!this.active.delete(id)) return;
    this.applyDuck();
    if (!this.enabled && !this.active.size) this.sleepSoon();
  }

  private duckTargets() {
    const kinds = [...this.active.values()];
    if (kinds.some((k) => k === 'song' || k === 'prayer')) return { music: 0, ambience: 0, sfx: 0 };
    if (kinds.length) return { music: DUCK_VOICE.music, ambience: DUCK_VOICE.ambience, sfx: 1 };
    return { music: 1, ambience: 1, sfx: 1 };
  }

  private applyDuck() {
    clearTimeout(this.releaseTimer);
    clearTimeout(this.soloPauseTimer);
    const t = this.duckTargets();
    if (this.soloActive()) {
      // the choir (or the prayer) plays alone: pause the site song once it has dipped, keep its place
      this.soloPauseTimer = window.setTimeout(() => {
        if (this.soloActive()) this.musicEls.forEach((m) => m.el.pause());
      }, 700);
    }
    const apply = () => {
      const song = this.musicEls[this.musicActive];
      if (song?.slot && song.el.paused && this.canPlaySong()) song.el.play().catch(() => {});
      (['music', 'ambience', 'sfx'] as const).forEach((k) => {
        const target = k === 'sfx' && this.jumping ? 0 : t[k];
        const p = this.duck[k].gain;
        this.ramp(p, target, target < p.value ? ATTACK_TAU : RELEASE_TAU);
      });
    };
    const releasingFromSolo = t.music > 0 && this.duck.music.gain.value < 0.05;
    if (releasingFromSolo) this.releaseTimer = window.setTimeout(apply, 2000); // song/prayer: 2 s of air
    else apply();
  }

  /**
   * The Chorus of Sayings: clips start 0.6 s apart and swell together, then a hard cut to silence.
   * Clips are decoded and played through Web Audio (precise timing, no iOS element restrictions).
   * Resolves at the cut.
   */
  async chorus(els: HTMLMediaElement[]): Promise<void> {
    const urls = els.map((e) => e.currentSrc || e.src).filter(Boolean);
    if (!urls.length) return;
    this.wake();
    if (!this.enabled) this.ramp(this.master.gain, 0.9, 0.05);
    const bufs = (await Promise.all(urls.map((u) => this.buffer(u)))).filter((b): b is AudioBuffer => !!b);
    if (!bufs.length) return;
    const c = this.ctx;
    const out = c.createGain();
    out.connect(this.bus.voice);
    const id = 'chorus';
    this.setActive(id, 'voice');
    const t0 = c.currentTime + 0.05;
    const STAGGER = 0.6;
    const solo = bufs.length === 1;
    // stand-in swell: play to its crest; recordings: overlap, then cut 2.4 s after the last entry
    const cutAt = solo ? Math.min(bufs[0].duration * 0.6, 4.5) : STAGGER * (bufs.length - 1) + 2.4;
    out.gain.setValueAtTime(solo ? 1 : 0.55, t0);
    if (!solo) out.gain.linearRampToValueAtTime(1, t0 + cutAt - 0.05);
    out.gain.setValueAtTime(out.gain.value, t0 + cutAt - 0.03);
    out.gain.linearRampToValueAtTime(0, t0 + cutAt);
    const srcs = bufs.map((b, i) => {
      const s = c.createBufferSource();
      s.buffer = b;
      const pan = c.createStereoPanner();
      pan.pan.value = solo ? 0 : ((i % 2 ? 1 : -1) * (0.2 + 0.1 * i)) % 1;
      s.connect(pan).connect(out);
      s.start(t0 + (solo ? 0 : i * STAGGER));
      s.stop(t0 + cutAt + 0.05);
      return s;
    });
    await new Promise<void>((r) => window.setTimeout(r, (cutAt + 0.05) * 1000));
    srcs.forEach((s) => s.disconnect());
    out.disconnect();
    this.clearActive(id);
  }

  /** Music + voice RMS, smoothed, 0..1. Cheap enough to call every frame. */
  level(): number {
    const now = performance.now();
    const dt = Math.min(0.1, (now - this.levelT) / 1000 || 0.016);
    this.levelT = now;
    if (this.ctx.state !== 'running') return (this.levelValue *= 0.9);
    this.analyser.getFloatTimeDomainData(this.timeBuf);
    let sum = 0;
    for (let i = 0; i < this.timeBuf.length; i++) sum += this.timeBuf[i] * this.timeBuf[i];
    const rms = Math.min(1, Math.sqrt(sum / this.timeBuf.length) * 3);
    const k = rms > this.levelValue ? 1 - Math.exp(-dt / 0.05) : 1 - Math.exp(-dt / 0.25);
    this.levelValue += (rms - this.levelValue) * k;
    return this.levelValue;
  }

  dispose(): void {
    this.offs.forEach((f) => f());
    this.stopBeds();
    this.musicEls.forEach((m) => {
      m.el.pause();
      m.el.removeAttribute('src');
    });
    setEngine(null);
    window.setTimeout(() => this.master.disconnect(), 400);
  }
}

export const createAudio: CreateAudio = (bus, ctx) => new Engine(bus, ctx);
export default createAudio;

/** For tooling/tests: the bed table. */
export const bedFor = (id: SceneId): BedSpec | undefined => BEDS[id];
