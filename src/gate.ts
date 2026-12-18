/**
 * The gate: "Before the light". DAD's birthday is the solstice, the longest night turning
 * back towards day, and the walk runs night to dawn. So the gate is not a page of its own:
 * it is This Way's opening frame at its darkest moment. The walk is mounted underneath (its
 * night sky loop and its logo are what you see; the logo draws itself once, in place), and
 * the overlay holds only what belongs to the gate:
 *
 *  - a night veil, a touch darker than This Way at rest;
 *  - the horizon: a thin breathing line of dawn across the lower third, its glow and a few
 *    motes of light rising from it (motes only with motion, without save-data, above tier 0);
 *  - the gift line, and "Walk in" sitting on the horizon like the sun about to rise.
 *
 * On "Walk in" the horizon brightens and lifts (the light coming back), the words dissolve,
 * the veil lifts to This Way's own level and the horizon settles to nothing, so the last
 * frame is exactly This Way at rest. main.ts owns the tap, the audio and the app.
 */

const DRAW_MS = 5000; // the logo's draw-on (index-staggered stroke, then fill) is over by then

export interface GateScene {
  /** The walk is mounted behind the gate: draw its logo in place and bring the words in. */
  ready(logo: SVGSVGElement | null): void;
  /** The light comes back. `quick` (a deep link, or reduced motion): just fade the gate away. */
  open(o: { quick: boolean; onLight?: () => void }): Promise<void>;
  destroy(): void;
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Draw This Way's own logo on, once: stroke first, then the fill comes up behind it. */
function draw(logo: SVGSVGElement) {
  const paths = Array.from(logo.querySelectorAll<SVGPathElement>('path')).filter((p) => !p.closest('defs,mask,clipPath'));
  paths.forEach((p, i) => {
    p.setAttribute('pathLength', '1');
    p.style.setProperty('--d', String(i));
  });
  logo.classList.add('is-drawing');
  setTimeout(() => {
    logo.classList.remove('is-drawing');
    paths.forEach((p) => {
      p.removeAttribute('pathLength');
      p.style.removeProperty('--d');
    });
  }, DRAW_MS);
}

/** Motes of light rising off the horizon; `lift()` makes them brighter and quicker at dawn. */
function motes(canvas: HTMLCanvasElement, horizon: HTMLElement) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const dpr = Math.min(1.5, devicePixelRatio || 1);
  let W = 0;
  let H = 0;
  let hy = 0;
  const N = innerWidth < 700 ? 38 : 70;
  const spread = () => 0.5 + ((Math.random() + Math.random() + Math.random()) / 3 - 0.5) * 1.7; // centre-weighted
  const ms = Array.from({ length: N }, () => ({ x: spread(), k: Math.random(), v: 0.03 + Math.random() * 0.05, ph: Math.random() * 6.28, s: 0.5 + Math.random() * 1.2 }));
  let boost = 0;
  let target = 0;
  const resize = () => {
    W = innerWidth;
    H = innerHeight;
    hy = horizon.getBoundingClientRect().top;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
  };
  resize();
  let raf = 0;
  let last = performance.now();
  const frame = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    boost += (target - boost) * Math.min(1, dt * 2.5);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    const rise = hy * 0.6;
    for (const m of ms) {
      m.k += m.v * (1 + boost * 2.5) * dt;
      m.ph += dt * 0.9;
      if (m.k > 1) {
        m.k = 0;
        m.x = spread();
      }
      const y = hy - m.k * rise;
      const x = m.x * W + Math.sin(m.ph) * 6;
      const edge = 1 - Math.min(1, Math.abs(m.x - 0.5) * 1.6) ** 2;
      const a = Math.min(1, m.k * 10) * (1 - m.k) ** 1.3 * edge * (0.3 + 0.4 * Math.sin(m.ph * 2.1) ** 2) * (1 + boost * 0.8);
      if (a < 0.02) continue;
      ctx.fillStyle = `rgba(247, 217, 168, ${Math.min(1, a).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(x, y, m.s, 0, 6.283);
      ctx.fill();
    }
    raf = requestAnimationFrame(frame);
  };
  const run = () => {
    cancelAnimationFrame(raf);
    if (document.hidden) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  };
  document.addEventListener('visibilitychange', run);
  addEventListener('resize', resize);
  run();
  return {
    lift() {
      target = 1;
    },
    stop() {
      cancelAnimationFrame(raf);
      document.removeEventListener('visibilitychange', run);
      removeEventListener('resize', resize);
    },
  };
}

export function initGate(gate: HTMLElement, o: { reducedMotion: boolean; motes: boolean }): GateScene {
  const canvas = gate.querySelector<HTMLCanvasElement>('.gate__motes');
  const horizon = gate.querySelector<HTMLElement>('.gate__horizon');
  let dust: ReturnType<typeof motes> = null;
  let isReady = false;

  return {
    ready(logo) {
      if (isReady) return;
      isReady = true;
      if (logo && !o.reducedMotion) draw(logo);
      gate.classList.add('is-ready');
      if (o.motes && !o.reducedMotion && canvas && horizon) dust = motes(canvas, horizon);
    },

    async open({ quick, onLight }) {
      if (quick || o.reducedMotion) {
        gate.classList.add('is-quick', 'is-dawn');
        onLight?.();
        await wait(o.reducedMotion ? 350 : 520);
        return;
      }
      // the light comes back: the horizon brightens and lifts, the words dissolve, the veil lifts
      gate.classList.add('is-dawn');
      dust?.lift();
      await wait(1300);
      // and settles to nothing; This Way's own cue and chrome come up as it goes
      gate.classList.add('is-day');
      onLight?.();
      await wait(1300);
    },

    destroy() {
      dust?.stop();
      dust = null;
    },
  };
}
