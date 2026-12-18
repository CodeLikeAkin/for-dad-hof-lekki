/**
 * Boot. The gate is plain HTML/CSS (index.html). This file is tiny: it reads preferences,
 * prefetches the app chunk, and turns the gate choice into a mode. Audio is unlocked
 * synchronously inside the click (iOS loses the gesture across an await).
 */
import './styles/index.css';
import type { Tier } from './core/bus';

type Prime = () => unknown;
const unlockMods = import.meta.glob<{ prime?: Prime; unlock?: Prime; unlockAudio?: Prime; default?: Prime }>('./audio/unlock.ts', { eager: true });
const unlock = Object.values(unlockMods)[0];

export type GateChoice = 'walk' | 'sound' | 'quiet';

const html = document.documentElement;
const rm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const conn = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
const saveData = !!conn?.saveData || /(^|-)2g$/.test(conn?.effectiveType ?? '');
const params = new URLSearchParams(location.search);
const forceTier = params.has('tier') ? (Number(params.get('tier')) as Tier) : undefined;
html.dataset.rm = rm ? '1' : '0';
html.dataset.save = saveData ? '1' : '0';
html.dataset.tier = '0';
if (params.has('proof')) html.dataset.proof = '1';
if (params.has('still')) html.dataset.still = '1'; // QA screenshots: no CSS transitions
html.classList.add('js');

/** Unlock Web Audio + bless the media pool. Must run synchronously inside a user gesture. */
export function primeAudio(): AudioContext | null {
  try {
    const fn = unlock?.prime ?? unlock?.unlockAudio ?? unlock?.unlock ?? unlock?.default;
    if (fn) {
      const r = fn() as AudioContext | { ctx?: AudioContext; context?: AudioContext } | undefined;
      if (r instanceof AudioContext) return r;
      if (r && typeof r === 'object') return r.ctx ?? r.context ?? null;
      return null;
    }
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    const ctx = new Ctx({ latencyHint: 'playback' });
    ctx.resume().catch(() => {});
    const b = ctx.createBuffer(1, 1, 22050);
    const s = ctx.createBufferSource();
    s.buffer = b;
    s.connect(ctx.destination);
    s.start(0);
    return ctx;
  } catch (e) {
    console.warn('[boot] audio unlock failed', e);
    return null;
  }
}

const appChunk = () => import('./app');
let appP: ReturnType<typeof appChunk> | null = null;
const loadApp = () => (appP ??= appChunk());
// Prefetch the experience while the gate draws.
('requestIdleCallback' in window ? requestIdleCallback : (f: () => void) => setTimeout(f, 200))(() => void loadApp());

const gate = document.getElementById('gate')!;
const prefs = { reducedMotion: rm, saveData, forceTier };

async function enter(choice: GateChoice, gesture = true) {
  const ctx = gesture ? primeAudio() : null; // synchronous, inside the gesture
  sessionStorage.setItem('hof-mode', choice);
  gate.classList.add('is-leaving');
  gate.setAttribute('aria-busy', 'true');
  const app = await loadApp();
  await app.start({ choice, ctx, prefs, primeAudio });
  setTimeout(() => {
    gate.hidden = true;
    gate.classList.remove('is-leaving');
  }, rm ? 50 : 900);
}

gate.querySelectorAll<HTMLButtonElement>('[data-choice]').forEach((b) =>
  b.addEventListener('click', () => {
    enter(b.dataset.choice as GateChoice).catch((e) => {
      console.error('[boot] failed to start', e);
      gate.classList.remove('is-leaving');
    });
  }),
);

/* "See everything" works before (and without) choosing a way in. */
async function archiveFromGate() {
  const app = await loadApp();
  app.archiveOnly(prefs);
}
gate.querySelector('[data-action="archive"]')?.addEventListener('click', (e) => {
  e.preventDefault();
  archiveFromGate();
});
if (location.hash === '#archive' || location.pathname.replace(/\/$/, '') === '/archive') archiveFromGate();
/* QA / sharing shortcut: ?enter=quiet skips the gate (sound needs a tap, so only 'quiet' is honoured). */
else if (params.get('enter') === 'quiet') enter('quiet', false);
