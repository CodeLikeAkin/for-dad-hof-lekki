/**
 * Every media slot in the experience (E3 owns; hand-written).
 * Naming: '<scene>.<item>'. story.ts references these keys; `media(key)` in
 * ./manifest.generated.ts resolves them to built assets (or undefined = not yet available → scene degrades).
 *
 * kind: what the manifest entry will be. `null` in `src` (see scripts/media/sources.json) = pending real asset.
 * A pending slot with a poster resolves to an entry of its kind carrying only `image` (no video/audio/youtube),
 * so playable(slot) is undefined while entry(slot).image renders a real poster.
 */
export const SLOTS = {
  /* 1 This Way */
  'thisway.sky': { kind: 'video', desc: 'Shoreline at blue hour, muted 8–12 s loop (GL grades it pre-dawn).' },
  'thisway.ambience': { kind: 'audio', desc: 'Waves + harmattan breeze loop (ambience bed).' },

  /* 2 Walkway: DAD public photos, hero first, teaching photos nearest the door */
  'walkway.station-1': { kind: 'image', desc: 'HERO: DAD on the blue stage facing the congregation (hof_DAD-Hero-Image).' },
  'walkway.station-2': { kind: 'image', desc: 'DAD studio portrait, denim jacket (newman_1).' },
  'walkway.station-3': { kind: 'image', desc: 'DAD clean portrait, grey suit (yt_avatar).' },
  'walkway.station-4': { kind: 'image', desc: 'DAD close-up, joyful, hands raised (Lekki video thumbnail, text cropped off).' },
  'walkway.station-5': { kind: 'image', desc: 'Congregation worshipping, DAD on screen (hof_Image-1).' },
  'walkway.station-6': { kind: 'image', desc: 'DAD preaching, white auditorium (Stronger Together banner).' },
  'walkway.station-7': { kind: 'image', desc: 'DAD in a blue suit teaching on stage (pam_ Teaching Ministries).' },
  'walkway.station-8': { kind: 'image', desc: 'DAD preaching on the HOF stage (hof_Image-4) — nearest the door.' },
  'walkway.flowers-1': { kind: 'video', desc: 'White flowers in the breeze, muted loop (between stations).' },
  'walkway.flowers-2': { kind: 'video', desc: 'White rose blooming on black, muted loop.' },
  'walkway.flowers-still': { kind: 'image', desc: 'White flowers still (poster frame) for tier-0 / data-saver.' },
  'walkway.dust': { kind: 'video', desc: 'Dust floating on black (screen-blend overlay loop).' },
  'walkway.music': { kind: 'audio', desc: 'Music bed: piano + cello.' },

  /* 3 The Things You Always Say */
  'sayings.1': { kind: 'audio', desc: 'Sis Toluwaleyi says her phrase (pending recording).' },
  'sayings.2': { kind: 'audio', desc: 'Bro Beloved says his phrase (pending recording).' },
  'sayings.3': { kind: 'audio', desc: 'Mr Kehinde Adeboboye says his phrase (pending recording).' },
  'sayings.4': { kind: 'audio', desc: 'Dr Sharon Adeshina says her phrase (pending recording).' },
  'sayings.5': { kind: 'audio', desc: 'Bro Lekan Akinbule says his phrase (pending recording).' },
  'sayings.6': { kind: 'audio', desc: 'Bro Tobi Terry says his phrase (pending recording).' },
  'sayings.chorus': { kind: 'audio', desc: 'Chorus stand-in swell (used by engine.chorus() when no saying recordings exist).' },
  'sayings.dad': { kind: 'youtube', desc: 'Chorus payoff: DAD himself saying one of the phrases (YouTube window).' },
  'sayings.roomtone': { kind: 'audio', desc: 'Room tone bed (voices only scene).' },

  /* 4 Seven Lamps */
  'lamps.lesson-1': { kind: 'video', desc: 'Lessons from our Father: Faith Fashola × Mr Oluchukwu Michael (pending; poster-only entry: DAD teaching, hof_Image-4).' },
  'lamps.lesson-2': { kind: 'video', desc: 'Lessons from our Father: Faith Fashola × Bro Damilare Tunji-Ajayi (pending; poster-only entry: studio microphone, warm).' },
  'lamps.lesson-3': { kind: 'video', desc: 'Lessons from our Father: Faith Fashola × Dcn Demola Eesuola (pending; poster-only entry: DAD teaching, hero photo).' },
  'lamps.word-1': { kind: 'youtube', desc: 'A word: 1-minute teaching clip of DAD (YouTube window).' },
  'lamps.word-2': { kind: 'youtube', desc: 'A word: 1-minute teaching clip of DAD (YouTube window).' },
  'lamps.word-3': { kind: 'youtube', desc: 'A word: spare teaching clip of DAD (YouTube window).' },
  'lamps.smile-1': { kind: 'video', desc: 'A smile: blooper of DAD (pending).' },
  'lamps.smile-2': { kind: 'video', desc: 'A smile: blooper of DAD (pending; poster-only entry: DAD laughing, Lekki thumbnail).' },
  'lamps.flame': { kind: 'video', desc: 'Lamp flame in the wind, muted loop (lamp glass texture).' },
  'lamps.candle': { kind: 'video', desc: 'Candle being lit in the dark, muted loop.' },
  'lamps.music': { kind: 'audio', desc: 'Music bed: fingerpicked guitar, light.' },

  /* 5 The Witnesses (people order follows story.ts) */
  'witnesses.1': { kind: 'video', desc: 'Mr & Mrs Adeniji (pending).' },
  'witnesses.2': { kind: 'video', desc: 'Pastor Dan & Dcns Deborah Kalu (pending).' },
  'witnesses.3': { kind: 'video', desc: 'Mr & Mrs Adeoye (pending).' },
  'witnesses.4': { kind: 'video', desc: 'Pastor & Mrs AdeBliss Paul (pending).' },
  'witnesses.5': { kind: 'video', desc: 'Mr & Mrs Olanrewaju (pending).' },
  'witnesses.6': { kind: 'video', desc: 'Mr & Mrs Kayode Taiwo (pending).' },
  'witnesses.7': { kind: 'video', desc: 'Mr & Mrs Babajide (pending).' },
  'witnesses.8': { kind: 'video', desc: 'Mr & Mrs Bolaji Ajiboye (pending).' },
  'witnesses.9': { kind: 'video', desc: 'Dcn Uche (pending).' },
  'witnesses.10': { kind: 'video', desc: 'Dcns Titilope (pending).' },
  'witnesses.11': { kind: 'video', desc: 'Sister Oyin (pending).' },
  'witnesses.12': { kind: 'video', desc: 'Bro Victor Adepoju (pending).' },
  'witnesses.kids': { kind: 'video', desc: 'Heritage Kids appreciation film (pending).' },
  'witnesses.backplate': { kind: 'video', desc: 'Candles burning in a church, defocused muted loop behind portraits.' },
  'witnesses.plate-1': { kind: 'video', desc: 'Title-card backplate: warm light through a curtained window, muted 8 s loop (no faces).' },
  'witnesses.plate-2': { kind: 'video', desc: 'Title-card backplate: candle bokeh, muted 8 s loop (no faces).' },
  'witnesses.plate-3': { kind: 'video', desc: 'Title-card backplate: Bible pages turning by night, muted 8 s loop (no faces).' },
  'witnesses.plate-4': { kind: 'video', desc: 'Title-card backplate: microphone in golden light, muted 6.5 s loop (no faces).' },
  'witnesses.music': { kind: 'audio', desc: 'Music bed: ambient, low (ducked under voices).' },

  /* 6 The Doors: The Film */
  'film.cut3': { kind: 'video', desc: 'The 3-minute cut (placeholder: reel from DAD photos).' },
  'film.full': { kind: 'video', desc: 'The full documentary (placeholder: same reel; final = external host / YouTube).' },
  'film.poster': { kind: 'image', desc: 'Film poster frame.' },

  /* 7 FATHER */
  'father.voice': { kind: 'audio', desc: 'Spoken word "FATHER" by Mrs Olufunmi Michael (pending).' },
  'father.drone': { kind: 'audio', desc: 'Cello drone loop under the spoken word.' },
  'father.ink': { kind: 'video', desc: 'Expanding ink matte (for ink-bleed transitions).' },

  /* 8 The Song */
  'song.audio': { kind: 'audio', desc: 'Joyful Sounds rendition (placeholder: CC0 African choir with percussion).' },
  'song.still': { kind: 'image', desc: 'The HOF choir on stage (hof_Image-3-1).' },

  /* 9 The Table */
  'table.still': { kind: 'image', desc: 'Candle-lit still life: cake with candles in the dark.' },
  'table.cake': { kind: 'video', desc: 'Cake with burning candles in the dark, muted loop.' },
  'table.candles': { kind: 'video', desc: 'Wax dripping down birthday candles, muted loop.' },
  'table.pen': { kind: 'video', desc: 'Calligrapher writing with a fountain pen, muted loop (letters).' },
  'table.gift-fragrance': { kind: 'image', desc: 'Gift: luxury fragrance (pending).' },
  'table.gift-cufflinks': { kind: 'image', desc: 'Gift: cufflinks (pending).' },
  'table.gift-journal': { kind: 'image', desc: 'Gift: pen and journal (pending).' },
  'table.gift-wallet': { kind: 'image', desc: 'Gift: leather wallet (pending).' },
  'table.basket': { kind: 'image', desc: 'The basket of letters: woven basket still, moody grade like the gifts (Commons CC0 stand-in).' },
  'table.murmur': { kind: 'audio', desc: 'Congregation murmur ambience.' },

  /* 10 The Turn */
  'turn.front': { kind: 'image', desc: 'Plate ahead of DAD before the turn: tall double doors, slightly open, light behind (drawn to match the Film doors).' },
  'turn.walls': { kind: 'image', desc: '2048×512 strip of walkway photos + flowers for the whip-pan walls.' },
  'turn.back': { kind: 'image', desc: 'Behind him: a crowd of HOF members, wide montage, sunrise from behind (placeholder still).' },
  'turn.video': { kind: 'video', desc: 'Shout-out: members walking toward camera, "Happy birthday, DAD!" (placeholder: slow pan across a montage of many members).' },
  'turn.feet': { kind: 'video', desc: 'Feet walking (no faces), muted loop for the gold-line floor.' },
  'turn.flare': { kind: 'video', desc: 'Sunlight flare overlay (screen blend) as dawn enters.' },
  'turn.music': { kind: 'audio', desc: 'Music bed: hopeful swell.' },

  /* 11 A Father's Prayer */
  'prayer.voice': { kind: 'audio', desc: "DAD's Father's Prayer recording (pending, recorded on the day)." },
  'prayer.closing': { kind: 'audio', desc: "Pastor Dan's closing (pending)." },
  'prayer.flame': { kind: 'video', desc: 'Candle flame on black, muted loop (tier-0 flame / reference).' },
  'prayer.still': { kind: 'image', desc: 'Prayer backdrop: the congregation with hands raised (hof_Image-1 lower half), dark warm grade.' },

  /* 12 Heritage */
  'heritage.sunrise': { kind: 'video', desc: 'Sunrise over the sea, muted loop behind the final card.' },
  'heritage.mum': { kind: 'image', desc: 'DAD and MUM studio portrait (newman_2).' },
  'heritage.birds': { kind: 'audio', desc: 'Morning birds ambience.' },

  /* Engine-internal audio (E3) */
  'motif.a': { kind: 'audio', desc: 'Piano motif take A (unresolved) — This Way.' },
  'motif.b': { kind: 'audio', desc: 'Piano motif take B (deceptive) — the Turn.' },
  'motif.resolve': { kind: 'audio', desc: 'Piano motif resolved — final card only.' },
  sfx: { kind: 'audio', desc: 'SFX sprite (offsets in sfxSprite).' },
} as const;

export type SlotKey = keyof typeof SLOTS;
export type SlotKind = (typeof SLOTS)[SlotKey]['kind'];
