# Motion kit: "For DAD" (Heritage of Faith, Lekki)

Started 2026-12-18 during the Walkway rebuild. The brand is this site's own, not Vantage's. Values come from `src/styles/tokens.css`.

## Palette
| Name | Hex | Job |
|---|---|---|
| Night Ink | `#0a1322` | base of every scene, scrims over unlit photos |
| Ink 2 | `#0f1b2f` | raised surfaces, empty photo frames |
| HOF Blue | `#1e4982` | pre-dawn light, early scenes |
| Ember | `#c46a35` | dusk, the turn toward gold |
| Petal | `#d9a3a0` | soft warm mix in dusk light |
| Lamp Gold | `#e6b56a` | the gold line, rules on photos, labels |
| Dawn | `#f7d9a8` | the brightest light, the end of the clock |
| Ivory | `#f3ecdf` | body text and captions |

The light clock runs through the whole walk: Night Ink, then HOF Blue, then dusk (Ember and Petal), then Lamp Gold to Dawn.

## Type
- Cormorant Garamond: display words, names, big lines.
- Newsreader: body and captions (17px or more on phone).
- Poppins caps, tracked: small gold labels.

## Signature shape
The gold line (one thread walking the page, `src/gl/trail.ts`) and the 1px Lamp Gold rule round photos. No shadows, no rounded corners on photos.

## Personality
Calm, warm and reverent. Slow scroll-led movement, no bounce, no overshoot. Things rise out of the dark and get lit, then step aside. Scrubbed motion follows the finger exactly; one-shot reveals use `--ease-out` (`cubic-bezier(0.16, 1, 0.3, 1)`).

## Rules
- Opacity and transform only on phone. Light changes are pre-painted layers whose opacity changes, never animated gradients or filters.
- Reduced motion: plain fades or plain lists, nothing moves in space.
- Never two faces lit at once. Never words over a face. The gold line never crosses words or faces.

## Sound
Scene sounds come from the site's own engine (`fx.sfx`, e.g. `shimmer` when a photo is lit). No new SFX were added for the Walkway.
