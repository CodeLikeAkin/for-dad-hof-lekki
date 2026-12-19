# 08 Audit (Stage 1), 2026-12-18

Method: ran a copy of the site locally, loaded it in headless Edge with `?enter=quiet&still`, scrolled to 4 or 5 points inside every scene, and looked at each screenshot. Phone 390 wide (full set), tablet 768 wide (full set), desktop 1440 wide (Gate to Film only). Nothing in the repo was changed except this file.

## Round 2 (same day): real graphics now seen
Round 1 ran on the simple fallback, because the test browser used a software renderer. Fixed: Edge on this laptop's real GPU (Intel UHD 620) runs the full site. Phone size gets tier 2, desktop gets tier 3. Everything below was re-shot on the real graphics: gate, all 12 scenes at phone, tablet and desktop (8 steps per scene, 6 on tablet), plus fine-step strips of the This Way unspool, the Turn (doors, whip-pan) and the Heritage rewrite.

What the real graphics changed:
- **This Way unspool works.** The 'Heritage' script lifts off, the ring unwinds and becomes the gold line, then DAD rises. The idea is there. It is thin and dim, the ring collapses into a small hook, and the line then falls behind the copy. Verdict moves from replace to **fix**.
- **The Turn is wired as designed:** doors part, light floods, a motion-blurred whip-pan lands on the members. The light behind the doors is a **flat cream rectangle** (looks like a lit blank card, not a room of light). The landing is a patchwork collage, not people walking toward you with the sun behind them. Doors: **replace**. Crowd: **replace**.
- **Heritage sun is not an eclipse** in the current build at tier 2 and 3: warm orb, soft halo, the ring sits on a warm glow. Problems: the gold line rewriting 'Heritage' is faint and gets lost in the sun, and desktop has a grey blotch with a green and yellow fringe to the right of the sun (a lens-flare artefact). Verdict: **fix**, not replace.
- **Film doors** at tier 3 are very dark with a faint red outline, and the opening is a cut-out strip. Still **replace** (shared design with the Turn doors).
- Gold line still crosses text and the Chorus on the real shader line too. Still **replace**.

## Still not checked
- Motion in real time: I stepped the scroll in small jumps and looked at the frames. I did not watch a continuous glide, so Lenis feel, easing and the whip-pan timing are read from frames, not felt.
- Sound, ducking, video playback, Walk me through autoplay (director).
- A real phone, and speed on a cheap Android. Phone here is emulated on a laptop GPU, so it will be faster than a weak phone.
- Tablet shots at 6 steps per scene: some in-between moments are not seen.
- Gate: one still only, not the open animation.

## The list (K = keep, F = fix, R = replace)

### Whole-site
| Element | Verdict | Why |
|---|---|---|
| Skip to the doors / Chapters / See everything buttons | **F** | They float over the text with a see-through pill. On phone they land on names, quotes and card text (confirmed in your overlap shots and mine). Needs a safe strip or a solid backing. Small fix, no hunt. |
| Gold floor line, all scenes | **R** | It runs through the words in Sayings, through "life" in the Chorus, across Father and Heritage text. Rule "never cross faces or text" is not kept. Needs a better line system, not a patch. |
| Grain, vignette, palette, type | **K** | Cormorant + Newsreader + Poppins on night blue and gold reads warm and right. |
| Grade between scenes (blue to gold) | **K** (can't fully judge) | Colour change does come through, but only seen in fallback. |

### Scenes
| # | Scene | Verdict | Why |
|---|---|---|---|
| 1 | This Way: opening logo and unspool | **F** (was R) | On real graphics it works: script lifts, ring unwinds into the line. It is thin and dim, the ring ends as a small hook, and the line then runs behind the copy. Polish it, no hunt needed. |
| 1 | This Way: DAD word | **F** | Grey ghost text, small on phone. Plan says "rises huge", and it should be warm, not grey. |
| 1 | This Way: copy block and "This way." | **K** | Reads well, gold italic and scripture are good. |
| 2 | Walkway: phone depth stack | **R** | On phone and tablet photos sit in a narrow card, the next card's caption and photo peek in clipped at the edge, DAD is pushed to the side in 3 of 6 pictures. Feels like a list, not a walk. |
| 2 | Walkway: desktop corridor | **F** | Good idea and it works: angled photos, depth. Captions sit on the gold line and are small. Keep the idea, fix captions and focal points. |
| 2 | Walkway photos (crops) | **F** | Add a focal point per photo. The tablet portrait shows a blocky grey rectangle glitch on the laughing portrait (possibly a loading flash). |
| 3 | Sayings: single quotes | **F** | Strong big type, but the gold line cuts through every one and "Recording arrives soon" sits right under it. |
| 3 | Sayings: the Chorus | **F** | Gold line strikes through "life". Text stack is fine. |
| 3 | Sayings: end waveform | **F** | Nearly empty screen: two spikes on a line. Looks broken. |
| 4 | Seven Lamps | **F** | Real posters now. Phone card is cut by the Skip button, tall with dead space. Desktop row is good. |
| 5 | Witnesses cards | **R** | Better than round 1 (candles, microphone, Bible pages), but there is a hard bright seam between each card, the cards are plain name text with no face or video, and the plate photo is blurry and zoomed. Flagged by you. |
| 6 | Film, the doors | **R** | Flat brown panels, very dark, thin outline, cut-out opening. Does not read as a doors-opening moment, on simple or full graphics. |
| 6 | Film, the player card | **K** | Clean, the "Watch the full film" button is clear. The poster is a generic blue book. **F**: swap the poster later. |
| 7 | FATHER | **F** | No longer empty: three scripture lines reveal word by word. Good. Lower half of the screen is bare, and the line only appears at the very bottom. Needs her words/voice later. |
| 8 | Song | **F** | No longer empty: lyric lines show. The choir photo is neon purple and pink, off-palette, and fights the warm look. Faces are in frame now. |
| 9 | Table | **K** | Warm still life, basket, letters fan, readable. The first frame is a dark empty box on phone (cake loads late). **F** that. |
| 10 | The Turn: doors and light | **R** | Brown panelled doors do not match the Film doors, and the light behind them is a flat cream rectangle. |
| 10 | The Turn: whip-pan and crowd | **R** | The 180 degree whip-pan runs (blurred frame, then landing). The landing is a tiled patchwork of smiling portraits, with no sunrise behind and no walking. Flagged by you. |
| 10 | The Turn: text | **K** | "DAD, look behind you", 3 John 1:4 and "Here we are, walking" are right. "Hear them" button no longer sits on the verse. |
| 11 | Prayer | **K** | Flame, "Amen.", placeholder line and hold button all work. Backdrop is a dim photo. Fine for now. |
| 12 | Heritage: rewrite of the logo | **F** | The gold line does rewrite Heritage, but it is faint and lost in the sun glare. |
| 12 | Heritage: sun | **F** (was R) | Seen on real graphics: warm orb with halo, not an eclipse. Fix the grey blotch with a green/yellow fringe beside it on desktop, and make the gold rewrite stand out against the sun. |
| 12 | Heritage: final card + MUM | **K** | Reads well. The MUM photo is tiny. |

## Order I would hunt (replace list)
1. Gold line system (touches every scene)
2. The Turn: crowd reveal and the camera turn
3. The doors and the light behind them (Film and Turn, one design)
4. Walkway on phone
5. Witnesses cards
(This Way unspool and Heritage sun moved to fix: no hunt.)
