# Engineering contract (draft from the orchestrator; engineers may propose changes)

## Stack and versions
Pinned and already chosen from research:
- Vite 8.4.4
- TypeScript 7.1.2 (vanilla, no framework)
- GSAP 3.15.1 (ScrollTrigger, SplitText, DrawSVG, MorphSVG, Flip; all free)
- Lenis 1.3.31, driven by the GSAP ticker
- three 0.187.0 (WebGLRenderer + ShaderMaterial; no WebGPU)

The site deploys statically to Vercel (`dist/`). Node 24 and ffmpeg are installed locally; there is no avifenc, so images use sharp (npm).

## Repo layout and ownership
Ownership matters because three people build in parallel.

```
index.html                 E1
src/main.ts                E1  boot: gate, unlock, mode select, lazy-load GL and audio
src/content/story.ts       E1  the single typed content file (every slot: placeholder|final)
src/content/types.ts       E1
src/scenes/*.ts            E1  one module per scene: DOM build plus its GSAP timeline
src/core/scroll.ts         E1  Lenis + ScrollTrigger setup, scene progress bus
src/core/director.ts       E1  "Walk me through" autoplay director
src/core/archive.ts        E1  "See everything" plain view
src/styles/*.css           E1  tokens, type, layout
src/gl/**                  E2  WebGL stage (canvas, post shader, dust, flame, turn), GPU tiering, fallback
src/gl/goldline.ts         E2  gold-line SVG path system (unspool from logo, floor line, rewrite at end)
src/audio/**               E3  Web Audio engine, buses, motif, SFX sprite, ducking, iOS session
src/media/player.ts        E3  custom inline video/audio player (captions, ducking hook, poster)
scripts/media/**           E3  stock fetch, transcode (ffmpeg), image variants (sharp), manifest, CREDITS
public/media/**            E3  output of the media pipeline (committed placeholder media)
vercel.json                E1
```

## Cross-module interfaces (TypeScript, draft)

```ts
// src/core/bus.ts (E1): tiny typed event bus shared by all modules
type SceneId = 'gate'|'thisway'|'walkway'|'sayings'|'lamps'|'witnesses'|'film'|'father'|'song'|'table'|'turn'|'prayer'|'heritage';
interface Bus {
  on(evt, fn); emit(evt, payload);
}
// events:
//   'scene:enter'   {id, dir}
//   'scene:progress'{id, p: 0..1}
//   'scroll:velocity'{v}
//   'media:play'    {el, kind:'voice'|'video'|'song'|'prayer'}
//   'media:end'     {el}
//   'light:gather'  {x, y}   (an item lit at viewport coords)
//   'mode'          {sound: boolean, autoplay: boolean, reducedMotion: boolean, tier: 0|1|2|3}

// src/gl/stage.ts (E2)
export async function createStage(canvas: HTMLCanvasElement, bus: Bus): Promise<{
  tier: 0|1|2|3;   // 0 = no WebGL -> DOM/CSS fallback path
  setGrade(sceneId: SceneId, p: number): void;  // drives the colour grade, night -> dawn
  gather(x: number, y: number): void;          // a light mote flies into the pool
  flame(progress: number): void;               // prayer convergence 0..1, then opens into the sun ring
  setAudioLevel(v: number): void;              // song-reactive dust
  dispose(): void;
}>

// src/audio/engine.ts (E3)
export function createAudio(bus: Bus): {
  unlock(): Promise<void>;     // must be called inside the gate click handler
  setEnabled(on: boolean): void;
  scene(id: SceneId, p?: number): void;   // crossfades beds, motif phrase per scene
  sfx(name: SfxName, opts?: { pan?: number; gain?: number }): void;
  attach(el: HTMLMediaElement, kind: 'voice'|'video'|'song'|'prayer'): void;  // routing + auto-duck
  level(): number;             // current music RMS 0..1 (for GL)
}

// src/media/player.ts (E3)
export function mountPlayer(host: HTMLElement, item: MediaItem, opts): PlayerHandle
```

## Content model (draft)
```ts
type Status = 'placeholder' | 'final';
interface Media {
  src: string;
  type: 'video'|'audio'|'image';
  poster?: string;
  captions?: string;
  w?: number;
  h?: number;
  thumbhash?: string;
  credit?: string;
  status: Status;
}
interface Person { name: string; role?: string; }
```
story.ts exports these sections:
- `gate`, `thisway`
- `walkway.stations[]` (photo, caption)
- `sayings[]` (person, phrase, media)
- `daddySays` (the teaching clip)
- `lamps[]` (kind: 'lesson'|'word'|'smile', title, people, media)
- `witnesses[]` (person(s), media, portrait)
- `kids`
- `film` ({cut3, full})
- `father` (lines with timings, media)
- `song` (lyrics lines with timings, media)
- `table` (still life photos, gifts, `letters[]` with scan, text and writer)
- `turn` (media, members)
- `prayer` (media, lines)
- `heritage` (credits)

## Budgets
- Gate interactive in under 1.5 s on 4G: HTML/CSS only.
- Initial JS under 150 KB gz; three.js and the audio engine are dynamic-imported after the gate choice.
- DPR capped at 1.5. GPU tiers run 0–3. If frame time stays above 20 ms for 2 s, drop to the DOM fallback.
- Media preloads one scene ahead. Video uses `preload="metadata"` and a poster.
- Respect prefers-reduced-motion and saveData.
