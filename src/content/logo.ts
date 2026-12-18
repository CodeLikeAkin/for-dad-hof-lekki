/**
 * The HOF Lekki logo as live SVG with addressable parts.
 * Path order in the brand file: 0–7 + 9 = the "Heritage" script (9 = g + lower ring arc),
 * 8 = top ring arc, 10–12 = OF FAITH, 13 = LEKKI.
 * E2's reveal file (brand/hof-lekki-logo-reveal.svg) is preferred when present.
 */
import raw from '../../brand/hof-lekki-logo-current.svg?raw';

const reveal = import.meta.glob('../../brand/hof-lekki-logo-reveal.svg', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

export const revealMarkup: string | undefined = Object.values(reveal)[0];

const PARTS: Record<number, string> = { 8: 'ring', 10: 'offaith', 11: 'offaith', 12: 'offaith', 13: 'lekki' };

/** Build a logo element. `ids` adds #logo-script/#logo-ring/#logo-offaith/#logo-lekki (only one such logo per page). */
export function logoSVG(opts: { ids?: boolean; label?: string; preferReveal?: boolean } = {}): SVGSVGElement {
  const src = opts.preferReveal && revealMarkup ? revealMarkup : raw;
  const doc = new DOMParser().parseFromString(src, 'image/svg+xml');
  const svg = document.importNode(doc.documentElement, true) as unknown as SVGSVGElement;
  svg.removeAttribute('width');
  svg.removeAttribute('height');
  svg.removeAttribute('aria-labelledby');
  svg.querySelector('title')?.remove();
  svg.setAttribute('class', 'logo');
  svg.setAttribute('overflow', 'visible');
  if (opts.label) {
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', opts.label);
  } else {
    svg.setAttribute('aria-hidden', 'true');
    svg.removeAttribute('role');
  }
  if (src !== raw) {
    // E2's rigged file: the gate has already drawn the logo, so show it whole (drop the CSS wipe),
    // and tag its groups with the same data-part names the scenes use.
    svg.querySelectorAll('[mask]').forEach((m) => m.removeAttribute('mask'));
    svg.querySelectorAll('style').forEach((st) => st.remove());
    const map: Record<string, string> = { 'logo-script': 'script', 'logo-ring-top': 'ring', 'logo-offaith': 'offaith', 'logo-lekki': 'lekki' };
    for (const [id, part] of Object.entries(map)) {
      const g = svg.querySelector(`#${id}`) as SVGElement | null;
      if (!g) continue;
      g.dataset.part = part;
      if (!opts.ids) g.removeAttribute('id');
    }
    return svg;
  }

  const paths = Array.from(svg.querySelectorAll('path'));
  const groups: Record<string, SVGGElement> = {};
  const root = paths[0]?.parentNode as SVGGElement | null;
  if (!root) return svg;
  for (const part of ['script', 'ring', 'offaith', 'lekki']) {
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.dataset.part = part;
    if (opts.ids) g.id = `logo-${part}`;
    root.appendChild(g);
    groups[part] = g;
  }
  paths.forEach((p, i) => {
    p.setAttribute('pathLength', '1');
    groups[PARTS[i] ?? 'script'].appendChild(p);
  });
  return svg;
}
