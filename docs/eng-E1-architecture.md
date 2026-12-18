# E1: Frontend architecture spec

Implements `02-creative-plan.md` and `03-research-dad.md`. **[Δ]** marks a proposed contract change.

## 1. Boot

1. **`index.html`** renders the gate in HTML/CSS only:
   - inline critical CSS (≤10 KB)
   - an inline logo whose `stroke-dashoffset` draw is done in CSS
   - two preloaded woff2 files
   - three `<button>`s
   - a skip link, "See everything"
2. **`main.ts`** (≤15 KB gz) reads reduced motion, `saveData`/`effectiveType` and the hash. On idle it prefetches `import('./app')` (GSAP, Lenis, scenes).
3. **The gate click handler is synchronous**, because iOS loses the gesture across an `await`. It calls `unlockAudio()` (resume the `AudioContext`, play a 1-sample buffer) and `primeMediaPool(4)` (play/pause pooled `<video>`s so later unmuted `play()` succeeds). It stores the mode in `sessionStorage`. **[Δ]** Both come from a static `src/audio/unlock.ts` (E3, ≤2 KB), and the engine becomes `createAudio(bus, ctx)`.
4. **After the click:** await `app`, build the scenes, fade the gate, start Lenis, emit `mode`.

   | Mode | Behaviour |
   |---|---|
   | *sound* | Buses on. |
   | *quietly* | Context unlocked, buses muted, captions forced, "Play with sound" on each media block. |
   | *walk me through* | Sound and captions on; `director.start()` after 1.2 s. |

5. **GL.** **[Δ]** E2 ships a three-free `gl/probe.ts`. E1 imports `gl/stage` only when the tier is ≥1 and saveData is off.
   - The canvas fades in when ready and never blocks.
   - The tier is mirrored to `html[data-tier]`.
   - CSS draws the tier-0 look: SVG-noise grain, gradient grades and a CSS flame.
   - A downgrade arrives as **[Δ]** `gl:tier`.
6. **Reduced motion.** Native scroll (no Lenis), opacity-only timelines in a `gsap.matchMedia` `rm` branch, tier ≤1.
7. **saveData.** Tier 0, posters only, lazy beds, `sm` images.

## 2. Scroll

- **Lenis setup.** `new Lenis({autoRaf:false, syncTouch:false, lerp:.1})` keeps touch native. Lenis drives `gsap.ticker`, with `lagSmoothing(0)` and `lenis.on('scroll', ScrollTrigger.update)`.
- **iOS:**
  - `ScrollTrigger.config({ignoreMobileResize:true})`.
  - **No `normalizeScroll`**: it fights Lenis and native momentum.
  - Pinned stages are `100svh`, over `100lvh` absolute backgrounds, so no gap opens when the toolbar collapses.
  - Pin lengths use a stable `vh`, updated only on a width or orientation change.
- **Contexts.** `gsap.matchMedia` runs five contexts:

  | Context | Condition / effect |
  |---|---|
  | `stack` | Default, including iPad portrait. |
  | `corridor` | `(min-width:1024px) and (orientation:landscape)`. |
  | `short` | Landscape with height ≤500 px; pins halved. |
  | `rm` | Reduced motion. |
  | `fine` | A fine pointer; enables the cursor-lamp. |

- **Resize.** On a width or orientation change (debounced 200 ms):
  1. Save `{sceneId, localP}`.
  2. Let matchMedia rebuild.
  3. Run `ScrollTrigger.refresh()`.
  4. Restore the saved position.

  Refresh again on `document.fonts.ready`.
- **Pins.** Prefer CSS `sticky` in tall wrappers. Use GSAP pins only for scrubbed stages. Phone pins are ≤3 viewports.
- **Bus.** Each scene has one master ScrollTrigger. It emits `scene:enter`, **[Δ]** `scene:leave` and `scene:progress` (on change). It emits **[Δ]** `scene:near` at the previous scene's p 0.5 to drive the one-ahead preload. Media in scenes more than 2 away unloads its `src`.

```ts
interface SceneModule {
  id: SceneId; title: string;
  available(s: Story): boolean;          // false → not built, not in map/director
  build(root: HTMLElement, ctx: Ctx): void;
  mount(ctx: Ctx): () => void;           // timelines inside ctx.mm
  beats(ctx: Ctx): Beat[];               // director script
}
// Ctx = { bus, story, mode, mm, fx }; fx = null-safe facade over E2/E3, no-op until loaded.
```

- **Navigation controls:**
  - **Skip to the doors** is a bottom-left text button, shown until the doors.
  - **Chapters** is a `<dialog>` listing the available scenes. Desktop adds an `aria-hidden` notch rail.
- **Jump sequence:**
  1. Emit **[Δ]** `nav:jump{to,phase}`, so scenes mute their SFX and auto-triggers.
  2. Fade in a Night Ink veil (300 ms).
  3. Scroll with `lenis.scrollTo(t,{immediate:true})`.
  4. Fade the veil out.
- **Deep links.** `#<sceneId>` jumps after the gate. `replaceState` updates the hash. `#archive` and `/archive` skip the gate.

## 3. Scenes

Pin lengths are phone / desktop, in viewports. A **dwell** is a pin that holds a triggered, time-based sequence. Scrolling past a dwell fades and stops it.

**1 This Way.** Pin 2 / 2.
- Beats:
  - 0–0.35: the goldline unspools from the script.
  - 0.35–0.7: "DAD" rises as SplitText characters.
  - 0.85: "This way." and one footstep.
- **[Δ]** E1 adds `#logo-script`, `#logo-ring`, `#logo-offaith` and `#logo-lekki` ids to the logo SVG.

**2 Walkway.**
- **Phone.** Each station is a `130svh` wrapper around a sticky `<figure>`, with one scrubbed tween: scale 0.4→1, hold, then exit to `±60vw`. Near the centre it gets `data-lit`: the filter goes from `grayscale(.75) brightness(.8)` to `none`, one figure at a time. That fires the panned shimmer and `light:gather`.
- **Desktop.** Pinned for 0.6 viewports per station.
  - **Decision: CSS 3D on DOM images, not WebGL planes.** A `.corridor{perspective:900px}` holds a `.world{preserve-3d}`. Photos sit at `translate3d(±W,0,-i*600px) rotateY(∓80°)` on alternating walls, with flowers between them. Scroll scrubs `translateZ`. The cursor turns the head ±3°.
  - **Why:**
    - It is identical at tier 0.
    - Real `<img>`s stay tappable, focusable and lazily decoded.
    - There are no texture uploads or iOS GPU memory spikes.
  - **Trade-off:** we lose per-photo displacement. E2's full-screen velocity distortion and light sweep cover it.
- **Stations.** The hero is `hof_DAD-Hero-Image`, with teaching photos nearest the door. Tapping a photo opens its caption.

**3 Sayings.**
- **Phrases.** Six `100svh` sticky phrase blocks. "Hear *Name* say it" mounts E3's player and sets `data-speaking`.
- **Chorus.** A 1.5 / 1.5 dwell.
  - The phrases stack and flicker in by word, then swell. **[Δ]** E3 `chorus(items)` staggers the clips 0.6 s apart, then cuts.
  - On the cut the type collapses with `scaleY→.02` into a line, which MorphSVGs into DAD's waveform (**[Δ]** from `Media.peaks`).
  - DAD's clip plays next. If it is YouTube there are no peaks: the line instead opens into the embed frame.
  - In quiet mode the visuals still run, captioned, and DAD's clip needs a tap.

**4 Seven Lamps.**
- **Phone.** A native carousel: `scroll-snap-type:x mandatory`, `overscroll-behavior-x:contain`, 82vw cards. An IntersectionObserver at 0.6 lights each lamp with the wick SFX and `light:gather`. Prev/next buttons, arrow keys and a pager are provided.
- **Desktop.** A 7-column row in a 1 / 1 pin, lit by the scrub.
- **Labels.** "A lesson", "A word" or "A smile". "A word" lamps use the real YouTube teaching clips, with the DAD half of each thumbnail cropped for the poster.

**5 Witnesses.** Flowing.
- **Phone.** Each witness is a `90svh` titled portrait card.
- **Desktop.** Two staggered columns at `rotateY(±6°)`.
- **Lighting.** A rim-light gradient follows p.
- **Order.** The Kids film is last, full-bleed.

**6 Doors / Film.** Pin 1 / 1.
- Scrub 0–0.6: the doors open (`rotateY(±70deg)` from their outer edges) with the door SFX.
- Then a poster shows. Tapping it plays the film with the projector click. *Full film* goes fullscreen (`webkitEnterFullscreen` on iOS).

**7 FATHER.**
- **Sound mode.** A 1 / 1 dwell. Words reveal from `lines[].t` against the audio's `currentTime`, and E2 handles the ink-bleed.
- **Quiet mode.** A 2 / 2 scrubbed reveal.

**8 Song.** A 1 / 1 dwell. Lyrics are timed to the audio, and `setAudioLevel(audio.level())` runs per tick. Until the song exists, the choir still is `hof_Image-3-1`.

**9 Table.** Flowing, about 1.5 viewports. A still life with hotspot buttons. Day photos stay hidden until they are `final`.
- **The basket** opens the letters viewer:
  - a `<dialog>`, with `lenis.stop()` while open
  - a horizontal snap track of `<figure>`s, each holding the scan (or a Pinyon stand-in), the signature and a hidden transcript
  - an `aria-pressed` *Read in type* toggle, with the paper SFX on snap
- **Scaling with the letter count:**

  | Letters | Layout |
  |---|---|
  | ≤5 | Open at the first letter. |
  | 6–20 | A fan, `rotate((i-mid)*6deg)` (a deck on phone). Tap opens at that index. |
  | >20 | A fan of 12, plus an A–Z name index. |

**10 Turn.** Pin 2.5 / 2.5. **A CSS-3D room, not a card flip.**
- **Room.** `.room{perspective:50vw}` holds `.cam{preserve-3d}` with four `100vw×100svh` faces at `rotateY(k*90deg) translateZ(-50vw)`, a 90° field of view. The faces:
  - front: the doors
  - sides: walls with photos and flowers
  - back: a members still (placeholder: real HOF members, `hof_People-*`, never stock faces)
- **Beats:**
  - 0–0.3: warm footsteps, a murmur and a laugh. "DAD, look behind you."
  - 0.3–0.7: `.cam` turns `rotateY(0→180deg)`. **[Δ]** E2 `stage.turn(p)` adds blur, rim light and the dawn grade.
  - 0.7: a flat, untransformed `<video>` crossfades over the back face (this avoids iOS video-in-3D flicker), and the shout-out plays.
  - 0.85–1: 3 John 1:4, then "Here we are, walking."
- **Variants.** Reduced motion uses a crossfade. The director uses a 2.8 s tween.

**11 Prayer.** A 1 / 1 dwell.
- Audio plays on entry, with captions per line and `stage.flame(currentTime/duration)`.
- "Hold to receive" emits **[Δ]** `prayer:hold`, which only brightens the flame.
- "Amen" plays on `ended`.
- With no recording, the fallback copy shows at flame 0.6. Tier 0 uses a CSS flame.

**12 Heritage.** Pin 1.5 / 1.5, then flowing credits.
- **[Δ]** `stage.flame(1, ringRect)` opens the flame into the sun, then E2 crossfades to the DOM `#logo-ring` at the same pixels.
- DrawSVG rewrites the script, then "OF FAITH" and "LEKKI" stroke-draw and fill.
- The MUM line shows the DAD and MUM portrait (`newman_2`) and names Pastor Funlola Alabi.

**Goldline [Δ].** Scenes mark anchors with `data-line="<scene>:<n>"`, and E2 draws through their rects.

## 4. Director

- **Script.** `scenes.filter(available).flatMap(s=>s.beats(ctx))`, about 8 minutes:
  - `{scroll:p,dur}` is a promisified `lenis.scrollTo(…,{duration,lock:true,onComplete})`.
  - `{play,maxWait}` calls `player.play()` and awaits `media:end`, timing out at duration+3 s.
  - `{wait}` and `{call}`.
- **States.** `idle`, `walking`, `paused` and `done`. Each change emits **[Δ]** `director{state}` and updates a polite live region.
- **Pausing.** The walk pauses on `wheel`, a `touchmove` over 10 px, `keydown` or the page going hidden. Pausing cancels the scroll in flight; media keeps playing.
  - After an accidental touch (≤10 px), it auto-resumes after 8 s idle.
  - After a real scroll, a 48 px "Continue walking" pill resumes at the next beat.
- **Blocked play.** A rejected `play()` pauses with "Tap to continue with sound". YouTube beats call `playVideo()`. If the clip is not playing within 1.5 s (iOS gesture rules), the director shows the poster and moves on after 6 s.
- **Wake lock.** `navigator.wakeLock` holds while walking.

## 5. Content model (`story.ts`)

```ts
type Status = 'placeholder' | 'final';
interface Img  { key: string; alt: string; focal?: [number,number]; status: Status; credit?: string }
type Media =
  | { kind:'file'; key: string; type:'video'|'audio'; captions?: string; peaks?: string; status: Status; credit?: string }
  | { kind:'youtube'; id: string; start?: number; end?: number; title: string; poster?: Img; status: Status }; // [Δ] E3
interface Person { name: string; role?: string }
interface Timed  { t: number; text: string }
export interface Story {
  thisway: { solstice: string; verse: string; sky: Media };
  walkway: { stations: { photo: Img; caption: string /* what he carried/gave; no dates */ }[]; flowers: Img[] };
  sayings: { person: Person; phrase: string; media: Media | null; status: Status }[];
  daddySays: Media | null;
  lamps: { kind:'lesson'|'word'|'smile'; title: string; people: Person[]; media: Media | null }[];
  witnesses: { people: Person[]; portrait: Img | null; media: Media | null }[];
  kids: Media | null;
  film: { cut3: Media | null; full: Media | null; poster: Img };
  father: { media: Media | null; lines: Timed[] };
  song: { media: Media | null; lines: Timed[]; still: Img };
  table: { still: Img; hotspots: {id:string; label:string; x:number; y:number}[];
           day: Img[]; letters: { writer: Person; scan: Img | null; text: string }[] };
  turn: { media: Media | null; poster: Img };
  prayer: { media: Media | null; lines: Timed[]; fallback: string; closing: Media | null };
  heritage: { line: string; mum: { name: 'Pastor Funlola Alabi'; line: string; photo: Img };
              credits: { role: string; names: string[] }[] };
}
```

- **Assets.** **[Δ]** File keys resolve through E3's `public/media/manifest.json`: hashed paths, `srcset`, w/h, thumbhash and duration. A swap is: drop the file, run the pipeline, set `final`.
- **Placeholder sayings.** These are his public slogans ("All for Christ. Christ for all.", and the others), each marked `placeholder`.
- **Degrading:**
  - A `null` media hides the play control but keeps the name card.
  - An empty scene returns `available()=false`.
  - The Prayer uses its `fallback` copy.
- **`npm run check:content`:**
  - lists placeholder slots
  - **fails on the copy guardrail**: any 4-digit year, or a term from `content/denylist.ts` (former names and pre-HOF references, maintained by the committee)
- **`?proof`** outlines placeholders, in dev and preview only.

## 6. Archive

- **Mounting.** `archive.ts` renders `<main id="archive">` from `story`, with the experience `inert` and Lenis destroyed.
- **Layout.** An `<h2>` per scene. Each item shows its title, people and kind.
- **Media.** Native `<video controls preload="none">` with a `<track>`. YouTube uses a click-to-load `youtube-nocookie` iframe.
- **Text.** Alt text, letter transcripts and credits. "Back to the walk" restores the position.

## 7. Accessibility, type, CSS

- **Accessibility:**
  - Each scene is a `<section aria-labelledby>`.
  - SplitText uses `aria:'auto'`.
  - Captions are on by default in quiet and walk modes.
  - Focus is always visible, and dialogs make the rest of the page `inert`.
  - Targets are 48 px and body text is ≥17 px.
  - Contrast is AA, and unlit text still meets 4.5:1.
  - Layouts hold at 200% zoom.
- **Fonts. Decision: self-host the Google Fonts woff2 files**, Latin subset, in `public/fonts`. That means one origin, an immutable cache and no third parties. The faces:
  - Cormorant Garamond and Newsreader, both variable
  - Poppins 500/600
  - Pinyon Script

  Fonts total ≤220 KB, with ≤70 KB needed for the gate. Use `swap` plus `size-adjust` fallbacks.
- **CSS.** Plain nested CSS in `@layer reset, tokens, base, layout, components, scenes, states`.
  - Each scene has its own CSS file.
  - `tokens.css` holds the palette, the `clamp` type scale, spacing, easing and z-layers.
  - The z-layers, bottom to top:
    1. backgrounds
    2. content
    3. the GL canvas (fixed, `pointer-events:none`)
    4. chrome
    5. veil
  - State lives in `data-*` attributes.
  - Note for E2: the canvas sits over the DOM, so use premultiplied alpha, not `mix-blend-mode`.

## 8. Vercel and budgets

- **`vercel.json`:**
  - `outputDirectory: dist` and `cleanUrls`
  - a rewrite from `/archive` to `/index.html`
  - `immutable` for 1 year on `/assets`, `/fonts` and the hashed `/media`
  - `must-revalidate` on `index.html`
  - `text/vtt` for captions
- **Security headers:**
  - CSP:
    - `default-src 'self'`
    - `img-src 'self' data: blob: https://i.ytimg.com`
    - `media-src 'self' blob:`
    - `frame-src https://www.youtube-nocookie.com`
    - `script-src 'self' https://www.youtube.com` (the IFrame API)
    - `style-src 'self' 'unsafe-inline'`
  - `nosniff`
  - a strict Referrer-Policy
  - a Permissions-Policy that denies the camera, microphone and geolocation
  - `X-Robots-Tag: noindex`

**Budgets** (gz, enforced by `scripts/check-budgets.mjs`):

| Item | Budget |
|---|---|
| HTML + critical CSS | ≤14 KB |
| `main` | ≤15 KB |
| `app` | ≤120 KB |
| `gl` | ≤180 KB, deferred |
| `audio` | ≤25 KB |
| First scene's media | ≤1.5 MB |

Gate LCP must be ≤1.5 s on 4G, with CLS 0 and INP under 200 ms.

## 9. Risks and order

**Risks:**

| Risk | Mitigation |
|---|---|
| iOS unmuted autoplay | Primed pool and a prompt fallback |
| YouTube | It cannot be routed into Web Audio, so E3 ducks on the IFrame API's state events. iOS needs a gesture, so the director skips politely. |
| **Four days to 22 Dec** | Always keep a complete, thin, linear site deployable |

**Build order:**
1. Tokens, fonts, the gate, the bus, `story.ts` and the archive. This is a usable gift on day 1.
2. The scroll core, all 13 static phone-first scenes, the nav, and a Vercel preview.
3. The fx facades and player mounts.
4. The signature arc: Gate, This Way, Walkway, Turn, Prayer, Heritage. Then the remaining scenes.
5. The director.
6. Reduced motion, tier 0, an accessibility audit, and device QA. Then budgets and production.
