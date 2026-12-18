# E3: Audio and media spec

Owner: E3. Covers `src/audio/**`, `src/media/**`, `scripts/media/**` and `public/media/**`. Every URL below was checked with `curl -I` on 18 Dec 2026 and returned 200.

## 1. Audio engine

### Unlock
- `src/audio/unlock.ts` is under 1 KB and ships in the initial bundle.
- The gate click handler calls `prime()` **synchronously**. `prime()` does the following:
  1. `new AudioContext({latencyHint:'playback'})`, `resume()`, then plays a one-sample silent buffer.
  2. Sets `navigator.audioSession.type='playback'` (feature-detected) so sound plays with the iOS silent switch on. On older iOS it loops a silent data-URI `<audio>` instead.
  3. "Blesses" a pool of elements (`src/media/pool.ts`: 3 `<audio>` + 2 `<video>`) with `play()` then `pause()` inside the gesture. iOS only allows later programmatic play (beds, *Walk me through*) on blessed elements. Players borrow from the pool and swap `src`.
- The engine is then dynamic-imported: `createAudio(bus, ctx)`.
- If the context's state becomes `interrupted` (call or lock), call `resume()` on the next `pointerdown`.

### Graph
- Four buses: `music`, `ambience`, `sfx`, `voice`. Each sits behind its own duck gain and feeds `master` (0.9).
- `master` → limiter (`DynamicsCompressor` −3 dB, 20:1, 3 ms/250 ms) → destination.
- An analyser (fftSize 1024) taps the music and voice buses.
- Bus gains: music 0 dB, ambience −6, sfx −8, voice 0. Assets are pre-normalised.

### Beds
- **Ambience:** 20–30 s gapless loops, decoded to `AudioBuffer` with `loop=true`, at 32 kHz.
- **Music:** 1.5–3 min stock pieces. Decoding one would cost about 35 MB of RAM, so they **stream** through pooled `<audio>` → `createMediaElementSource`. They don't loop; when one ends, the scene fades to ambience only.
- `scene(id, p)` reads `BEDS[id] = {music?, ambience?, motif?, xfade}`.
  - **Crossfade:** equal-power, via `setValueCurveAtTime` with 64-point curves: `cos(t·π/2)` out, `sin(t·π/2)` in. 2.5 s by default; 4 s into the Walkway; 1.2 s into Sayings.
  - **Progress `p`:** in the Walkway, opens a lowpass from 1.2 kHz to 18 kHz (blue to gold, in sound).
- `sfx(name, {pan})` uses a `StereoPannerNode`, for example to pan the shimmer to the photo's side.

### The piano motif
You can't cut stems from a mixed stock track, so the motif is **rendered offline from samples**.
- `scripts/media/motif.ts` uses Salamander Grand Piano (`https://tonejs.github.io/audio/salamander/{C4,Ds4,Fs4,A4…}.mp3`, CC BY 3.0, Alexander Holm).
- It repitches by up to ±1.5 semitones (`asetrate`+`aresample`), positions notes with `adelay`, and mixes with `amix`.
- Format: E♭ by default (`MOTIF_KEY`; match the Walkway bed after audition), 66 BPM, four bars (about 15 s), mono AAC.

Bars 1–3 are shared:
- Right hand: | G4 B♭4 E♭5 | F4 G4 A♭4 | B♭4 C5 B♭4 G4 |
- Left hand: E♭ – Cm – A♭

Bar 4 makes three files:

| File | Bar 4 | Effect | Plays at |
|---|---|---|---|
| `motif-a` | held A♭ over IV | unresolved | This Way |
| `motif-b` | V→vi, deceptive | warmer, still open | The Turn |
| `motif-resolve` | F→E♭ over V→I | resolved | the final card only |

The motif **never overlaps a music bed**, so the key can't clash:
- This Way has ambience only.
- At the Turn, the bed fades out first.
- Heritage has birds only.

### Ducking
- `attach(el, kind)` creates a `MediaElementSource` once per element (kept in a `WeakMap`) into the voice bus. It listens for `play`, `pause` and `ended`.
- The bus events `media:play` and `media:end` (used for YouTube) do the same.
- Ducking is ref-counted, with attack `setTargetAtTime` τ 0.133 s (≈400 ms) and release τ 0.4 s (≈1.2 s).

| Trigger | music | ambience | sfx | Release |
|---|---|---|---|---|
| `voice` or `video` | −15 dB (×0.178) | −9 dB (×0.355) | unchanged | as above |
| `song` or `prayer` | 0 | 0 | 0 | 2 s after the end |

- All media is same-origin under `/media`, so CORS doesn't apply. Any CDN move needs `crossOrigin="anonymous"` plus ACAO, or attached audio goes silent.

### `level()`
- RMS of the analyser's float time-domain data, with one-pole smoothing (attack 0.3, release 0.08), ×3, clamped to 0..1.
- It returns 0 for YouTube. GL then falls back to a sine "breath".

### Quiet mode
- `setEnabled(false)` fades master over 0.6 s, then calls `ctx.suspend()`. Beds are never fetched.
- **Play with sound** is itself a gesture: the element plays natively, unattached.
- Turning sound on later runs `prime()` inside that tap and attaches the active elements.

### Visibility and memory
- **Page hidden:** fade master over 300 ms, pause beds, suspend. Players pause unless fullscreen or PiP.
- **Page visible:** resume.
- **Memory:** release bed elements more than one scene away (`removeAttribute('src'); load()`). The decoded working set stays under 25 MB.

## 2. SFX sprite

### Build (`scripts/media/sprite.ts`)
1. Per cue: `atrim`, 5 ms fade in / 30 ms fade out, mono 44.1 kHz, peak −6 dBFS, then the gain from the table.
2. Concatenate with 300 ms gaps, plus a 100 ms lead-in to absorb AAC priming.
3. Write `sfx.m4a` (`aac_at` 96k), `sfx.webm` (Opus 64k) and `sfx.json` `{name:[start,dur]}`.
4. At runtime, decode once and play each cue with `start(0, start, dur)`.

| Cue | Source (Mixkit SFX ID unless noted) | Length | Gain |
|---|---|---|---|
| `breath` (gate) | 2674 Heavenly swell (alt 2672) | 4.5 s | −4 |
| `step` | 542 Footsteps on heels, pavement: one step | 0.4 s | −6 |
| `shimmer` | 2628 Relaxing harp sweep (alt 2586, 3108) | 2.2 s | −10 |
| `wick` | 2590 Fire match lighting: strike and catch | 1.2 s | −8 |
| `door` | 193 Old church door open, plus a baked bloom (`afir`, 2.5 s synthetic noise IR) | 3.5 s | −6 |
| `projector` | 3013 Projector start/stop: first click (alt 1438) | 0.6 s | −8 |
| `paper.slide` / `paper.unfold` | 1530 Paper slide / 2385 Paper crinkle | 1 s each | −8 |
| `gather` (Turn) | 543 Footsteps in a tunnel ×3, offset and panned; 350 People coming into church; 2265 Happy child laughing | 10 s | −3 |
| `amen` | Freesound 251475 choir Amen 01, klankbeeld, CC BY (alt 253054) | 8 s | −3 |

**Loudness:** two-pass `loudnorm`, `linear=true`, TP −1.5.

| Asset | Target |
|---|---|
| music beds | −16 LUFS |
| ambience | −20 LUFS |
| voice | −16 LUFS |
| song | −14 LUFS |
| motif | −18 LUFS |

## 3. Media player (`src/media/player.ts`)
`mountPlayer(host, item, opts) → {el, play, pause, setMuted, enterFullscreen, on('end'), destroy}`. A registry allows one active player at a time. Kinds: `video | audio | youtube`.

### Structure
A `<figure>` holding:
- a `<picture>` poster with a thumbhash blur-up
- a 48 px play button
- a gold progress rule
- a CC toggle
- a captions `<div>`
- a pooled `playsinline` element

### Captions
- The `<track kind=captions default>` stays `hidden`. On `cuechange`, cues render into our own div (Newsreader, lower third, never over faces).
- WebVTT inline timestamps (`<00:01.200>word`) become spans highlighted on rAF. FATHER and the Song use this.
- iPhone native fullscreen hides our overlay. On `webkitbeginfullscreen` set the track to `showing`; on `webkitendfullscreen` set it back to `hidden`.

### Fullscreen
- iPhone: `video.webkitEnterFullscreen()`.
- Elsewhere: `wrapper.requestFullscreen()`, which keeps our captions, then try `screen.orientation.lock('landscape')`.

### Quiet mode
- Content never autoplays with sound; the block shows **Play with sound**.
- Atmosphere loops autoplay muted.

### Source and preload
- **Variant:** 1080p when `innerWidth·dpr ≥ 1600`, the connection is `4g` and `!saveData`. Otherwise 720p. Phone portrait uses the `portrait` crop where one exists.
- **Preload:** `none` plus poster by default. `scene:enter(n)` sets `metadata` on scenes n and n+1. The next item gets `auto` only on 4g.
- **Data saver** (`saveData` or 2g/3g):
  - Loops become posters.
  - 720p only.
  - No music beds; the motif and SFX remain.
  - The film button shows its size.

### YouTube (`{id, start, end, poster}`)
- **Before the tap:** a facade with our cropped, self-hosted poster and our own title. Nothing loads.
- **On tap:**
  1. Load `https://www.youtube.com/iframe_api` once.
  2. `new YT.Player(el, {host:'https://www.youtube-nocookie.com', videoId, playerVars:{start, end, playsinline:1, rel:0, autoplay:1, cc_load_policy:1, iv_load_policy:3}})`.
  3. `onStateChange`: PLAYING emits `media:play {el:null, id:'yt:ID', kind:'video'}`, which ducks the beds. PAUSED or ENDED emits `media:end`.
- **Walk me through:** start with `mute:1` and a **Tap for sound** chip. If playback hasn't started after 6 s, the director moves on.
- **Caveat:** YouTube's own overlay titles contain **dates**, which breaks the copy guardrail. That's acceptable only while the item is `placeholder`. Ask the HOF media team for original files: self-hosted, they get our captions and a real waveform for the Chorus payoff.

## 4. Pipeline (`scripts/media/`)
The scripts are `.ts` run by Node 24's type stripping. New devDependencies: `sharp` and `thumbhash`.

### `sources.json` (committed)
`[{slot, kind, src, license, credit, creditUrl, status, trim?, crop?:{aspect:'16:9'|'4:5'|'9:16', focus:[x,y]}, poster?, loop?, yt?}]`
- `slot` uses the `story.ts` keys, e.g. `walkway.stations.0.photo`.
- `src` is a URL or `local:media-src/dad/…`.

### `fetch.ts`
- Downloads into `media-src/stock/` (gitignored) and skips files that already exist.
- Writes sha256 and size to `sources.lock.json`.
- Two downloads at a time, 150 MB cap.
- Mixkit: try 1080, fall back to 720 on 403. Only older IDs have 1080. Avoid IDs from 99xxx up: they use hashed blob URLs.

### `build.ts` outputs
- `public/media/<kind>/<slot>.<hash8>.<ext>`
- `src/media/manifest.generated.ts`
- `CREDITS.md`
- `peaks`: 256 buckets from 8 kHz PCM, for the sayings, the DAD payoff and FATHER.
- It also runs `motif.ts` and `sprite.ts`.

### Transcode presets

| Kind | Settings |
|---|---|
| Content video | `libx264 -profile:v high -pix_fmt yuv420p -preset slow -movflags +faststart -g 48`. 720p: `-crf 23 -maxrate 2.5M -bufsize 5M`. 1080p (film and hero only): `-crf 21 -maxrate 5M`. Audio `aac_at` 128k |
| Atmosphere loop | 6–12 s, `-an`, `-crf 26`, 720p plus 9:16 portrait (`crop=ih*9/16:ih:fx,scale=720:1280`), `xfade` seam, ≤1.5 MB |
| Poster | frame at `poster.t` (default 1 s), into the image pipeline |
| Audio (`.m4a` AAC-LC) | music 96k, ambience 64k, voice 64k mono, song 160k. Opus `.webm` fallback for beds and the sprite (`canPlayType`) |
| Images (sharp) | widths 480/828/1280/1920 (+2560 hero). AVIF q50, WebP q72, mozjpeg q78. sRGB, metadata stripped (removes GPS). Thumbhash. Crops 4:5 and 9:16 from `focus` |
| YouTube posters | `i.ytimg.com/vi/ID/maxresdefault.jpg`, cropped to the DAD half |

### Manifest entry

```ts
{slot, kind, status, credit, license, bytes,
 image?:{avif:[{w,url}],webp,jpg,w,h,thumbhash},
 video?:{p720,p1080?,portrait?,poster,duration,w,h},
 audio?:{m4a,webm?,duration,peaks?},
 youtube?:{id,start,end,poster},
 captions?}
```

### Licences and credits
- Mixkit Free: no attribution needed; we credit anyway.
- Freesound CC BY and Salamander CC BY 3.0: attribution required.
- DAD photos: © HOF, used with the church's blessing.
- The archive lists placeholder stock credits.

### Payload targets

| Stage | Budget |
|---|---|
| Gate | 0 media |
| Gate through Walkway (phone) | ≤6 MB |
| Whole walk, excluding films | ≤35 MB |
| 3-minute cut (720p, self-hosted) | ≤45 MB |
| **Full 10-minute film** | unlisted YouTube (`youtube` kind), or HLS with hls.js. A single 150–300 MB MP4 on Vercel is risky |

## 5. Placeholder shopping list
In the table, "M" means Mixkit. Video URLs are `assets.mixkit.co/videos/{id}/{id}-720.mp4`; "1080✓" means a 1080 variant exists. SFX cues are in §2.

| Scene | Slot | Pick (alt) |
|---|---|---|
| 1 This Way | shoreline loop | M 1925 Waves reaching the shore (1080✓), graded blue by GL. Alt: 20597 Dawn breaking over islands, 10266 Twilight before sunrise |
| | ambience | M SFX 1196 Sea waves loop + 2427 Breeze through the trees (harmattan) |
| | music | `motif-a`, `step` |
| 2 Walkway | photos | `media-src/dad/`: `hof_DAD-Hero-Image` (hero), `hof_Image-4`, `hof_Stronger_together_banner_with_Dad`, `pam_…Teaching-Ministries`, `hof_Lekki-Church-Video-Thumbnail` (crop off the text), `hof_Image-1`, `yt_avatar`, `newman_1` |
| | flowers | M 1187 White flowers in the breeze (1080✓); 34515 White rose on black |
| | dust overlay | M 47285 Dust floating on black |
| | music | M 168 Staring at the Night Sky (piano + cello). Alt 546 The Farewell, 542 A Love Theme |
| 3 Sayings | phrases | the six placeholder sayings from doc 03, **text only, no TTS**. No synthetic voice may stand in for a named steward. The tap reveal shows "Recording arrives soon" |
| | room tone | M SFX 3080 Cinematic room tone |
| | Chorus stand-in | M SFX 659 Huge choir echo swell, then cut to silence |
| | payoff | YouTube `f6rDNCUq9Yo` (A Teaching on Faith). A person must pick a 6–10 s start/end |
| 4 Seven Lamps | lamp loops | M 20661 Lamp burning in the wind, 3458 Candle lighting in the dark (1080✓) |
| | A word ×2 | YouTube `9ml_YP5rfss` (Worry Will Keep You Small), `icHIdL0oytw` (You Are Different, Not Less). Spare: `2WSnwqYS2PA`. Windows ≤60 s |
| | A lesson ×3, A smile ×2 | name cards with `media:null` |
| | music | M 797 Forever in My Heart (guitar). Alt 580 Sun and His Daughter (percussion); M "african" tag 822/1084/218 to audition |
| 5 Witnesses | portraits | titled cards with no media |
| | back plate | M 29425 Candles burning in a Church, defocused |
| | bed | M 584 Rest Now. Alt 542 |
| 6 Film | cut3 and full | an **ffmpeg-built placeholder reel** of about 75 s: `zoompan` over 6 DAD photos, M 17384 Turning pages by night, 22192 Candle next to a Bible, title card "The film from Lekki arrives on the day", music M 168, and a VTT |
| 7 FATHER | drone | Freesound 81030 Cello Bass Drone 1, juskiddink, CC BY, looped |
| | captions | auto-advance at 2.8 s a line, **no TTS** |
| | ink matte for E2 | M 492 Expanding black ink (1080✓) |
| 8 Song | audio | Freesound 494704 African choir with percussion, z-dart, **CC0**, 2:00. Alt: 546829 He will Comfort You, Casonika, CC BY |
| | still | `hof_Image-3-1` (the real choir) |
| 9 Table | video | M 5109 Cake with candles in the dark (1080✓), 48643 Wax dripping, 50703 Calligrapher with fountain pen |
| | murmur | M SFX 350 People coming into church |
| | gift stills | **not on Mixkit.** Pexels, via the browser: "perfume bottle dark moody", "cufflinks dark", "leather wallet", "fountain pen journal", "wicker basket ribbon" |
| 10 Turn | members | `hof_People-1..4-Updated` (real HOF members, not stock) |
| | floor | M 15997 People feet walking (no faces) |
| | light | M 34372 Lens flares through trees (1080✓), 48494 Sunlight flare overlay |
| | bed | M 955 I Believe 2. Alt 606 Drawing the Sky. Then `gather` → `motif-b` |
| 11 Prayer | flame reference | M 48919 Candle flame on black |
| | organ pad | **synthesised**: 3 detuned triangle voices, lowpass 1.2 kHz, in the motif key, 0 bytes. Alt M 886 Tonight I Pray |
| 12 Heritage | sunrise | M 1086 Sunrise on the ocean (1080✓). Alt 6734 |
| | birds | M SFX 2467 Morning birds singing |
| | music | `motif-resolve` |
| | MUM line | `newman_2` |

### Source notes
- Openverse throttles anonymous use for about 24 h after a few calls, and the Pexels API needs a key. The fetch script must not depend on searching either.
- Scrapers live in the scratchpad `tools/` folder (`mixkit_items.py`, `mixkit_videos.py`).

## 6. Contract changes
1. Add `src/audio/unlock.ts` (`prime()`) and `src/media/pool.ts`. E1 calls `prime()` **synchronously** in the gate click.
2. The engine signature becomes `createAudio(bus, ctx)`.
3. `Media.type` gains `'youtube'` with `yt:{id,start,end}`. Media also gains `peaks?`, `bytes?` and `variants`. Pending items use `media:null`.
4. Bus changes:
   - `media:play` becomes `{el: HTMLMediaElement|null, id, kind}`.
   - New `media:pause`.
   - New `sound {on}`.
5. E3 owns:
   - `src/media/manifest.generated.ts`: story.ts imports it via `media(slot)`.
   - `sources.json`
   - `media-src/` (gitignored)
6. New devDependencies `sharp` and `thumbhash`. New npm scripts `media:fetch` and `media:build`.
7. In `vercel.json` (E1):
   - `/media/*` gets `Cache-Control: public, max-age=31536000, immutable`.
   - CSP adds `frame-src https://www.youtube-nocookie.com` and `script-src https://www.youtube.com`.
8. The full film ships via YouTube (unlisted) or HLS, not as one MP4.
