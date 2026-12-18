/**
 * Copy guardrail (docs/03-research-dad.md): the tribute stays on the person, his teaching
 * and the Lekki family's love. `npm run check:content` fails if any of these terms (case-insensitive)
 * or any four-digit year appears in story copy or scene copy.
 *
 * COMMITTEE: add the former church name(s) and anything from before Heritage of Faith here.
 * Keep one term per line, in single quotes.
 */
export const DENYLIST: string[] = [
  'founded',
  'founding',
  'founder of',
  'established in',
  'formerly',
  'former church',
  'years ago',
  'years old',
  'anniversary',
  'in memory',
  'in loving memory',
  'remembering',
  'the late',
  'rest in peace',
];
