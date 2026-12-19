# 10 Teardown (Stage 3), 2026-12-18

Teardown only. No site files changed, nothing built, nothing pushed. Template used: `C:\Users\Public\VantageStudio\templates\reference-read.md`, one filled copy per pick. Screenshots are in `docs/hunt/` (files start with `td-`).

Our palette in this doc: Night Ink `#0A1322`, HOF Blue `#1E4982`, Lamp Gold `#E6B56A`, Dawn `#F7D9A8`, Ivory `#F3ECDF`. Type: Cormorant Garamond, Newsreader, Poppins caps.

**Nothing here copies another site's code or files.** I read how each one works so we can write our own.

---

# PICK 1 — Witnesses cards: FC Porto Memorial

## 1. What it is
- **URL:** https://memorial.fcporto.pt/en (also `/` in Portuguese)
- **Date read:** 2026-12-18, in the in-app browser (the "Click to start" screen did register this time), desktop and a 375px phone size. I read the live page, its DOM, computed styles and its own (minified) scripts.
- **One line:** a tribute site for the club's late president, Jorge Nuno Pinto da Costa. Long scroll story, about 48 screens at desktop (page is 36,872px tall at a 768px-tall window).
- **Built with (verified in the page files):** Astro (the `_astro/` folder, one script per section), GSAP plus ScrollTrigger, Lenis (the `lenis` class on `<html>`, a `lenis.js` module), Tailwind classes, plain HTML video, a small custom "motion-text" element for the text reveals, an `image-sequence` module, an `audio-controller` module. The font is GT Super Display (paid, by Grilli Type).

### A correction to the hunt (important)
`docs/09-hunt.md` described this as "one large serif name, small caps role, and slow cross-fading photos behind it". That is only **half right**:
- The **big serif name over a dark photo/video with a small caps line under it** is the **hero** only (name: "Jorge Nuno Pinto da Costa", line: "The President of Presidents"). The background there is **one looping muted video**, not a cross-fade of photos.
- The **witness cards** (the part that matters for us) are **different**: a **split card, one witness per screen**. On desktop the witness's **video fills the left half**, and a **big serif quote sits on the right half** over a dark, dimmed collage. There is **no name and no role** on these cards at all, only the quote and burned-in subtitles. So "name big, role small" is our own addition to this pattern, not something FC Porto does on the cards.
- The "no seams" feeling is real, and the reason is a good one (see motion table, row 3): there is **one persistent background layer** that never changes between cards, and each card fades **in and out through a dark shade**, so no card edge is ever seen.

## 2. Layout & section map (top to bottom)
Seen at 1009 x 768 window. Heights are in screens (1 screen = window height).
| # | Section | Job | Rhythm |
|---|---|---|---|
| 1 | Hero | Name, role line, "Click to start" gate (Lenis is stopped until you click; sound switches on) | 2 screens (hero is 200lvh, text pinned) |
| 2 | Introduction (word-by-word quote: "I am not the President, I assumed the position of President. What I am is a supporter…") | The man in his own words | about 1 screen, plus a small looping video (`history`) |
| 3 | Election / achievements timeline | Dated photos, a counter ("2594 Titles"), drifting photos at different speeds (`data-speed`) | long, about 13 screens |
| 4 | History, Reach, Passing | Video and particles loops, big quotes | long |
| 5 | **Fan tribute: object canvas + 3 video testimonies** (our target) | The tribute objects people left; three fans speak | about 9 screens: each testimony gets 3 screens (300lvh) with 1.5 screens of dark between |
| 6 | Museum, memorial preservation | Closing sequence (5 pinned video steps) | 5 to 6 screens |
| 7 | Footer | credits | short |

## 3. Hero — what leads it
- **Lead:** name-led, over footage.
- **Element order:** small FC Porto logo top left → big serif two-line name (centred, left-lower third) → small uppercase role line → "Click to start" with a small chevron at the bottom.
- **Secondary:** top bar with "Sound on" toggle, EN/PT. Behind: a blurred, cold-graded, slightly out-of-focus black-and-white photograph-like video of the man at a desk (`hero.mp4`, 1440x810, loops, muted until the click).

## 4. Type (measured on the live page, 1009px wide window; sizes are fluid)
- **Display / hero name:** GT Super Display, weight 400, **97.8px** at 1009px wide (CSS `~f(16,30)`-style fluid size), **line-height 0.9** (88px), **letter-spacing -0.05em** (-4.9px). Sentence case. Closest Google font: **Cormorant Garamond** is lighter and more delicate, **Newsreader Display** is closer in weight. Our Cormorant at 500 will do, tracked a little less tight.
- **Witness quote (the card text):** same family, 400, **41.6px / 44.1px** (line-height 1.06), **-0.025em**, max width 544px, left aligned. Opening curly quote mark sits above the first line at 1.66x size, raised.
- **Role / labels:** sans (system stack in their CSS, so the real face is the browser default), **16.9px, uppercase, +0.08em** (1.35px).
- **Small helper text** ("Click to start"): 13.1px, normal case.
- **Body copy** elsewhere: not measured (not on the cards).
> The reference's quote type is big, tight and quiet. Nothing is bold. That restraint is the point.

## 5. Buttons & shapes
- **Primary:** the "Click to start" is plain text plus a thin chevron, **no box, no fill, no radius**. Fades out (0.5 s) on click.
- **Caption toggle** (bottom right of each video): small square button, **radius about 4px (`rounded-sm`)**, black at 48% fill with a 4px blur, 28px square. "Tap to play video" fallback is a full-bleed button over the video if autoplay is refused.
- No pills, no cards with borders, no shadows on the witness cards. The video is a plain edge-to-edge half-screen with `overflow:hidden`.

## 6. Colour
- **Text:** warm off-white, `oklch(0.8757 0.0215 88.93 / .95)`, about `#DEDBCA` (my conversion, estimated).
- **Background:** near black, then cool blue-grey from the footage; the collage shows full-colour club blue and white behind a scrim of up to **85% black**.
- **Accent:** none on the cards. The only colour is the footage and the objects.
- **Gradients / modes:** dark all the way. No light mode.

## 7. Component inventory (keep / adapt / drop for us)
| Part | Verdict | Note |
|---|---|---|
| Split card: media on one side, big quote on the other | **adapt** | Our witnesses are people, not objects. Keep the "one witness, one screen" rule and the half-and-half shape on desktop. |
| Name big, role small (hero pattern) | **keep, move to cards** | FC Porto's cards have none. Ours must, since DAD's committee wants names: it comes from the hero style. |
| Word-by-word blur reveal of the quote | **keep, simplified** | See motion row 5. |
| Persistent background layer | **keep** | Our existing plate/loop layer (`wt-bgwrap`). |
| Dark shade that rises when a card shows | **keep** | This is what kills the seams. |
| Object collage and camera that flies to one object per card | **drop** | We have no pile of cutout objects. Could return later as a "flowers and cards" idea, not now. |
| Burned-in captions (VTT subtitles) with a caption toggle | **keep** | We need captions anyway (quiet mode is a non-negotiable). |
| "Tap to play video" fallback | **keep** | Phones refuse autoplay with sound. |
| Sound on toggle top bar | **already have** | |
| Alternate sides per card (left, right, left) | **keep** | Cheap and gives rhythm. |

## 8. Motion (one row per effect)
All values are read from the site's own script (`03-objects…js`, `hero…js`), so they are real, not guessed. "Scrub" means tied to the scroll bar.

| # | Effect | What moves | Trigger | Feel | Real technique | Buildable? | Cheap-Android cost | Faithful route | Lighter route |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Click to start | Hero button fades (0.5 s); Lenis starts; page glides down one hero-height over **2 s with an ease-out** | click | one deliberate glide | `lenis.scrollTo(h, {duration:2, easing: easeOut})`, GSAP tween | yes, we have Lenis | trivial | same | same |
| 2 | Hero leaves | Title **scales up 3.3x, blurs 12px and fades**; background **scales 1.5x and fades** | scroll scrub, desktop only (`lg`) | like walking forward through the name | GSAP timeline with ScrollTrigger scrub, `power3.inOut` | yes | blur on a big text block is costly on weak GPUs | same on desktop | phone: plain fade, no scale or blur (the site itself only does this on desktop) |
| 3 | **Seamless card change** | Card opacity 0→1 over the first 0.2 of its timeline, **dark shade rises to 85%** over 0.5 while the card is up, then card fades out; the dark layer is the same for all cards | scroll scrub (each card has **300lvh** (3 screens) of scroll, pinned by CSS `position:sticky`, not by GSAP pin) | slow; the gap between cards is deliberately dark and empty (about 1.5 screens) | ScrollTrigger scrub timeline per card; `shadeAlpha` is a value drawn into the canvas | yes | cheap (opacity only) | same | same |
| 4 | **Media reveal** | The video half **slides in from the side** (`xPercent ±100`, 1 s, `power3.out`) while the video inside it **slides the opposite way** (a mask reveal, no seam); alternate sides per card; on phone it slides **vertically** instead | scroll toggle (play once when card reaches the top; it reverses on leaving) | smooth, quick, then still | two nested elements, GSAP | yes | cheap (transform only) | same | same |
| 5 | **Quote text reveal** | Each word starts at y 125%, **blur 12px, opacity 0** and rises into place; **stagger 0.075 s, total 1.75 s** | same trigger as row 4 | soft, as if the words are lit one by one | custom `<motion-text>` element wrapping words in inline-block spans, GSAP `from` | yes, easy | blur on 20 words is fine; on very weak phones drop the blur and keep the rise and fade | same | opacity + y only |
| 6 | Video play and sound | Video starts at 0:00 with **sound on** when the card enters, pauses on leave | scroll enter/leave | n/a | HTML `<video>`, unmuted by script (works because the user has already clicked "Click to start") | yes | video decode: one 1440x810 clip at a time, fine | same | encode lower: 720p on phones |
| 7 | **Background collage camera** | A 2D canvas draws about 157 cutout objects at set positions and rotations; on each card the "camera" **pans and zooms so that card's own object lands in a slot** next to the quote (`power1.inOut`, 1 s, scrubbed). The previous object drops behind, this one goes in front | scroll scrub, **desktop only** (≥ `md`). On phone the camera never moves; the collage stays still and dark | slow drift | custom `<object-canvas>` element, **2D canvas** (not WebGL; I checked the context type), `drawImage` per object, values proxied so any change redraws | no need | heavy-ish redraw of 150 images per frame; that is why phone skips it | n/a, we drop it | static plate with a slow CSS push-in |
| 8 | Collage reveal | Objects appear in one by one at 0.02 s steps | scroll scrub | like a pile growing | GSAP `from` on each object | drop | | | |
| 9 | Frame sequence | A scrubbed image sequence (module present; about 120 to 150 small webp frames of 15 to 60 KB each seen loading) | scroll | n/a to cards | image-sequence on canvas | n/a | | | |

**Reduced motion:** I searched the three section scripts I could read for `prefers-reduced-motion`: **zero hits**. I did not read the shared `motion` module. Best honest read: **FC Porto does not special-case reduced motion** (unverified for the shared code). We will.

## 9. Couldn't capture / unsure
- **Sound** I cannot hear. I only know the video is unmuted on enter from the code (`removeAttribute("muted")`).
- **Real phone**: I only tested the browser's 375px phone **size**, not an actual phone, so frame rate on a cheap Android is **my estimate**, not measured.
- **Continuous motion**: I stepped the scroll and looked at frames, plus read the code's numbers. I did not watch a smooth recording, so the "feel" column comes from the easing numbers plus frames.
- **Sections 3 to 7** (timeline, museum, ending) were not studied in depth. Only section 5 and the hero.
- **GT Super Display** is a paid font. Not usable, and we are not copying it anyway.
- Colour hex is converted from `oklch` by me and is approximate.
- The shared `motion.js` (motion-text, number counters) I did not read in full. Values in row 5 come from the call in the card script.

## 10. Build plan / stages (ours)
Small. About one session of work, no new library. Stage A: restyle the existing `wt-card` into the persistent-plate-plus-shade structure (CSS only). Stage B: name, role and quote reveals. Stage C: captions and play button. Stage D: phone and reduced-motion check.

## 11. Verification note
Our build next to the reference frames in `docs/hunt/td-fcp-*.jpg` at 390 and 1280 wide, plus a screen recording while scrolling slowly. Check: no hard edge between any two cards, no frame where text and a face overlap, quote at least 17px on phone.

### Our version spec: Witnesses
**One witness per screen, no seams, names big.**
- **Structure.** Keep the existing backplate layer (`wt-bgwrap`) fixed behind the whole section. Cards are `position: sticky` 100svh blocks inside a tall wrapper (about 2.2 screens each, much shorter than FC Porto's 3, because we have 12 witnesses). CSS sticky, not a GSAP pin, same as the reference.
- **The no-seam rule.** One dark shade layer (Night Ink `#0A1322`, up to about 80%) sits above the backplate and below the cards. A card fades in through it and out through it. Nothing ever has a card edge. The bright seam the audit saw came from cards having their own background; ours have none.
- **Desktop card.** Left half: the witness's photo (later their clip), 4:5, no radius, no border, with a 1px Lamp Gold hairline only on the inner edge. Right half, vertically in the lower middle: **name in Cormorant Garamond 500, about `clamp(44px, 5.2vw, 84px)`, line-height 0.95, tracking -0.02em, Ivory**; under it **role in Poppins 500, 13px caps, tracking 0.14em, Lamp Gold**; under that, at most one short line of what they said, Newsreader italic 22px Dawn. Alternate photo side per card.
- **Phone card (390px).** Photo on the top 55%, text in the lower third (our rule). Name `clamp(36px, 10vw, 46px)`, role 12px caps (labels only), line 17px minimum. 48px play target. No camera, no canvas.
- **Motion.** Photo slides in from its side 24% (not 100%, we do not want a harsh wipe) with the photo inside counter-moving 8%, 1 s `power3.out`. Name rises 18px and fades with a **soft 6px blur** (phone: no blur), words staggered 0.06 s. Role fades 0.3 s after. The backplate drifts a slow 4% push-in over the whole section. Hold time is the scroll itself; the user is never forced to wait.
- **Play.** Tap to play with sound (never auto-unmuted), captions on by default, a caption toggle, the "Tap to play" fallback. Until the clip arrives, show their photo with a small label "Their film arrives soon" in role style.
- **Reduced motion.** No slide, no blur, no drift: cards simply cross-fade through the shade over 0.4 s, quote visible at once.
- **Copy rules.** No dates, no emoji, no age. Names exactly as in the content file; role is what they are to Lekki.
- **Weak phones.** Opacity and transform only; the photo is a pre-sized webp (about 800px wide); only the card in view gets a `<video>` element.
- **Kids film.** Last, as the pure note: full bleed, no shade, no name card.

---


# PICK 2 — Walkway on phone: Codrops Depth Gallery

## 1. What it is
- **URL:** demo https://tympanus.net/Tutorials/DepthGallery/ · code https://github.com/houmahani/codrops-depth-gallery/ (MIT licence) · tutorial page https://tympanus.net/codrops/2026/03/09/building-a-scroll-reactive-3d-gallery-with-three-js-velocity-and-mood-based-backgrounds/
- **Date read:** 2026-12-18. Demo run in the in-app browser at a 375px phone size (mouse-wheel input, not a real finger). Source files read in full: `Scroll.js`, `Gallery.js`, `galleryData.js`, the background shader and engine settings. **I did not read the tutorial article text itself**; the code is the real spec.
- **One line:** a Codrops demo. Five flower photos stand one behind another in 3D. Scrolling moves the camera forward through them; the page background changes colour to match each flower.
- **Built with (verified in the repo):** Three.js 0.183, Vite, plain JS. **No GSAP, no Lenis.** The scroll is its own code (see below). Background is a small fragment shader.

### The "stalled after the 4th image" question: answered
**Not a bug.** The demo has exactly **five** images (`flower-01` to `flower-05`, labelled golden, violet, afterglow, cobalt, meadow) and the scroll is **clamped** at the last one (camera stops 5 units short of plane 5). I scrolled to the end: the 5th ("meadow") is reached and the scroll simply stops there; scrolling back up works. Later images do not exist, and the per-image tint **does work**: I saw cream (golden) → mauve (violet) → blue-slate (afterglow) → green (meadow) in my frames. I did not get a clean still of "cobalt" on its own, only a blend, so its tint is confirmed from the data file (`#5b9bc2`) rather than a clean frame. The earlier run probably just stepped the scroll in jumps too small to reach the end.
Another lesson from that: **the demo has no way out**. At the end the page does not hand over to normal scrolling. That is fine for a demo and wrong for us.

## 2. Layout & section map
One full-screen canvas, no sections. Over it, a small header (title, links), and at the bottom a "colour chip" label per image (word, CMYK/RGB/HEX/PMS numbers, a colour dot). Nothing else. One screen total.

## 3. Hero — what leads it
- **Lead:** photo-led. One image fills about 60% of the screen height, centred (phone) or pushed left/right (desktop, per-image x offset ±0.7 to 1.0 world units).
- **Order:** header (top, small) → photo → colour chip (bottom, small).
- **Secondary:** a soft, slowly drifting two-blob colour glow plus film grain behind everything.

## 4. Type (measure it)
- All text is a small uppercase tracked monospace-like UI face (`--ui-font`, the exact face is not in the CSS I could see). Sizes **9 to 12px**, **tracking +0.08em**, uppercase. White on the dark moods and `#2e2e2e` on the light moods (set per image).
- No display type. For us the type comes from our own set (Cormorant, Newsreader, Poppins caps), so there is nothing to copy here.
> Note 9 to 12px is below our 17px phone floor for body text. Labels only is OK.

## 5. Buttons & shapes
No buttons. Photos are **plain rectangles, no radius, no frame, no shadow.** Keep that: it matches our "thin gold rule, no drop shadow" rule.

## 6. Colour
Per image, the page tint is three colours: **background**, **blob 1**, **blob 2**. Examples from the file: golden `#fffaf0` / `#ffdf94` / `#fce7c4`; violet `#fffaf0` / `#d29a41` / `#bb96af`; afterglow `#5f81ab` / `#f88b8d` / `#cfbbdd`; cobalt `#5b9bc2` / `#ffaa00` / `#00e1ff`; meadow `#7d936e` / `#fdd895` / `#a5b599`. The mood is **sampled one plane ahead of the camera**, so the colour starts to change before the next image arrives. Blobs are softened 35% toward the background, strength 0.9, grain 0.04.
- **Spread:** full multi-colour, chosen to match each photo. For us: the tint is **our blue-to-gold clock**, not the photo's colour (see spec).

## 7. Component inventory (keep / adapt / drop)
| Part | Verdict | Note |
|---|---|---|
| Depth stack of planes along z, camera walks through | **adapt** | The idea, with CSS 3D instead of WebGL (see 8). |
| Only two planes visible at once, cross-blended | **keep** | This is what keeps faces whole and one at a time. |
| Per-image mood tint, sampled one step ahead | **keep** | Maps to our light clock. |
| Animated two-blob background + grain shader | **adapt** | Pre-painted gradient layers cross-faded on weak phones; real shader only on tier 3. |
| Pointer parallax (planes shift up to 0.16 / 0.08 units) | **drop on phone, keep on desktop** | No pointer on a phone. |
| "Breath": planes tilt and scale up to 3% with scroll speed | **adapt** | A 2 to 3% scale pulse tied to scroll speed works anywhere. |
| Velocity luminance lift on the background (+0.10) | **drop** | Not needed. |
| Hijacked wheel and touch (`preventDefault`) | **drop** | See 9: it breaks Skip, native scroll, accessibility. |
| Colour chip label (CMYK, PMS) | **replace** | Our caption (what DAD carried, never a date). |
| Debug panel (press D) | **drop** | |

## 8. Motion (one row per effect)
| # | Effect | What moves | Trigger | Feel | Real technique | Buildable? | Cheap-Android cost | Faithful route | Lighter route |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Walk through | Camera z moves along the stack; planes 5 units apart | wheel or touch drag, **virtual scroll** (touch speed x1.8, wheel x1) | smooth: target value chased with `lerp 0.08` per frame (about 0.5 s to settle) | Three.js camera position, `scrollTarget` → `scrollCurrent` | yes | WebGL, 5 small textured planes, DPR capped at 2 (`min(devicePixelRatio, 2)`): light for WebGL, but the context + shader + 5 textures are not free on 2 GB phones | the code is simple enough to reproduce | **CSS 3D** (below, proven) |
| 2 | One image at a time | Only the current and next planes have opacity; each target opacity = 1 − blend or blend; opacity chased with lerp 0.14 | scroll depth | gentle cross-fade, ghosts overlap briefly mid-way (I saw it) | `MeshBasicMaterial` opacity per plane | yes | cheap | | opacity per card |
| 3 | Mood tint | Background colour and blobs blend to the next image's | scroll depth (sampled 1 plane ahead) | slow, atmospheric | fragment shader uniforms `uBackgroundColor`, `uBlob1/2Color`; blob centres drift on sine curves; grain from a hash | yes | full-screen fragment shader every frame: the costliest part on a weak phone | | stacked gradient layers, cross-fade opacity (no repaint) |
| 4 | Breath and drift | While scrolling fast: planes tilt up to 0.045 rad, scale +3%, y drifts ±0.05; decays when you stop | scroll velocity | alive, never jumpy | velocity = smoothed (0.12) difference of `scrollCurrent` | yes | cheap | | scale on the current card |
| 5 | Pointer parallax | Planes shift with the mouse | pointer | subtle | per-frame lerp 0.08 | n/a on phone | | | desktop only |
| 6 | End stop | Scroll clamped so the camera rests 5 units in front of the last image | at end | dead stop | `clamp(scroll, min, max)` | | | | we continue to the next scene |

**Reduced motion:** the demo does **not** check `prefers-reduced-motion` (searched the CSS and JS I read). Ours must.

### How to get the same feel with CSS 3D + GSAP, no WebGL (proven, see `docs/hunt/td-css3d-proof.html` and `td-css3d-proof-strip.jpg`)
I built a throwaway test page (stand-in colour blocks, no real photos, no libraries). Result in headless Edge on the real GPU: one card at a time in a perspective stack, each card **grows toward you and slides out to its own side while it fades**, the next one rises out of the depth, the background colour moves blue → gold. Only `transform` and `opacity` change per card, so nothing repaints.
How it works (our own formula, not Codrops code):
- Stage `perspective: 900px`, `perspective-origin` slightly above centre. Position `p` runs 0 to (cards − 1).
- For each card, distance `d = i − p`. Ahead (`d ≥ 0`): `translateZ(−d × 520px)`, opacity `1 − (d − 0.1) × 1.8` (clamped). Passed (`d < 0`, `k = −d`): `translateZ(k × 700px)`, `translateX(±k × 70vw)`, opacity `1 − (k − 0.1) × 3.2`. The 0.1 gives each card a short **hold**.
- The steep fade-out for passed cards (3.2 vs 1.8 for arriving ones) is what **stops two faces overlapping**. My first version (gentler fade) showed two cards overlapping mid-move, exactly the Curve Gallery fault from the hunt. It is fixed in the file.
- Tint: five colour pairs interpolated by `p`. In the test I painted this as one radial gradient (cheap for a test). **On a cheap Android that repaints a full-screen gradient every frame, so the real build must pre-paint one gradient layer per photo and cross-fade their opacity instead** (not tested on a phone).
- Driven by GSAP ScrollTrigger `scrub` over a sticky `100svh` stage with Lenis on desktop and native scroll on phone (same as the rest of our site), not by hijacked touch.

## 9. Couldn't capture / unsure
- **Real phone touch.** Mouse-wheel only, at a phone-sized window. The demo's touch path (`touchmove` with `preventDefault`, x1.8) was read in code, not felt.
- **Frame rate.** Not measured anywhere. All cost claims are estimates from what each page uses. My CSS 3D proof ran in headless Edge on this laptop's GPU, which says it is correct, not that it is fast on a cheap Android.
- **Cobalt (image 4) alone**, only seen blended.
- **Tutorial article text** not read. **Exact UI font** not identified.
- Did not test devices that report a small viewport with a browser toolbar that resizes (`svh` vs `vh`); our CSS needs `svh`.
- The proof uses colour blocks, so **photo focal points, caption fit and face safety on our real photos are untested.**

## 10. Build plan / stages (ours)
A. Replace the current narrow "card list" with the sticky depth stage (CSS 3D), phone first. B. Per-photo tint layers on our clock, and the lit/unlit scrim. C. Captions and tap-to-open. D. Desktop corridor keeps its own existing design (the audit says "keep", only fix captions and focal points). E. Optional tier-3 shader background. Small to medium. Stages A to C are the job.

## 11. Verification note
Phone 390 frames at positions 0, 0.5, 1, 1.5 … 5 per photo set, next to the proof strip. Check: no two photos bright at once, no face cropped (focal point per photo), caption never over a face, tint matches the clock, reduced-motion version is a plain stack of photos.

### Our version spec: Walkway on phone
**Depth stack, one photo at a time, grows toward you, exits to its side, tint follows our light clock.**
- **Stage.** A tall wrapper with `height ≈ (photos × 70svh) + 100svh`, and a sticky `100svh` stage inside. GSAP ScrollTrigger scrub maps scroll to `p` (0 to n−1). Native touch scroll, no `preventDefault`. Lenis stays off on touch (as `scroll.ts` already has it).
- **Cards.** 4:5 photo at `62vw` (max 340px), rectangular, 1px Lamp Gold rule, no shadow, centred slightly above middle. `object-position` per photo from a **focal point field in the content file**; DAD's face must be inside the safe middle 60%.
- **Motion per card:** the formula above. Slide direction alternates left/right. Hold 10% of each step, so a photo rests while you read.
- **Lit / unlit.** Unlit: a Night Ink `#0A1322` scrim at about 45% over the photo plus slight desaturation (pre-baked second image or an overlay, **not** an animated CSS filter, which repaints). Lit (centre of the screen): scrim fades to 0 over the hold. Matches "photos are desaturated and lifted when unlit and turn full colour when lit".
- **Tint (the clock).** Background layers, pre-painted, cross-faded: pre-dawn **Night Ink → HOF Blue** for the first photos, then **HOF Blue → a warm dusk** , ending **Lamp Gold → Dawn** at the last one. Never the photo's own colours. A faint grain overlay (we already ship `grain.png`).
- **Caption.** Lower third, under the photo, Newsreader 17 to 19px Ivory (never smaller than 17px), one line of what he *carried* (no dates), a 12px Poppins caps label in Lamp Gold above it ("A season of ministry" style, never a year). Caption fades in only while its photo is lit.
- **Breath.** The lit card scales up to +2% with scroll speed (ScrollTrigger velocity), settling in 0.4 s. Off for reduced motion.
- **Weak phones (tier 1):** exactly this; nothing else needed. Only 3 cards exist in the DOM at once (previous, current, next); images pre-sized to 800px wide webp.
- **Tier 3:** optionally swap the gradient layers for the existing stage's shader glow. Not needed to ship.
- **Reduced motion:** a plain vertical list of the same photos and captions, each full width, no 3D.
- **Tap always suffices:** tap a photo for its fuller caption; "Skip to the doors" stays in the chrome, so no scroll lock ever.
- **Never overlap faces.** Verified in the proof by the 3.2x fade-out on passed cards.

---

# PICK 3 — Gold line: Codrops curved path + One Thread lane rule

## 1. What it is
- **URLs:** https://tympanus.net/codrops/2025/12/17/building-responsive-scroll-triggered-curved-path-animations-with-gsap/ (article, by Ross Anderson, 17 Dec 2025, from work on a Lando Norris site) and https://ysuriadesign.co/ ("One Thread", Awwwards Site of the Day, 14 Dec 2026).
- **Date read:** 2026-12-18. Codrops: the whole article text with its code (I did not open the CodePen demo; all the logic is printed in the article). One Thread: opened in the in-app browser after "Enter muted", scrolled through the first chapters (screens kept in `td-onethread-lane.jpg`).
- **One line:** (1) a way to move an element along a curve built from measured page positions, that rebuilds on resize; (2) a site where a glowing thread is the whole route and words sit in the corners.
- **Built with:** (1) GSAP, ScrollTrigger, MotionPath, SVG, vanilla JS (stated in the article). (2) One WebGL canvas (the page has one `<canvas>`, no GSAP/Three globals exposed); Geist font; native page scroll about 16,900px tall at a 768px window. The thread's code I did not read.

### What the Codrops article is, and is not
It is **not a line-drawing effect**. It moves an **image along** a curve between **three anchor spots**, resizing it as it goes. The curve is drawn (as a red debug line) only while building. For us this means:
- **Take:** measure anchors from the real layout → build a cubic Bezier path string → rebuild on resize (`invalidateOnRefresh: true` plus a 200ms resize debounce). Same curve shape on any screen.
- **Take:** auto control points that make S-curves (CP at 80% / 30% of the vertical distance, straight above and below each anchor).
- **Take:** `gsap.matchMedia()` for reduced motion: jump to the end state.
- **Not in the article, we add:** drawing the line itself (stroke dash offset reveal) and the head glint.
- **Skip:** the drag-the-control-points configurator (a dev tool).

## 2. Layout & section map
- **Codrops demo:** one hero section, three position markers, one moving element. Short.
- **One Thread:** chapter counter 00/06 top centre, a chapter list top right, a "Sound" toggle, "Scroll" hint, the thread in the middle of the screen, buttons ("Book a call", "Visit basic portfolio") bottom right. Six chapters.

## 3. Hero — what leads it
- **One Thread:** thread-led. A glowing red cross-hair of light fills the centre of the first screen; the headline sits **bottom-left**, small, on a rock-dark scene.
- **Order:** HUD top → thread centre → headline bottom-left → buttons bottom-right.

## 4. Type (measured, One Thread, 1024 x 768 window)
- Geist (a sans), 12px for labels; **chapter titles 51.2px**, hero headline about 33.8px, the closing line 61.4px.
- **Every text block starts at x = 33px**, the same left margin. Max block width 250 to 662px of a 1024px screen. Text sits in the **lower third, left**. Never in the middle column.

## 5. Buttons & shapes
Pill-shaped small buttons (bottom right). Not our look; ignore.

## 6. Colour
One Thread: black, with one red glow (`red thread`), and a green scene for chapter 2. The **thread colour changes with the chapter**; text stays white. For us: Lamp Gold `#E6B56A` core `#F7D9A8`, glow `#E6B56A`, a rare bright glint `#FFF4DF` (our existing code already uses these).

## 7. Component inventory (keep / adapt / drop)
| Part | Verdict | Note |
|---|---|---|
| Path built from measured anchors, rebuilt on resize | **keep** | |
| S-curve control-point formula | **keep** | |
| Scroll-scrub with `invalidateOnRefresh` | **keep** | |
| The **lane rule**: line in the middle column, all words pinned to a gutter | **keep, make it our law** | |
| Chapter counter / HUD | **drop** | Our chrome already has Skip / Chapters. |
| Thread as WebGL with motion blur | **drop** (heavy) | Our line is SVG. |
| Moving image along path (Codrops' actual demo) | **adapt** | Use MotionPath only for the small bright head ("lamp") riding the line, if wanted. |
| Drag-to-edit configurator | **drop** | |
| `matchMedia` reduced motion | **keep** | |

## 8. Motion (one row per effect)
| # | Effect | What moves | Trigger | Feel | Real technique | Buildable? | Cheap-Android cost | Faithful route | Lighter route |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Travel along curve (Codrops) | element's x/y and width/height along an SVG path | scroll scrub over the section, `ease: none` | direct, tied to your thumb | `gsap.timeline` + ScrollTrigger `scrub:true` + MotionPath plugin, size lerped in `onUpdate` | yes | cheap (transform; but width/height changes cause layout, so scale instead) | as in the article | use `scale`, never animate width/height |
| 2 | Rebuild on resize | positions re-measured, path rebuilt, timeline killed and recreated | window resize, debounced 200 ms | invisible | `getBoundingClientRect`, `invalidateOnRefresh` | yes | fine | | |
| 3 | Reduced motion (Codrops) | element jumps to its last position | media query | n/a | `gsap.matchMedia()` | yes | | | |
| 4 | **Thread = the route (One Thread)** | the camera flies along the thread; chapters 00 to 06; blur streaks between chapters | scroll | fast, cinematic | WebGL | not for us | heavy | | our line stays SVG |
| 5 | **Lane rule (One Thread)** | nothing: the layout is built so text and thread never meet | always | calm | layout design, not code | yes | free | | |

**Reduced motion:** Codrops article says to do it and shows code (and admits their own live site did not). One Thread: unknown, I did not test.

## 9. Couldn't capture / unsure
- **Codrops live demo** (CodePen) not opened; everything above is from the article's printed code.
- **One Thread internals:** WebGL, so I could not read how its thread is built; I saw only the first 3 chapters, in a mouse-wheel scroll; its sound was left off. I measured text positions on the page at one window size only. **Phone layout of One Thread not checked.**
- **Why our line crosses text today (read from our code, not the reference):** `src/gl/goldline.ts` keeps the line as a **fixed screen overlay** and then tries to cut rectangular holes around text every other frame (re-collecting the avoid list only every 16 frames, max 28 boxes, ignoring anything bigger than 55% of the screen, skipping word-split text until its first word shows). Text is moving while the holes lag: that is the mismatch behind the audit's "crosses text and faces". It is a reactive fix to a layout problem.

## 10. Build plan / stages (ours)
A. **Lanes in the layout first** (CSS, per scene: where text lives, where the line lives). B. Line in **document space**, built from lane anchors, rebuilt on resize and when fonts/images settle. C. Static keep-clear mask for whatever the lanes could not avoid. D. Head glint, "unspool" and "rewrite" handovers keep their existing scene logic (these audited as "fix", not "replace"). Medium: the line system touches every scene, so do it as one change, then check every scene.

## 11. Verification note
For every scene at 390 and 1280: screenshot where the line is fully revealed and run a script that samples the path (like the proof does) against every text block and face; the count must be 0, plus a human look.

### Proof: lanes beat holes (`docs/hunt/td-goldline-proof.html`, `td-goldline-proof.jpg`)
A throwaway page with five stand-in scenes (text bottom, a face block on the same side, line in the opposite gutter): the page builds the path from lane anchors, measures it against every text and face box, and prints the count.
- **Phone, one left gutter lane:** 0 of 401 samples touch text or a face.
- **Desktop, alternating lanes, crossings in the empty middle band of each scene:** 0 of 401.
- **My first desktop attempt**, with the lane on the wrong side, gave **157 of 401** samples inside text or faces. The soft static holes hid it, but only as a fade. **Lesson: fix the layout (lanes), use the fade only as a last resort.**
- Caveat: stand-in blocks, static layout, one browser. Real scenes with revealing text and media loading will move boxes; the rebuild hook has to run after fonts and images settle (`ScrollTrigger.refresh`).

### Our version spec: the gold line
**The line is the path. Text and faces keep out of its lane. If they can't, the line steps aside softly.**
1. **Lanes (design rule, per scene).** Every scene gets a *line lane* and a *text lane*. Phone (390px): the line runs in a **left gutter about 28px wide (x ≈ 14 to 42px)**; all text starts at 56px or more; faces and cards live right of the gutter. Desktop: the line takes the side opposite the scene's text and photo and swaps sides between scenes, crossing over only through the **empty middle band** of a scene (in my test, between the photo bottom and the text top). Lane widths and sides sit in the content file so a scene can set them.
2. **Document space, not screen space.** Replace the fixed overlay with an SVG that is as tall as the page and **scrolls with the content**. Then the line and the text move together and cannot slide into each other. (Tradeoff: the line is no longer pinned "underfoot" at a fixed screen height; instead you travel along it. This fits "the line is the way you walk". The existing unspool at the start and the rewrite at the end are scene-local and can keep their current code.)
3. **Path.** Anchors come from `[data-line]` markers already in the scenes (they exist today). Between anchors: cubic S-curves with control points straight above and below each anchor (Codrops formula, about 0.5 of the vertical gap). Rebuild on resize and after fonts/images settle (debounced 200ms), with `invalidateOnRefresh`.
4. **Reveal.** Stroke dash offset driven by ScrollTrigger scrub (or by scene progress), plus a bright head (a small `#FFF4DF` dot with a glow) that rides the drawn end; the reveal keeps ahead of the viewer's eye by about 55% down the screen. Core stroke 2px `#F7D9A8`, glow stroke 9px `#E6B56A` at 25%. On phone, no blur filter on the line itself.
5. **Step aside (the fallback).** Build once per layout, not per frame: sample the path, list every text block and face it touches (14px padding). Put those boxes into a **static feathered mask** (blurred soft rectangles, as in the proof) on the line. Result: the line fades out softly before text and returns after it. No per-frame measuring, so it cannot lag. For word-by-word reveals, reserve the block's final box from the start.
6. **Faces.** Faces are never crossed: if a face lies in the lane, the lane moves (rule 1). The mask is only for text that wraps unexpectedly.
7. **Our colours.** Core Dawn `#F7D9A8`, glow Lamp Gold `#E6B56A`, glint `#FFF4DF`. It grows warmer and brighter as the light clock advances (the existing `light:pooled` brightness hook can stay).
8. **Reduced motion.** Fully drawn line, no head, no draw-in; it still keeps its lanes.
9. **Weak phones.** SVG with 2 strokes and 1 static mask: no WebGL, no per-frame DOM reads. Hits only `stroke-dashoffset` and the head's transform.
10. **Where it hands over.** "This Way" unspool and the "Heritage" rewrite keep the current spine/terminal code; the new system takes over after the unspool ends and before the rewrite begins.

---

# Summary in plain words

1. **Witnesses (FC Porto).** The hunt had it half wrong. The real witness cards are **video on one half, a big quiet quote on the other**, with no name or role at all. The "no seams" feeling is real and simple: **one background that never changes, and each card fades in and out through a dark layer**, so you never see a card edge. Our version keeps that, adds the big name and small role that we need, and uses a phone-safe fade (opacity and movement only). Small job.
2. **Walkway on phone (Depth Gallery).** The demo is not broken: it has only **five** images and it stops at the fifth by design. The tint per image does work. But it hijacks touch scrolling and uses WebGL. I tested a **plain CSS 3D version** (no WebGL, no library): one photo at a time, each grows toward you and slides out, background moves blue to gold, and it fixed the "two faces overlap" problem. It is proven on this laptop only, not on a phone.
3. **Gold line (Codrops + One Thread).** The Codrops tutorial moves a picture along a curve, it does not draw a line, so we take its **method** (measure the page, build the curve, rebuild on resize), not its look. The real fix is One Thread's **lane rule**: give the line its own lane and keep text out of it. My test page shows lanes give **0 collisions** where a wrong lane gave 157, and why our current line crosses text: it is a fixed overlay that reacts to moving text too late. Our version puts the line in the page itself and works out the soft fade once, not every frame.

**Not done / not verified:** nothing measured on a real phone (all cost talk is estimates); no sound heard; the Codrops curve demo and the Depth Gallery article text were not opened; One Thread was only seen on desktop. No Cloudflare or bot check came up this time, so nothing was bypassed. Nothing was built into the site, nothing pushed.

**Files:** `docs/10-teardown.md`, plus in `docs/hunt/`: `td-fcp-*.jpg` (7 FC Porto frames, desktop and phone), `td-depth-phone-strip.jpg`, `td-css3d-proof.html` and `td-css3d-proof-strip.jpg`, `td-onethread-lane.jpg`, `td-goldline-proof.html` and `td-goldline-proof.jpg`.

---

# ROUND 2 (same day): the doors and the Turn

Same rules. Two teardowns, each in the template headings. Where a heading has nothing new to say, I say so in one line.

# PICK 4 — The doors and the light behind them: Codrops layered zoom (Telescope style), plus our own design

## 1. What it is
- **URL:** https://tympanus.net/codrops/2025/10/29/building-a-layered-zoom-scroll-effect-with-gsap-scrollsmoother-and-scrolltrigger/ (by Joffrey Spitzer, rebuilding the Telescope site's effect).
- **Date read:** 2026-12-18. The whole article and its printed code. I did not open the live demo or the original Telescope site.
- **One line:** scroll shrinks a headline into two halves that slide apart while a masked picture grows in the gap and trailing copies of it zoom in behind.
- **Built with (stated in the article):** GSAP, ScrollSmoother, ScrollTrigger (all free now), plain CSS 3D and a CSS variable.

### What it is, and is not (important)
**It is not doors, and it has no light.** The hunt said "panels slide apart and you travel into what is behind". What it really does is a **split headline** ("for the" slides left, "planet" slides right) while **an image scales from nothing to full screen between them**. That is the useful part: *two halves part, and something grows through the gap, driven by one number.* I found **no live site with doors parting onto a room of light** (hunt said the same). So for the doors the honest answer is: **we design it ourselves**, borrowing the one-number idea from here, and I tested it (see "Proof").

## 2. Layout & section map
One pinned section, about 2 screens of scroll: floating small images in 3D → big image + split text → layered zoom. Short.

## 3. Hero — what leads it
Text-led, then image-led. Order: scattered small images fly toward you (`z` up to 100vh, staggered from the centre) → big image grows in the gap between the text halves → text halves leave.

## 4. Type
Not specified in the article (demo text is a big two-word headline). Nothing to copy. Ours: Cormorant for the door-side words ("DAD, look behind you"), Poppins caps for labels.

## 5. Buttons & shapes
None. Images are plain rectangles; the main subject is cut out by a PNG **mask** (`mask-image`, `mask-size: cover`).

## 6. Colour
Demo images only. For us: doors **HOF Blue `#1E4982`** darkened to about `#102447`–`#183A6B`, gold rule `#E6B56A`, light **Dawn `#F7D9A8`** with a hot centre `#FFF7E6`.

## 7. Component inventory
| Part | Verdict | Note |
|---|---|---|
| One scrubbed `--progress` number drives everything (image scale, text offsets) | **keep** | Clean and cheap; also easy to reverse. |
| Split halves sliding apart (`-66vw + 100%` and the mirror) | **adapt** | Our halves are door leaves that swing, not slide. |
| Image grows in the gap (`scale(var(--progress))`) | **adapt** | Becomes the light growing in the gap. |
| 6 trailing copies at scale 1, .85, .6, .45, .3, .15, each blurred 2px, then all animate to scale 1 and blur 0 (staggered) | **adapt, lightly** | The "trail" is a nice depth trick for the push-through; limit to 3 copies on phone. |
| Masked subject cut-out | **drop** | We have no cut-out subject. |
| Floating small images with `z` stagger | **drop** | |
| ScrollSmoother + `normalizeScroll` | **drop** | We use Lenis (and native on touch). |

## 8. Motion (one row per effect)
| # | Effect | What moves | Trigger | Feel | Real technique | Buildable? | Cheap-Android cost | Faithful route | Lighter route |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Small images fly forward | 10 images, `z: 100vh`, stagger 0.2 from centre | scroll scrub, pinned | smooth, `power1.inOut` | CSS `perspective: 100vh`, GSAP | yes | OK | | n/a (dropped) |
| 2 | Image grows, text parts | `--progress` (eased `power1.inOut`) sets image `scale` and the two text offsets | scroll scrub | one coordinated move | CSS variable + `calc()`, set in `onUpdate` | yes | cheap (transform only); but writing a CSS variable each frame re-resolves styles on the whole subtree: write it on the smallest wrapper | | set transforms directly in GSAP |
| 3 | Layered zoom trail | 6 masked copies scale up to 1 over `duration 1` from t=0.4, blur 2px → 0 from t=0.6 | scroll scrub | depth, a comet tail | GSAP timeline, CSS `filter: blur` | yes | **blur on 6 full-screen layers is heavy on weak phones** | | 3 layers, no blur, opacity trail instead |
| 4 | Smooth scroll | ScrollSmoother `smooth: 1.5` | wheel | soft inertia | GSAP plugin | we use Lenis | | | |

**Reduced motion:** the article does not mention it.

## 9. Couldn't capture / unsure
- Did not open the demo or Telescope itself, so **no frames, no feel check, no phone check**: all cost and feel lines are from reading the code.
- No real "doors onto a room of light" reference exists in what I found. The doors design below is **ours, proven only as a colour-and-gradient test in headless Edge on this laptop**, with no real photos, no room behind the light, and no phone.
- Sound (the creak, "door into reverb bloom") not touched; it stays on the existing `fx.sfx('door')`.

## 10. Build plan / stages
A. One door component used by both Film and the Turn (same leaves, same light), driven by one 0 to 1 number. B. Light stack. C. Push-through. D. Tier 0 / reduced-motion fallbacks. Medium. Replaces both `fl-door` and `tn-leaf` today (the audit marks both **replace**).

## 11. Verification note
Frames at p = 0, .08, .25, .4, .5, .7, .9 on phone and desktop next to `td-doors-proof-strip.jpg`. Check: no hard edge anywhere in the light, no flat rectangle at any frame, leaves match between Film and Turn, and a real photo or a room silhouette is visible through the gap once.

### Proof: doors and light (`docs/hunt/td-doors-proof.html`, `td-doors-proof-strip.jpg`)
Plain CSS, no library, no images. Seven frames: closed → thin crack of light → leaves swing → light grows with the gap → push-through to a Dawn-coloured white-out.
- It reads as **light with depth**, not a lit card, because it is five layers: a **bloom**, **rays** (a conic gradient, masked and softened), a **floor spill** (an ellipse, never a rectangle), **dust specks**, and **rim light** on the inner edge of each leaf that grows as they open.
- **My first version had a flat horizontal edge** (the floor spill was a rectangle whose top was not faded): the same "flat card" fault the audit found. Fixed by making every light shape a radial gradient that fades to transparent on all sides. Rule for the build: **no light shape may have a straight edge.**
- Caveat: the "room" behind is only a dark gradient. The reveal will land harder with something in it (see our version).

### Our version spec: doors and light (Film and Turn share it)
**Two tall leaves, one number, light that has depth.**
- **One component, one number.** `door(p)` for p from 0 to 1, used by both scenes. Reduced motion: the leaves fade and the light is simply on.
- **Leaves.** Two tall panels in HOF Blue to deeper Blue (`#183A6B` to `#102447`), 1px Lamp Gold rule at 55%, an inset panel line at 30%. **No brown, no flat painted plate**: the audit rejected brown panels, and we should stop cutting leaves out of a painted picture. Hinged on the outer edges with `perspective`, swinging to about 98°.
- **Beats.** p 0 to .10 **a crack of light** appears down the middle (this is the "something is behind there" beat). .10 to .60 the leaves swing open, **darkening as they go** (brightness to about 45%) and gaining a **rim glow** on their inner edges. .60 to 1 push-through: the scene scales up about 6x from the doorway centre and a Dawn veil takes over, handing to the next scene (the film frame, or the whip-pan).
- **Light stack (back to front).** (1) Bloom: radial gradient `#FFF7E6` → Dawn `#F7D9A8` → Lamp Gold at 55% → transparent, scale tied to the gap. (2) Rays: narrow bright wedges (about 1.6° of every 7°), alpha about .28, softened by a 1.5px blur, slowly turning. (3) Floor spill: a wide ellipse at the doorway's feet, widening with the gap. (4) Dust: a few soft specks drifting up. (5) Rim light on the leaves. Everything fades out at its edges.
- **Give the light something to light.** In the gap, show a **dim room**: a long perspective floor line and two or three pew or column silhouettes, or a real photo of the walkway interior, so the light falls on a place. This is not tested; needs one real photo from the committee.
- **Colours.** Dawn and Lamp Gold only. No green or yellow fringe (the Heritage sun artefact the audit found): keep rays and bloom as plain gradients, no lens-flare shader.
- **Weak phones.** Only `transform`, `opacity` and static gradients. The rays layer is one element; the trail copies from Telescope are cut to 0 to 2.
- **Sound.** Keep the creak on the crack and the "reverb bloom" on the push-through (the existing cues).

---

# PICK 5 — The Turn: FC Porto's crowd landing + One Thread's whip

## 1. What it is
- **URLs:** https://memorial.fcporto.pt/en (the "passing" and "ceremony" sections); https://ysuriadesign.co/ (the blur between chapters, seen earlier); https://tympanus.net/Tutorials/CurveGallery/ and https://github.com/gaspoorf/curve-gallery (code read).
- **Date read:** 2026-12-18. FC Porto: live page, its script for this section and frames at three scroll positions. One Thread: seen in the earlier hunt and this session; its blur is WebGL and I did not read it. Curve Gallery: the whole `main.js` (the demo page loaded fine this time; no bot check).
- **One line:** how a site lands you on a real crowd without it looking like a collage, and how the camera gets from "behind" to "in front".
- **Built with:** FC Porto: GSAP ScrollTrigger scrub, HTML `<video>`, `mix-blend-mode: screen`, CSS filter. Curve Gallery: Three.js 0.184, GSAP Observer, 500 small planes on a spline.

### What the three references really are
- **Curve Gallery does not turn the camera.** I read the whole file: the camera only **moves along a curve**; there is **no rotation, no `lookAt`**. The hunt's idea ("a path can end with a 180° yaw") is **not supported by this code.** It is out as a turn reference.
- **One Thread:** a blurred camera swing between chapters, WebGL. Not read.
- **FC Porto "passing":** the useful one. A **real crowd video under a grey grade**, a centred two-line serif statement over it: "His passing on February 15th, 2025, cemented this legacy forever." That is **a landing on a real crowd without tiles**.
- Our own **current whip-pan already works** per the audit (blurred frame, then landing). The faults are the **landing** (a patchwork of portraits, no sun, no walking) and the **doors** (round 2 pick above). So this teardown is about the landing, not the pan.

## 2. Layout & section map (FC Porto, the passing section)
About 4 screens of scroll (`400lvh`, pulled up by 75lvh): previous section's background fades out → crowd background fades in → statement text appears and rises → a second "ceremony" video fades in from blur → the section ends. Order: **statement first, then the second footage.**

## 3. Hero — what leads it
Text over footage: centred statement, no name, no button. The crowd is **lower half-lit** (raised scarf, heads), the top is grey mist: there is a horizon, so the eye rests on the middle.

## 4. Type (measured on the same site, 1009px wide window)
Same GT Super Display as the cards (400, tight tracking). The statement is centred, two lines, about the same size as the quote text (about 42px at that width; I did not re-measure this one). Ours: Cormorant Garamond 500, centred, `clamp(34px, 8vw, 64px)`.

## 5. Buttons & shapes
None on this section.

## 6. Colour
Cold grey-green grade, near-black bottom, cream text. Ours must be the opposite mood: **warm gold on faces from behind**, and that is the single place where the site turns to full dawn.

## 7. Component inventory
| Part | Verdict | Note |
|---|---|---|
| Real crowd footage as the whole backdrop | **keep, needs the filmed shot** | There is no honest substitute (see Production ask 1). |
| Base crowd video at **40% opacity** + a second "particles" video on top with `mix-blend-mode: screen` | **adapt** | A second light layer (dust, sun haze) screen-blended over the footage. Cheap way to add a sun glow and floating dust without touching the footage. |
| Previous background fades out (100vh of scroll) while the new fades in | **keep** | The no-seam rule again, same as the witnesses. |
| Second footage fades in from **24px blur** over 100vh | **adapt** | The "landing": from a blur to sharp. Matches our whip-pan end: the blur resolves into the crowd. |
| Statement rises 33vh across the section (desktop) | **adapt** | Text drifts up while the crowd comes toward you. |
| Collage of tiled portraits | **drop** | The audit's fault. |
| Curve-path camera | **drop** | No turn in it. |

## 8. Motion (one row per effect)
| # | Effect | What moves | Trigger | Feel | Real technique | Buildable? | Cheap-Android cost | Faithful route | Lighter route |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Backdrop swap | old background opacity 1→0, new 0→1 | scrub over 100vh | `power2.inOut`, slow | ScrollTrigger scrub, two layers | yes | cheap | same | same |
| 2 | Landing from blur | second video opacity 0→1 **and blur 24px → 0** | scrub, next 100vh | the world comes into focus | GSAP `from {opacity:0, filter:'blur(24px)'}` | yes | a 24px blur on a full-screen video is costly; fine on desktop | same | phone: opacity only, or a pre-blurred first frame image that cross-fades to the video (no live blur) |
| 3 | Light overlay | particles video, `screen` blend, on top of the base crowd at 40% | always playing while in view | alive | HTML video, CSS blend mode | yes | blend modes force an extra compositing pass; medium | | pre-baked glow in the footage grade, no live blend |
| 4 | Video play control | played when the section is on screen, paused off screen | ScrollTrigger `onEnter` / `onLeave` | n/a | `video.play()/pause()` | yes | good practice | | |
| 5 | Statement rises | text translateY to −33vh | scrub, desktop only | slow | GSAP | yes | cheap | | |

**Reduced motion:** none seen in this section's script.

## 9. Couldn't capture / unsure
- **Footage.** The whole landing depends on the filmed shot (members walking toward camera, sun behind). **I cannot prove the landing without it**, and I did not fake it with a test page: a collage of stand-ins would prove nothing and is the very thing we are replacing.
- **No site found** that turns the camera 180° onto a crowd with the sun behind them. The pan and the landing are separate effects; the combination is ours.
- **One Thread's blur** I did not read, and Lando/F1-type sites were not studied for this. The whip-pan **we already have** is tier 2/3 WebGL (`stage.turnPlates`, velocity blur): I looked at its approach in our code and at the audit, **I did not re-run it this session.**
- FC Porto's second ("ceremony") footage: I saw the section's first frames, not the footage playing.
- Phone behaviour of the passing section **not checked**.

## 10. Build plan / stages
A. **Landing with what we have** (stand-in): one **real** still of the crowd (the committee's photo or one good licensed one), push-in, sun glow behind (a gradient and a screen-blended dust layer) and rim light on the figures: no collage. B. Swap in the filmed shot when it exists. C. Doors from Pick 4. D. Keep the existing whip-pan. Stage A is small; stage B depends on the committee, not on us.

## 11. Verification note
Phone and desktop frames at the landing, with a check list: one picture, no tile edge, sun visible behind and faces lit from behind (not lit from the front), caption does not touch a face, blur resolves cleanly, no frame where the doors and the crowd show together. Plus a recorded scroll.

### Our version spec: the Turn's landing
**One real crowd, the sun behind them, nothing tiled.**
- **Order.** (1) Doors open with the shared door component (Pick 4). (2) Push-through to a Dawn veil. (3) Existing whip-pan, ending in a **blurred frame**. (4) The blur **resolves** (24px to 0 on desktop, a pre-blurred still cross-faded on phone) into the crowd.
- **The crowd.** Final: the filmed shot (30 to 60 s, landscape and portrait), members walking toward the camera on the walkway, golden hour, saying "Happy birthday, DAD!". Stand-in until then: **one** real photo of members, with a slow 6% push-in. Never a grid.
- **The sun behind them.** Not in the footage grade alone: add (a) a soft Dawn glow low in the frame behind the figures (radial gradient, screen-blended), (b) a second dust/haze layer screen-blended at about 40%, (c) a warm rim on the figures where the footage allows. All with opacity and transform only.
- **Light rule.** Faces are lit from behind and above; nothing in this frame is flat cream.
- **Text.** "Here we are, walking." and 3 John 1:4 stay as in the plan, in the lower third, away from faces (lane rule from the gold line). The statement style is FC Porto's (centred, big, quiet), not a card.
- **Sound.** Footsteps join only when the light arrives (never in the dark), then the murmur, a child's laugh, then the shout-out. Unchanged from the creative plan.
- **Gold line.** At the Turn it runs in a lane along the walkway **under** the members' feet, never across faces.
- **Reduced motion:** doors fade, the whip is a straight cross-fade, the crowd still holds with a static glow. **Weak phones:** no live blur or blend: pre-blurred first frame, glow baked into the footage grade.

---

# Round 2 summary in plain words

1. **Doors and light.** The Codrops "layered zoom" is **not doors**: it is a headline splitting apart while a picture grows in the gap. I took its one good idea (one number drives everything) and **designed the doors ourselves**. In a throwaway test (CSS only) it reads as real light: a crack of light, leaves swinging, a glow with rays, a floor spill and dust. My first try had a flat straight edge, the same "cream rectangle" fault the audit found. I fixed it and wrote the rule: **no light shape may have a straight edge**. Not tested on a phone; the room behind the doors is still empty.
2. **The Turn.** **Curve Gallery never turns its camera**: I read the code, it only moves along a curve, so the hunt's idea does not hold. The useful reference is FC Porto's **"passing"** section: a real crowd video, a quiet centred statement, one background fading into the next, and the next footage arriving out of a **24px blur**. Our pan already works; what we need is **one real crowd, the sun behind them, nothing tiled**. I **could not prove the landing** because it needs the filmed shot, and I did not fake it.

**Not done / not verified:** nothing on a real phone, no sound, the Telescope demo and One Thread's blur not read, no Turn footage to test. Files added in `docs/hunt/`: `td-doors-proof.html`, `td-doors-proof-strip.jpg`, `td-fcp-passing-strip.jpg`. No site files changed, nothing pushed.
