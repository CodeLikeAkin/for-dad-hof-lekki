# Agreed engineering plan

The inputs are the three specs: `eng-E1-architecture.md`, `eng-E2-webgl.md` and `eng-E3-audio-media.md`. The code contracts are already in the repo:
- `src/core/bus.ts`: events and SceneId
- `src/core/contracts.ts`: Stage, Goldline, AudioEngine, Player, MediaEntry and the module signatures

**Everyone builds against these two files. Change them only through the orchestrator.**

## Rulings on conflicts
1. **The Turn: E2's GL whip-pan wins over the CSS-3D room.** E2 renders the cylindrical strip with directional blur from plates (`turnPlates` / `turn(p)`). E1 builds the DOM around it:
   - the front plate (the doors) is the visible DOM before the turn
   - after the turn, the flat `<video>` / members still sits in the same rect, and the text beats follow
   - tier 0 and reduced motion use E1's crossfade with a 6% slide
   - the trigger commits at local p .3 (a 1.6 s tween) and reverses below .25, per E2
2. **Gold line: a fixed overlay SVG**, per E2. E1 marks anchors with `data-line="<scene>:<n>"`. E2 owns `src/gl/goldline.ts`, which must work at **tier 0** because it is SVG and GSAP, with no WebGL.
   - **Timebox:** the hand-authored script spine gets at most about 90 minutes. The fallback is the feathered gradient wipe plus the floor line, which must ship first.
3. **Grade:** GL handles lift, shade, grain, vignette, leak and god rays. Media filters run through `--g-sat`, `--g-sepia` and `--g-bright` CSS variables that E2 sets on `:root` per scene and progress. E1 applies them to media leaf elements only.
4. **Media manifest:** E3 owns:
   - `src/media/manifest.generated.ts`, which exports `media(slot): MediaEntry | undefined` plus `slots`
   - `src/media/slots.ts`, a hand-written list of every slot key with a one-line description

   **E3 writes `slots.ts` FIRST**, so E1's `story.ts` can reference keys. A missing slot means the content is null, and the scene degrades exactly as the E1 spec says.
5. **Piano motif:** the Salamander-built motif (E3) is **timeboxed to about 60 minutes**. The fallback is three phrases cut with ffmpeg from one Mixkit solo-piano track.
6. **YouTube:** an allowed placeholder for "A word" lamps and the Chorus payoff. E3 picks the start and end times by fetching auto-captions without downloading video, for example with `yt-dlp --skip-download --write-auto-subs`. If that is not possible, E3 uses the first minute after any intro and flags it. Embeds use `youtube-nocookie` and only load on tap.
7. **No TTS voices** for named people. Sayings and FATHER are captions only until recordings arrive.
8. **The full film** is a placeholder reel (ffmpeg, made from DAD photos) for now. The production version is unlisted YouTube or an external host. **No MP4 over about 25 MB in the repo.**
9. **Copy guardrail:** `npm run check:content` (E1) fails on a 4-digit year or a denylisted term.
10. **Budgets** follow E1 §8 and E2 §8. They are measured, not blocking, until QA.

## Ownership (parallel build, disjoint files)
- **E1:**
  - `index.html`, `src/main.ts`, `src/app.ts`
  - `src/core/*`, except bus and contracts
  - `src/content/*`, `src/scenes/*`, `src/styles/*`
  - `public/fonts/*`, `vercel.json`, `scripts/check-*.mjs`
- **E2:**
  - `src/gl/**`, including `probe.ts`, `stage.ts`, `goldline.ts`, `fallback.css` and `grain.png`
  - `brand/hof-lekki-logo-reveal.svg`
- **E3:**
  - `src/audio/**`
  - `src/media/**`
  - `scripts/media/**`, `public/media/**` and `media-src/**`. The DAD photos are already in `media-src/dad/`.
  - `CREDITS.md`
- **`package.json`:** add your own dependencies with `npm i`. Do not rewrite other people's entries. The scripts entries come in through the orchestrator, or append yours carefully.

## Definition of done for the first integrated build (target: today)
1. `npm run build` passes, with typecheck and Vite.
2. The site runs end to end on a phone viewport (390×844) and on desktop (1440×900). The three gate modes work, and all 13 scenes render with real placeholder media.
3. There are no console errors.
4. Reduced motion and tier 0 render cleanly.
5. "See everything" works.
6. `vercel.json` is ready. The user deploys.
