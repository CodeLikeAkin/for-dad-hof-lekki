/**
 * THE content file. Everything DAD reads or hears is set here.
 *
 * To replace a stand-in:
 *  - Media: put the real file in place via the media pipeline (scripts/media/sources.json),
 *    rebuild, and the slot's status becomes 'final'. Nothing here changes.
 *  - Text: edit the string and set its `status: 'final'`.
 *
 * Copy guardrail (npm run check:content enforces it): no years, no founding dates,
 * no former church names, nothing from before Heritage of Faith. No age. No emoji.
 * Present tense, second person: he is walked with, never "remembered".
 */
import type { Story } from './types';

const P = 'placeholder' as const;

export const story: Story = {
  gate: { line: 'A gift from your children in Lekki.' },

  thisway: {
    lead: 'You have walked into that hall more times than any of us can count. Today, let us walk you in.',
    solstice: 'You were born on the day the light starts coming back.',
    verse: {
      text: 'The lines are fallen unto me in pleasant places; yea, I have a goodly heritage.',
      ref: 'Psalm 16:6',
    },
    sky: 'thisway.sky',
  },

  walkway: {
    title: 'The walkway',
    lead: 'On the walls, some of what you carry, and some of what you have given.',
    stations: [
      { slot: 'walkway.station-1', alt: 'DAD on the stage, facing the congregation.', caption: 'You carry the Word into the room, and the room becomes a home.', focal: [0.9, 0.42], status: P },
      { slot: 'walkway.station-2', alt: 'A portrait of DAD in a denim jacket.', caption: 'Off the stage you are the same man: the same warmth, the same laugh.', status: P },
      { slot: 'walkway.station-3', alt: 'A portrait of DAD in a grey suit.', caption: 'You have carried us in prayer more often than we know.', status: P },
      { slot: 'walkway.station-4', alt: 'DAD smiling, hands raised.', caption: 'You looked at Lekki and saw a family before we were one.', focal: [0.5, 0.3], status: P },
      { slot: 'walkway.station-5', alt: 'The congregation worshipping, DAD on the screen.', caption: 'You gave us a place to stand together. This is home.', focal: [0.6, 0.35], status: P },
      { slot: 'walkway.station-6', alt: 'DAD preaching in a white auditorium.', caption: 'Stronger believers, stronger families, stronger local churches. You carry all three, and you taught us to carry them too.', focal: [0.48, 0.42], status: P },
      { slot: 'walkway.station-7', alt: 'DAD teaching on stage in a blue suit.', caption: 'Wisdom. Power. Utterance. You gave us the Word plainly, until it was ours.', focal: [0.55, 0.3], status: P },
      { slot: 'walkway.station-8', alt: 'DAD preaching on the Heritage of Faith stage.', caption: 'And still you teach. This way, DAD. The doors are just ahead.', focal: [0.67, 0.45], status: P },
    ],
    flowers: ['walkway.flowers-1', 'walkway.flowers-2'],
    flowersStill: 'walkway.flowers-still',
  },

  sayings: {
    title: 'The things you always say',
    lead: 'Some things you said once. Some things you said until they became ours.',
    // Stand-ins: his public slogans. Replace each phrase with what the steward actually recorded.
    items: [
      { person: { name: 'Sis Toluwaleyi' }, phrase: 'All for Christ. Christ for all.', slot: 'sayings.1', status: P },
      { person: { name: 'Bro Beloved' }, phrase: 'We don’t fall in love. We walk in love.', slot: 'sayings.2', status: P },
      { person: { name: 'Mr Kehinde Adeboboye' }, phrase: 'We don’t just go through life. We grow through life.', slot: 'sayings.3', status: P },
      { person: { name: 'Dr Sharon Adeshina' }, phrase: 'Wisdom. Power. Utterance.', slot: 'sayings.4', status: P },
      { person: { name: 'Bro Lekan Akinbule' }, phrase: 'God’s Word will change your life forever.', slot: 'sayings.5', status: P },
      { person: { name: 'Bro Tobi Terry' }, phrase: 'This is home.', slot: 'sayings.6', status: P },
    ],
    chorusLead: 'Now all of us, together.',
    chorus: 'sayings.chorus',
    dad: 'sayings.dad',
    dadLabel: 'And then, you.',
  },

  lamps: {
    title: 'Seven lamps',
    lead: 'A week of you: what you taught us, what you told us, and what made us laugh.',
    verse: { text: 'Thy word is a lamp unto my feet, and a light unto my path.', ref: 'Psalm 119:105' },
    // The clips that exist come first; pending lessons show a still and an "Arrives soon" chip.
    items: [
      { kind: 'word', title: 'You are different, not less', people: [{ name: 'DAD' }], slot: 'lamps.word-1', status: P },
      { kind: 'smile', title: 'Between takes', people: [{ name: 'DAD' }], slot: 'lamps.smile-1', status: P },
      { kind: 'word', title: 'The lines fall in pleasant places', people: [{ name: 'DAD' }], slot: 'lamps.word-2', status: P },
      { kind: 'lesson', title: 'Lessons from our Father', people: [{ name: 'Faith Fashola' }, { name: 'Mr Oluchukwu Michael' }], slot: 'lamps.lesson-1', poster: 'lamps.lesson-1', status: P },
      { kind: 'smile', title: 'When the microphone was still on', people: [{ name: 'DAD' }], slot: 'lamps.smile-2', poster: 'lamps.smile-2', status: P },
      { kind: 'lesson', title: 'Lessons from our Father', people: [{ name: 'Faith Fashola' }, { name: 'Bro Damilare Tunji-Ajayi' }], slot: 'lamps.lesson-2', poster: 'lamps.lesson-2', status: P },
      { kind: 'lesson', title: 'Lessons from our Father', people: [{ name: 'Faith Fashola' }, { name: 'Dcn Demola Eesuola' }], slot: 'lamps.lesson-3', poster: 'lamps.lesson-3', status: P },
    ],
  },

  witnesses: {
    title: 'The witnesses',
    lead: 'They line the way for you. Each one carries something you gave them.',
    verse: {
      text: 'For though ye have ten thousand instructers in Christ, yet have ye not many fathers: for in Christ Jesus I have begotten you through the gospel.',
      ref: '1 Corinthians 4:15',
    },
    // Each witness: people, optional note (who they are to Lekki), optional quote (one short line
    // in their own words, from their recording), and the slot their photo or clip arrives in.
    items: [
      { people: [{ name: 'Mr & Mrs Adeniji' }], slot: 'witnesses.1' },
      { people: [{ name: 'Pastor Dan & Dcns Deborah Kalu' }], note: 'Resident Pastor, Lekki', slot: 'witnesses.2' },
      { people: [{ name: 'Mr & Mrs Adeoye' }], slot: 'witnesses.3' },
      { people: [{ name: 'Pastor & Mrs AdeBliss Paul' }], slot: 'witnesses.4' },
      { people: [{ name: 'Mr & Mrs Olanrewaju' }], slot: 'witnesses.5' },
      { people: [{ name: 'Mr & Mrs Kayode Taiwo' }], slot: 'witnesses.6' },
      { people: [{ name: 'Mr & Mrs Babajide' }], slot: 'witnesses.7' },
      { people: [{ name: 'Mr & Mrs Bolaji Ajiboye' }], slot: 'witnesses.8' },
      { people: [{ name: 'Dcn Uche' }], slot: 'witnesses.9' },
      { people: [{ name: 'Dcns Titilope' }], slot: 'witnesses.10' },
      { people: [{ name: 'Sister Oyin' }], slot: 'witnesses.11' },
      { people: [{ name: 'Bro Victor Adepoju' }], slot: 'witnesses.12' },
    ],
    kids: { title: 'Heritage Kids', note: 'The youngest witnesses have something to say too.', slot: 'witnesses.kids' },
    backplate: 'witnesses.backplate',
    plates: ['witnesses.plate-1', 'witnesses.plate-2', 'witnesses.plate-3', 'witnesses.plate-4'],
    role: 'Heritage of Faith, Lekki',
    pending: 'Their words arrive with their voices',
  },

  film: {
    title: 'Through the doors',
    lead: 'The film your children in Lekki made for you.',
    cut3: 'film.cut3',
    full: 'film.full',
    poster: 'film.poster',
  },

  father: {
    title: 'FATHER',
    by: { name: 'Mrs Olufunmi Michael', role: 'A spoken word' },
    // Timed lines arrive with her recording (one entry per line, t = seconds).
    lines: [],
    // Stand-ins: scripture about fathers (KJV), not words in her name. Her lines replace these.
    standIn: [
      { text: 'And he shall turn the heart of the fathers to the children, and the heart of the children to their fathers.', ref: 'Malachi 4:6' },
      { text: 'The glory of children are their fathers.', ref: 'Proverbs 17:6' },
      { text: 'Like as a father pitieth his children, so the LORD pitieth them that fear him.', ref: 'Psalm 103:13' },
    ],
    voice: 'father.voice',
    pending: 'A spoken word by Mrs Olufunmi Michael arrives here.',
    status: P,
  },

  song: {
    title: 'Joyful Sounds',
    by: 'The Lekki choir',
    lead: 'A song written for you, and sung as you walk in.',
    // Stand-in refrain until the choir sends the lyric sheet (t = seconds into the song).
    lines: [
      { t: 0, text: 'Happy birthday, DAD,' },
      { t: 6, text: 'we walk in the light you carried.' },
    ],
    audio: 'song.audio',
    still: 'song.still',
    stillFocal: [0.48, 0.3],
    status: P,
  },

  table: {
    title: 'The table',
    lead: 'A cake, a few gifts, and a basket of letters.',
    still: 'table.still',
    cake: 'table.cake',
    gifts: [
      { slot: 'table.gift-fragrance', label: 'A fragrance' },
      { slot: 'table.gift-cufflinks', label: 'Cufflinks' },
      { slot: 'table.gift-journal', label: 'A pen and a journal' },
      { slot: 'table.gift-wallet', label: 'A leather wallet' },
    ],
    basket: 'table.basket',
    basketFallback: ['table.still'],
    lettersLead: 'Each one in their own hand. Take your time.',
    // Stand-ins until the scans arrive (writer names come with the scans).
    letters: [
      { writer: { name: 'A Lekki leader' }, text: 'DAD, thank you for teaching us that love is a verb. We are still learning it, and we are learning it from you. Happy birthday.', status: P },
      { writer: { name: 'A Lekki leader' }, text: 'You once told us that the house is only as strong as the families in it. Our family is stronger because of you. Happy birthday, sir.', status: P },
      { writer: { name: 'A Lekki leader' }, text: 'Thank you for every Sunday you gave us your best. We see it, and we thank God for you.', status: P },
      { writer: { name: 'A Lekki leader' }, text: 'You made the Word plain enough for a child and deep enough for a lifetime. Happy birthday, DAD.', status: P },
      { writer: { name: 'A Lekki leader' }, text: 'You call us to grow through life, not just go through it. This year, we pray that you see the harvest of everything you have sown.', status: P },
      { writer: { name: 'A Lekki leader' }, text: 'DAD, thank you for sharing MUM with us, and for showing us what a home looks like.', status: P },
      { writer: { name: 'A Lekki leader' }, text: 'All for Christ, Christ for all. You live it before you preach it. Happy birthday from all of us.', status: P },
      { writer: { name: 'A Lekki leader' }, text: 'We came as strangers and you made us sons and daughters. Thank you for being our father in the faith.', status: P },
    ],
  },

  turn: {
    listen: 'Listen.',
    look: 'DAD, look behind you.',
    verse: { text: 'I have no greater joy than to hear that my children walk in truth.', ref: '3 John 1:4' },
    walking: 'Here we are, walking.',
    front: 'turn.front',
    back: 'turn.back',
    walls: 'turn.walls',
    video: 'turn.video',
  },

  prayer: {
    title: 'A Father’s Prayer',
    lines: [],
    voice: 'prayer.voice',
    closing: 'prayer.closing',
    still: 'prayer.still',
    fallback: 'On the day, you prayed over us. We will keep it here.',
    amen: 'Amen.',
  },

  heritage: {
    line: 'Happy birthday, DAD.',
    from: 'From your children at Heritage of Faith, Lekki.',
    mum: { name: 'Pastor Funlola Alabi', line: 'And MUM, thank you for sharing him with us.', slot: 'heritage.mum' },
    sunrise: 'heritage.sunrise',
    credits: [
      {
        role: 'Testimonies',
        names: [
          'Mr & Mrs Adeniji', 'Pastor Dan & Dcns Deborah Kalu', 'Mr & Mrs Adeoye', 'Pastor & Mrs AdeBliss Paul',
          'Mr & Mrs Olanrewaju', 'Mr & Mrs Kayode Taiwo', 'Mr & Mrs Babajide', 'Mr & Mrs Bolaji Ajiboye',
          'Dcn Uche', 'Dcns Titilope', 'Sister Oyin', 'Bro Victor Adepoju', 'Heritage Kids',
        ],
      },
      {
        role: 'The things you always say',
        names: ['Sis Toluwaleyi', 'Bro Beloved', 'Mr Kehinde Adeboboye', 'Dr Sharon Adeshina', 'Bro Lekan Akinbule', 'Bro Tobi Terry'],
      },
      {
        role: 'Lessons from our Father',
        names: ['Faith Fashola', 'Mr Oluchukwu Michael', 'Bro Damilare Tunji-Ajayi', 'Dcn Demola Eesuola'],
      },
      { role: 'FATHER, a spoken word', names: ['Mrs Olufunmi Michael'] },
      { role: 'The song', names: ['Joyful Sounds, the Lekki choir'] },
      { role: 'The letters', names: ['The leaders of Heritage of Faith, Lekki'] },
      { role: 'The shout-out', names: ['Pastor Dan Kalu, Resident Pastor', 'Every member of Heritage of Faith, Lekki'] },
    ],
  },
};
