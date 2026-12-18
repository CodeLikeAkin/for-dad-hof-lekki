# Creative brief — "For DAD", from Heritage of Faith Lekki

## The occasion
- **Who:** Reverend Peter Ayo Alabi, General Overseer of Heritage of Faith (HOF). The church calls him **DAD**; his wife is **MUM**.
- **When:** His birthday is **Tuesday 22 December 2026**. His age is not to be shown. Design around *Father*, not a number.
- **What:** Every HOF branch is preparing something. The **Lekki branch** is curating a body of media and literary work and wants to present it to him as a **website**: an immersive, story-driven, agency-grade experience. It is a gift in itself, not a gallery of files.
- **Primary audience:** DAD himself, on whatever device he has (phone, iPad or laptop). Secondary: MUM, HOF leadership, and Lekki members when it is shared.
- **Previous attempt** (https://hofdad.netlify.app/) is "far from the vision". It used a gimmicky card or gift-unwrapping metaphor and sealed notes, had emoji in the headings, very thin copy, exposed admin "Curator Mode" UI, low-res Google Drive images, no biography, and no sense of story. Avoid all of this.

## What the Lekki committee is curating (the raw material)
1. **10-minute documentary**, plus a 3-minute cut shown in church. Its parts:
   - Appreciation and testimonial videos from leaders and stewards:
     - Mr & Mrs Adeniji
     - Pastor Dan & Dcns Deborah Kalu (Pastor Dan is the Lekki Resident Pastor)
     - Mr & Mrs Adeoye
     - Pastor & Mrs AdeBliss Paul
     - Mr & Mrs Olanrewaju
     - Mr & Mrs Kayode Taiwo
     - Mr & Mrs Babajide
     - Mr & Mrs Bolaji Ajiboye
     - Dcn Uche
     - Dcns Titilope
     - Sister Oyin
     - Bro Victor Adepoju
   - A **Heritage Kids** (children's ministry) appreciation video.
   - A **birthday shout-out** from the Resident Pastor and *all members* of Lekki church.
   - DAD's **ministry journey** backstory and how lives have been transformed.
   - **Teaching clips** of DAD.
2. **"One thing DAD always says"**: stewards each recite one common phrase or statement DAD says frequently:
   - Sis Toluwaleyi
   - Bro Beloved
   - Mr Kehinde Adeboboye
   - Dr Sharon Adeshina
   - Bro Lekan Akinbule
   - Bro Tobi Terry
3. **Picture montage**: DAD across the different phases of his ministry, and DAD teaching. Physically it is a wall montage along the walkway into the auditorium, with flowers.
4. **The basket of letters**: handwritten birthday wishes in calligraphy from all Lekki leaders, each signed by the writer and enveloped, presented in a beautifully wrapped basket.
5. **7-day social-media countdown** (15–21 Dec), rotating three formats:
   - **"Lessons from our Father"**: 1-minute interviews moderated by Faith Fashola with stewards Mr Oluchukwu Michael, Bro Damilare Tunji-Ajayi and Dcn Demola Eesuola.
   - **1-minute message clips** from DAD's teaching.
   - **Bloopers** of DAD (warm, human, funny moments).
6. **Joyful Sounds rendition**: a song composed specially for DAD by the Lekki choir (Joyful Sounds), sung live as he is welcomed.
7. **Spoken word "FATHER"** by Mrs Olufunmi Michael.
8. **The 15-minute celebration in church**, right after the Word. In order:
   - the 3-minute clip
   - the spoken word
   - the song
   - cake cutting and pictures
   - gift presentation
   - **a Father's Prayer from DAD**
   - closing by Pastor Dan
9. **Gifts and cake**: physical things, possibly to be photographed. Gift ideas include a luxury fragrance, cufflinks, a pen and journal, and a leather wallet.

## Brand
- The HOF logo is a script "Heritage" wordmark through an open circle, with "OF FAITH" inside the circle and "LEKKI" below it. It is available as clean SVG.
- HOF blue is `#1E4982`, white on blue. The typeface is Poppins Bold.
- The palette and type of the experience can go beyond the brand, but must feel like it belongs to HOF.

## Technical canvas (researched, Dec 2026)
- **Stack:** Vite + TypeScript, GSAP 3.15 (all plugins free: ScrollTrigger, SplitText, Flip, DrawSVG, MorphSVG) and Lenis smooth scroll. Hosted statically on Vercel.
- **WebGL:** a single shared WebGL canvas (Three.js) that can do:
  - film grain, vignette and halation
  - light leaks
  - displacement and dissolve transitions between photos
  - instanced "dust of light" particles
  - cheap god rays
  - scroll-velocity distortion
  It is GPU-tiered, with a DOM/CSS fallback for low-end devices and reduced motion.
- **Audio:** a custom Web Audio engine. Its parts:
  - music, ambience, SFX and voice buses
  - equal-power crossfades of an ambient bed per chapter
  - music ducked automatically when a video plays
  - an SFX sprite
  - stereo panning tied to scroll or cursor
  Audio needs one deliberate **"enter with sound"** gesture, with an "enter in silence" option. Sound must be *moderate* and tasteful.
- **Media:** video uses H.264 MP4 with posters and captions. Images use AVIF/WebP with blur-up placeholders.
- **Accessibility:** prefers-reduced-motion, captions, keyboard support, and a plain "view everything" archive path.
- **Placeholder assets:** real stock media from Pexels, Unsplash and Mixkit (video, photos, music, SFX), plus DAD's own public photos. Final assets swap in later through one content file.
- **Reference experiences:**
  - *Mouthful of Dust* (State Library Victoria): a cinematic WebGL documentary with artefacts as chapter anchors.
  - SBS *The Boat*: graphic-novel scrollytelling with sound beds.
  - NYT *Snow Fall*
  - NFB *Bear 71*
  - Igloo Inc: a WebGL entry gate and restrained SFX.
  - Lusion

## Constraints
- It must be fully responsive and feel native on a phone in portrait orientation, not just "shrunk".
- It must be respectful and reverent, yet warm and joyful. This is a Nigerian (Lagos) Pentecostal church honouring a spiritual father. It must not be kitschy, have emoji, or feel like a corporate microsite.
- The client is an amateur committee: every placeholder must be obviously replaceable.
