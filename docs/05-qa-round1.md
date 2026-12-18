# QA round 1: orchestrator visual pass (phone 375×812, desktop 1440×900)

The user's explicit standard: **placeholders must be real imagery, "not just boxes"**. Every empty or dashed box below is a bug.

## E1 (scenes and content)
1. **This Way:**
   - On phone the gold floor line runs vertically *through* the "DAD", paragraph and "This way." text.
   - The line must start *below* the last text line, or be hidden until the text has passed.
   - The unspool from the logo is not perceptible; make sure the logo stays pinned while it unspools.
2. **Walkway focal points.**
   - On phone, landscape photos crop DAD out:
     - station-1 hero: DAD is at the far right
     - the "teaching" photo with the big screen
     - the white-stage photo
     - the last station, Image-4: DAD is on the right and the woman in green is centred
   - Add `focal: [x,y]` per station, applied as `object-position`, so DAD is centred in portrait crops. Inspect each image to set the values.
   - On desktop, the caption text overlaps the photo: give captions a scrim or move them beside the photo.
3. **Seven Lamps.**
   - The first lamp is "Arrives soon" in a dashed box. Order the real items first: word-1, smile-1, word-2, then the lessons.
   - Pending lamps must show a **poster image** (E3 is adding posters for `lamps.lesson-*` and `lamps.smile-2`), with a small, elegant "Arrives soon" chip. No dashed boxes.
   - The card is too tall, with dead space below; tighten it.
4. **Witnesses.**
   - The monogram boxes ("A", "K" in a framed square) read as boxes. Replace them with **cinematic title cards**:
     - full-bleed, muted, atmospheric backplate imagery or loops (E3 supplies `witnesses.plate-1..4`; cycle through them)
     - a dark scrim
     - the name in large Cormorant, the role or relationship line in tracked Poppins
     - a quiet "Their words arrive with their voices"
   - No bordered square.
5. **FATHER.**
   - The screen is empty on arrival.
   - Until her recording arrives, show placeholder lines that are **KJV scripture about fathers**, not invented words in her name:
     - Malachi 4:6a ("And he shall turn the heart of the fathers to the children, and the heart of the children to their fathers")
     - Proverbs 17:6b ("and the glory of children are their fathers")
     - Psalm 103:13 ("Like as a father pitieth his children, so the LORD pitieth them that fear him")
   - Add a small credit line: "A spoken word by Mrs Olufunmi Michael arrives here."
   - Reveal word by word on scroll. Never show a blank screen.
6. **Song.**
   - The choir still is awkwardly cropped (faces cut).
   - The gold line crosses the people. Hide the line in Song, or make it an underline under the lyric line only.
   - Lyric lines are needed: use a placeholder refrain such as "Happy birthday, DAD / we walk in the light you carried", clearly a placeholder in `story.ts`.
7. **Table.** The basket is an empty box. E3 is sourcing `table.basket`; render it as an image with the same treatment as the gifts.
8. **The Turn.**
   - Before the turn, the front plate must read as **the doors**, consistent with the Film scene doors, not a worship photo.
   - After the turn, the reveal must be **a crowd**: many members, wide, full-bleed, sun from behind. Not a single young man doing peace signs inside a framed card.
   - The "Hear them" control currently overlaps the 3 John text: separate them.
   - The gold line crosses the frame: hide it.
8b. **Prayer.** The backdrop is the same single member photo, dimmed. Use E3's `prayer.still` (congregation, hands raised) or pure dark. The flame must be visible on arrival.
9. **Deep links.** `#sayings` first lands on the walkway, then corrects. Minor; fix if cheap.

## E2 (GL)
1. **Heritage sun.** The disc reads as a **solar eclipse**: a grey disc with a thin ring, which is memorial-adjacent. It must read as a warm sunrise: a bright warm core (Dawn `#F7D9A8` to Lamp Gold), soft bloom and corona, with "OF FAITH" still readable. Check the tier-0 CSS version too.
2. **Gold line hygiene.** Give it a rule: never cross faces or body text. On phone, the floor line should sit in the lower third and fade out near text blocks. Coordinate with E1's per-scene modes; E1 owns which mode each scene uses.

## E3 (media)
1. **`turn.front`:** tall church or auditorium doors, ideally slightly open with light behind. Try a Mixkit video or still of doors opening to light, then Commons.
2. **`turn.back` and `turn.video`:** a *crowd* of HOF members.
   - Compose from `hof_People-1..4`, `hof_This-is-home-1..3` and the congregation half of `hof_DAD-Hero-Image` / `hof_Image-1`.
   - A wide group image, or a slow Ken Burns across a tiled montage of many faces, warm-graded with sunrise.
   - The single peace-sign portrait must not be the hero.
3. **`table.basket`:** a woven or wicker basket photo (Commons CC BY or CC0).
4. **`witnesses.plate-1..4`:** atmospheric loops or stills: light through a window, candle bokeh, Bible pages, a microphone in warm light. No faces. Muted loops of 6–10 s at 720p, or stills.
5. **Lamp posters:**
   - `lamps.lesson-1..3`: two chairs and a microphone in warm light, or a DAD teaching photo crop.
   - `lamps.smile-2`: DAD laughing; crop from a YouTube thumbnail or a station photo.
6. **`prayer.still`:** the congregation with hands raised, from `hof_Image-1`'s congregation side.
7. Run `media:build` and update the manifest and `slots.ts` for the new slots. Tell E1 the new keys; the orchestrator relays them.
