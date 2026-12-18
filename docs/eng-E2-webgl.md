# E2: WebGL, shaders and motion spec

Owner: E2 (`src/gl/**`). Aligned with E1's spec. **[Δ]** marks a contract change.

## 1. Stage architecture

**Layers**, bottom to top:
1. Scene backgrounds (DOM)
2. `#goldline`: a fixed SVG with `pointer-events:none`
3. Content (DOM)
4. `#gl`: one fixed WebGL2 canvas, `height:100lvh`, `pointer-events:none`
5. UI chrome

**The canvas** is premultiplied alpha, with no `antialias` and no `mix-blend-mode`. The browser composites it source-over: `out = dom·(1−A) + S`, where A is scalar darkening and S is added RGB light. That gives per-channel **lift** and scalar **gain** only. GL cannot touch DOM saturation or gamma (§3).

**Loop:** `gsap.ticker` (shared with Lenis), `dt` clamped to 50 ms. It pauses, cleared and hidden, on `visibilitychange`, `pagehide`, the archive and fullscreen video. After 3 s idle it runs at 30 fps; under reduced motion it renders on demand.

**DPR:** tier 3 uses `min(dpr,1.5)`, tier 2 `min(dpr,1.25)` and tier 1 1.0. Grain is in CSS px, so it is stable across DPR.

**Resize:** the buffer follows `clientWidth/Height` through a 150 ms ResizeObserver. Because the canvas is `100lvh`, the iOS toolbar never resizes it. Context loss drops to tier 0 and emits `gl:tier`.

Shaders precompile during the gate fade, with per-tier `#define`s. There are at most 4 draw calls: atmosphere, dust, motes, and the flame or Turn.

## 2. GPU tiering

Tiering is our own `probe.ts` (≤2 KB, no dependencies). detect-gpu fetches CDN benchmarks at runtime, and Apple GPUs report only "Apple GPU" anyway.

**Probe rules:**

| Tier | Rule |
|---|---|
| **0** | `saveData`, 2G, no WebGL2 (three r187 needs it), or the renderer matches `SwiftShader\|llvmpipe\|Software` |
| **1** | the renderer matches `Mali-[4T]\|Adreno \(TM\) [3-5]\d\d\|PowerVR`, or `deviceMemory≤2`, or ≤4 cores on a coarse pointer |
| **2** | otherwise, on a coarse pointer |
| **3** | otherwise, on a fine pointer |

Reduced motion caps the tier at 1.

**Watchdog:** p75 of `dt` over 120 frames, ignoring frames over 100 ms and the 1.5 s after `scene:enter` or a media load. Over 20 ms for 2 s steps down one tier and emits `gl:tier`; below tier 1 is CSS. **iOS Low Power trap:** a flat `dt` near 33.3 ms (σ under 1.5) is throttling, so never drop below tier 1. It steps up once at most, from 2 to 3, if p90 stays under 10 ms for 5 s.

**Tier 0** is CSS from E2's `fallback.css` and `grain.png`: `steps()` grain, gradient vignette, leak and flame, a crossfade Turn and a WAAPI gather dot. No dust.

**Reduced motion:** static grain, 40 static motes, no streaks, crossfades for the Turn and the flame, and no unspool.

## 3. The atmosphere shader (single pass)

One fullscreen triangle draws grain, vignette, lift and shade, leak and rays, and source halation, with no render target or blur pass.

**It cannot grade DOM imagery,** because it cannot read DOM pixels. So the grade is split:
1. **GL:** a per-scene lift (S) and shade (A), damped by `1−e^(−4dt)`. Blue lift with shade reads as pre-dawn haze; amber lift reads as lamplight.
2. **CSS:** `setGrade` writes `--g-sat`, `--g-sepia` and `--g-bri` on `<main>` (≤10 Hz). E1 uses them as filters on **leaf** media only, because a filter flattens a `preserve-3d` parent.

**Halation** is a wide `(1,.42,.18)` falloff around GL-drawn light only: the source, the flame, the sun and bokeh.

**Leak and rays** come from each scene's visible source: `exp(−d²/r²)`, plus rays `pow(noise(angle·18+t·.03),3)·falloff` at tier ≥2. **[Δ]** `stage.setSource(x,y,{color,a})` moves it to a lamp or the candle.

**Grain** uses blue noise re-hashed at 24 fps, about 0.04 in the mids. Positive grain goes to S and negative grain to A.

**Text guardrail:** A ≤ .35 in corners and ≤ .15 in the lower-third band; S luminance ≤ .06 over content. E1's contrast check runs with this worst case.

**Clean mode:** during `media:play`, the overlay eases to grain .02, vignette .15, no leak and dust at 20%.

**Grade table** (start → end over the scene's p). The leak column is uv · colour · α.

| Scene | Lift S (rgb) | Shade A | CSS sat/sepia/bri | Leak |
|---|---|---|---|---|
| gate | .000 .006 .020 | .30 | .5/0/.85 | none: the logo is the light |
| thisway | .004 .012 .034 → .010 .012 .026 | .25 | .55/0/.9 | horizon (.5,1.05) · Blue→Dawn · .10→.20 |
| walkway | .010 .012 .026 → .030 .020 .008 | .22 | .6→.95/0→.15/.9→1 | vanishing pt (.5,.42) · Lamp Gold · .10→.35 |
| sayings | .022 .013 .002 | .35 | .7/.2/.9 | wall-washer (.5,−.1) · Gold · .20 |
| lamps | .026 .012 .000 | .30 | .85/.25/.95 | active lamp (setSource) · Ember · .30 |
| witnesses | .020 .015 .010 → .032 .022 .012 | .22 | .9/.1/1 | rim behind viewer (edge glow) · Dawn · 0→.25 |
| film | 0 0 0 | .45 | 1/0/1 | door crack (.5,.5) · Gold · .30→0 |
| father | .028 .014 .000 | .28 | .8/.2/.95 | low window (.12,.72) · Ember · .20 |
| song | .028 .014 .000 → .040 .026 .008 | .20 | .8→.95/.15/1 | top flood · Gold · .25 + .2·level |
| table | .030 .012 .000 | .32 | .85/.3/.95 | candle (setSource) · Ember · .30 |
| turn | table → .042 .032 .018 | .32→.12 | →1.05/.1/1.05 | sun behind the crowd (.5,.62) · Dawn · 0→.6, with rays |
| prayer | .006 .006 .008 | .38 | 0/0/.85 | the flame (never desaturated) |
| heritage | .045 .032 .014 | .10 | 1/.1/1.05 | sun corona at the ring · Dawn · .6, with rays |

**[Δ]** The stage subscribes to `scene:progress` itself. `setGrade` stays public for the director to call.

## 4. Dust, gather, flame, sun

**Dust:** `THREE.Points`, with motion in the vertex shader only, drawn as additive soft discs. Counts are 250, 700 and 1600 for tiers 1–3 (8% bokeh, at most 12 px on touch).
- The walkway p drives the z-offset, so dust streams past with the dolly.
- Velocity stretches points vertically, up to 3×.
- `setAudioLevel`, smoothed at 80/400 ms, scales brightness ×1→1.8 and size ×1→1.3. That is the breathing.

**Gather `(x,y)`** on `light:gather`: a 500 ms warm kiss, then a mote flies a Bézier with a trail for 1.1 s into **the pool, which is the gold line's foot point**. Gathered light literally feeds the line. Each arrival emits **[Δ]** `light:pooled {count}`, and the line's opacity rises from .55 to 1. Kept motes (at most 160) orbit the pool.

**Flame `flame(p,{ring?:DOMRect})`.** The `boost` comes from `prayer:hold`.

| p | Stage |
|---|---|
| **0–.55** | Kept motes (≥48) converge on (.5,.40) along vertex-shader curl noise: `mix(orbit, flamePt, ease(p−delay_i)) + curl(pos,t)·(1−p)·amp`. Ambient dust dims to 10%. |
| **.45–.8** | A procedural teardrop SDF with fbm warp and flicker: Dawn core, Gold, Ember edge. Boost scales it ×1.25. |
| **.8–1** | It morphs into an annulus matching E1's ring rect, then crossfades to the DOM ring over .93–1. |

**Sun:** a disc over the DOM would wash out "OF FAITH", so the sun is a **corona**, brightest just outside the ring, with S ≤ .25 inside. It rises from y .9 to the ring centre, so the ring becomes the sun's rim.

## 5. The gold line

**Key find.** In path 9, the 'g' descender *becomes the ring's lower arc*, which ends at an open terminal at about (190,352) in logo units. The script already turns into the circle, so the thread leaves from there.

**Spine** (`src/gl/spine.ts`, hand-authored by E2): one centreline in logo units, in writing order: H (0), e (1), r (3), i (4), t (5), a (6), then the g, descender and lower arc (9) to the terminal. The t swash, i dot, final e (2) and top arc (8) are pen-lift subpaths. The ring is centred near (314,240), r ≈ 137, stroke ≈ 6 (verify with `getBBox`). Points are placed on a 4× dev page and fitted with Catmull-Rom. Acceptance: a 16-unit stroke covers ≥99.5% of glyph pixels.

**Reveal = mask, not morph.** Filled outlines cannot be stroked, so all 14 paths sit under one `<mask>`: the spine (stroke 16, round caps), a circle stroke 14 for the arcs, and two wipe rects (OF FAITH, LEKKI). Path 9 needs no surgery. **[Δ]** E2 supplies `brand/hof-lekki-logo-reveal.svg`, and E1 inlines it. The gate draw is pure CSS: `pathLength="1"` with a dash-offset keyframe.

**Unspool (scene 1).** Concatenate `spine⊕floor` in the inline SVG (`overflow:visible`). The floor runs from the terminal to the viewport foot point, via `getScreenCTM().inverse()`.
- The visible gold string uses a DrawSVG window of `p·Ls → Ls+p·Lf`.
- The mask spine shows `p·Ls → Ls`.

The arc slides out first and **drags g, a, t, i, r, e and H after it**: each letter vanishes where the thread leaves it, like thread off a spool. At p=1 the string ends on the overlay's foot point, and the overlay takes over. No MorphSVG is needed.

The fallbacks are a crossfade (reduced motion) and a feathered gradient wipe (no spine yet).

**The floor line is a fixed overlay.** A document-long SVG hits Safari's layer limits, and per-scene segments seam at the pins.
- One 48-point path runs from foot point F (.5w, 1.02h) to the scene anchor. Anchors are E1's `[data-line]` rects, cached on refresh, so there are no layout reads per frame.
- A meander, `sin(dist·k)·amp·(1−t)`, flows toward you as you walk.
- **Modes:** `floor` (Walkway vanishing point), `underline` (Sayings), `thread` (Lamps), `hidden` (Film), `toward` (after the Turn) and `rewrite` (Heritage). A mode change lerps the 48 points over 800 ms.
- **Strokes**, no SVG filters: a 1.25 px Dawn core, a 5 px Gold glow at α .22, and a scroll-driven glint (`dasharray 2 180`).

**Rewrite.** The unspool runs in reverse: the window goes `Ls→0` and the mask regrows. Then the pen lifts and the top arc draw, then E1's OF FAITH and LEKKI, then the ring handoff.

## 6. The Turn **[Δ]**

**The recommendation is a GL whip pan, replacing E1's CSS-3D room.**

The canvas is already on top, so for about 1.6 s it goes opaque and draws a **cylindrical strip**. With `θ = ease(p)·π`, each column samples `θ+(u−.5)·fov` (π/2.2 desktop, π/3.4 portrait).
- The doors still sits at 0. The shout-out `<video>` sits at π as a muted VideoTexture. A 2048×512 strip of photos and flowers fills the walls.
- **Directional blur** uses 10 x-taps scaled by measured angular velocity: a slow scrub stays sharp and a flick smears.
- A 1.5° roll, a 1.04 zoom bob, and an exposure kiss as the sun enters (leak .9 → .6).
- At p=1 it returns to overlay over E1's flat `<video>` in the same rect, and E3 unmutes.

**Why:** a whip pan is film grammar for "turn around", and it works with any two flat plates the committee shoots. It avoids the iOS CSS-3D risks: camera-plane crossing, seams, flattened `preserve-3d` and video in 3D. A flat-faced cube room risks reading as the rejected card flip, and a panorama needs a 360° shoot.

**Trigger:** commit, not scrub. Local p .3 starts a 1.6 s power3.inOut tween. Scrolling back past .25 reverses it, and the director uses the same tween. Tier 0 and reduced motion get a 600 ms crossfade with a 6% slide.

**API:** `turnPlates({front, walls, back})` is called on `scene:near`, then `turn(p)`.

## 7. Walkway advice for E1

**Keep DOM CSS-3D.** It is one path for all tiers, keeps native tap, focus and captions, and has no sync drift. GL adds the dust stream, the leak and the station kiss.

Rules: animate transform and opacity only; put filters on leaf `<img>` only; no shadows; give stations more than ±2 away `content-visibility:hidden`; keep |translateZ| below perspective − 50 px (Safari flicker); limit images to 1200 px on desktop and 900 px on phone.

## 8. Performance and testing

**Budgets:**

| Item | Budget |
|---|---|
| GPU per frame | ≤3 ms on an iPhone 12 at 1.25 DPR; ≤6 ms during the Turn |
| JS per tick | ≤1.5 ms |
| `gl` chunk | ≤150 KB gz |
| GPU memory | ≤40 MB peak: Turn plates of about 12 MB are loaded on `scene:near` and freed after Heritage; one 720p video texture at most; no mipmaps |

**Test on:** iPhone 11 and 15 (iOS 17–26 Safari and the WhatsApp webview), iPad portrait, Pixel 6a, Galaxy A54, an Adreno 610 phone, M1 (Safari and Chrome), and an Intel iGPU.

**Check:** `?tier=` forcing; the watchdog under a 6× CPU throttle; Low Power Mode staying at tier ≥1; no toolbar resize; context-loss fallback; AA contrast under the worst-case overlay; clean mode; gold-line alignment after rotation and font load; the ring handoff; the Turn on scrub, flick and reverse; and 10 minutes on an iPhone 11 under 40 MB.

## Contract changes

1. Grade is split: GL does lift and shade, and `--g-*` CSS variables carry media filters. The stage self-subscribes to `scene:progress`.
2. New: `setSource`, `turnPlates`/`turn`, `flame(p,{ring})` (boost from `prayer:hold`), and `light:pooled`.
3. A GL whip pan replaces the CSS room. E1 keeps the flat video and the tier-0 crossfade.
4. E2 supplies `hof-lekki-logo-reveal.svg`, and the gate uses its CSS mask draw.
5. The gold line is a fixed overlay under the content, using `data-line` anchors.
6. E2 ships `probe.ts`, `fallback.css` and `grain.png`.
