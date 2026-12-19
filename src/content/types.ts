/**
 * The content model. Every piece of media is referenced by a slot key
 * (src/media/slots.ts); the generated manifest resolves keys to built files.
 * A slot that resolves to nothing makes its scene degrade gracefully.
 * Text copy carries its own `status` so the committee can see what is still a stand-in.
 */
import type { SlotKey } from '../media/slots';

export type Status = 'placeholder' | 'final';

/**
 * A slot that the media pipeline may not have built yet (new keys land in slots.ts later).
 * Resolves through media() like any SlotKey; an unknown key simply resolves to nothing.
 */
export type MediaRef = SlotKey | (string & {});

/** Focal point of an image as fractions of its width and height, applied as object-position. */
export type Focal = [x: number, y: number];

export interface Person {
  name: string;
  role?: string;
}

/** A line of timed text (seconds from the start of its media). */
export interface Timed {
  t: number;
  text: string;
}

export interface Station {
  slot: SlotKey;
  alt: string;
  /** What he carried or gave in this season. Never dates, never history. */
  caption: string;
  /** Where DAD is in the frame, so portrait crops keep him centred. */
  focal?: Focal;
  /** Optional small gold label above the caption on phone ("A season of teaching" style, never a year).
   *  Empty: the phone stage shows the photo's number instead ("3 of 8"). */
  label?: string;
  status: Status;
}

export interface Saying {
  person: Person;
  phrase: string;
  slot: SlotKey;
  /** 'placeholder' while the phrase is one of his public slogans, not the steward's own. */
  status: Status;
}

export type LampKind = 'lesson' | 'word' | 'smile';

export interface Lamp {
  kind: LampKind;
  title: string;
  people: Person[];
  slot: SlotKey;
  /** Still shown while the clip is pending (falls back to the lamp candle). */
  poster?: MediaRef;
  status: Status;
}

export interface Witness {
  people: Person[];
  /** Short line under the names (who they are to Lekki). Optional. */
  note?: string;
  /** One short line in their own words, shown big and quiet beside their photo. Optional:
   *  until it arrives the card shows `witnesses.pending`. Never invent words in their name. */
  quote?: string;
  slot: SlotKey;
}

/** A KJV verse used as a stand-in, always with its reference. */
export interface Verse {
  text: string;
  ref: string;
}

export interface Letter {
  writer: Person;
  /** Transcription shown by "Read in type" (and the stand-in calligraphy). */
  text: string;
  /** Scan slot when it exists (key not in SLOTS yet → undefined). */
  scan?: string;
  status: Status;
}

export interface Gift {
  slot: SlotKey;
  label: string;
}

export interface CreditGroup {
  role: string;
  names: string[];
}

export interface Story {
  gate: { line: string };
  thisway: {
    lead: string;
    solstice: string;
    verse: { text: string; ref: string };
    sky: SlotKey;
  };
  walkway: {
    title: string;
    lead: string;
    stations: Station[];
    flowers: SlotKey[];
    flowersStill: SlotKey;
  };
  sayings: {
    title: string;
    lead: string;
    items: Saying[];
    chorusLead: string;
    chorus: SlotKey;
    dad: SlotKey;
    dadLabel: string;
  };
  lamps: {
    title: string;
    lead: string;
    verse: { text: string; ref: string };
    items: Lamp[];
  };
  witnesses: {
    title: string;
    lead: string;
    verse: { text: string; ref: string };
    items: Witness[];
    kids: { title: string; note: string; slot: SlotKey };
    backplate: SlotKey;
    /** Atmospheric title-card plates, cycled through the cards (no faces). */
    plates: MediaRef[];
    /** Role line when a witness has no note of their own. */
    role: string;
    pending: string;
  };
  film: { title: string; lead: string; cut3: SlotKey; full: SlotKey; poster: SlotKey };
  father: {
    title: string;
    by: Person;
    lines: Timed[];
    /** KJV scripture about fathers, shown until her recording and words arrive. Never words in her name. */
    standIn: Verse[];
    voice: SlotKey;
    pending: string;
    status: Status;
  };
  song: {
    title: string;
    by: string;
    lead: string;
    lines: Timed[];
    audio: SlotKey;
    still: SlotKey;
    stillFocal?: Focal;
    status: Status;
  };
  table: {
    title: string;
    lead: string;
    still: SlotKey;
    cake: SlotKey;
    gifts: Gift[];
    basket: SlotKey;
    /** Shown while the basket photo is pending. */
    basketFallback: MediaRef[];
    lettersLead: string;
    letters: Letter[];
  };
  turn: {
    listen: string;
    look: string;
    verse: { text: string; ref: string };
    walking: string;
    front: SlotKey;
    back: SlotKey;
    walls: SlotKey;
    video: SlotKey;
  };
  prayer: {
    title: string;
    lines: Timed[];
    voice: SlotKey;
    closing: SlotKey;
    /** Congregation, hands raised. When absent the room is simply dark. */
    still: MediaRef;
    fallback: string;
    amen: string;
  };
  heritage: {
    line: string;
    from: string;
    mum: { name: string; line: string; slot: SlotKey };
    sunrise: SlotKey;
    credits: CreditGroup[];
  };
}
