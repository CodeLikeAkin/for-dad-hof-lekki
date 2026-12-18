/**
 * GPU tier probe (E2). Zero-dependency, three-free, runs before the GL chunk loads.
 * 0 = no WebGL (CSS fallback) … 3 = full effects. See docs/eng-E2-webgl.md §2.
 *
 * The probe is only a first guess: the stage's runtime watchdog steps the tier down
 * (and emits 'gl:tier') if frames are slow.
 */
import type { Tier } from '../core/bus';
import type { ProbeTier } from '../core/contracts';

/** Renderers we never trust with full-screen shaders. */
const SOFTWARE = /swiftshader|llvmpipe|softpipe|software|basic render|microsoft basic/i;
/** Old / weak mobile GPUs. */
const WEAK = /mali-[4t]|mali-g(31|51|52|57)\b|adreno \(tm\) [3-5]\d\d|adreno.*\b6[01]\d\b|powervr|sgx|videocore|intel.*(hd|gma) graphics [2-5]\d{2,3}\b/i;

function readForcedTier(): Tier | undefined {
  try {
    const q = new URLSearchParams(location.search).get('tier');
    if (q !== null && /^[0-3]$/.test(q)) return Number(q) as Tier;
  } catch {
    /* no location (tests) */
  }
  return undefined;
}

export const probeTier: ProbeTier = ({ saveData, reducedMotion, force }) => {
  const forced = force ?? readForcedTier();
  if (forced !== undefined) return forced;

  const nav = navigator as Navigator & {
    connection?: { saveData?: boolean; effectiveType?: string };
    deviceMemory?: number;
  };
  const conn = nav.connection;
  if (saveData || conn?.saveData || /(^|-)2g$/.test(conn?.effectiveType ?? '')) return 0;

  let renderer = '';
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2', { failIfMajorPerformanceCaveat: true }) as WebGL2RenderingContext | null;
    if (!gl) return 0; // three r187 is WebGL2-only; null also means software rendering
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    renderer = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  } catch {
    return 0;
  }
  if (SOFTWARE.test(renderer)) return 0;

  const coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  const cores = nav.hardwareConcurrency ?? 8;
  const mem = nav.deviceMemory ?? 8;

  let tier: Tier;
  if (WEAK.test(renderer) || mem <= 2 || (coarse && cores <= 4)) tier = 1;
  else if (coarse) tier = 2;
  else tier = 3;

  if (reducedMotion && tier > 1) tier = 1;
  return tier;
};

export default probeTier;
