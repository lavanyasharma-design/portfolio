// Sound settings. Change values here, never inside engine.js.
// ?sound on any page opens a live panel with all of this; "copy settings" gives it back as JSON.
//
// 2026-12-17 (hers): the harp read shrill. Now calm, heavy, reverbed: a palette of sounds (SOUNDS)
// and every place sound is wired (PLACES) picks its own sound, note and pattern, so she can choose
// what plays where. All notes come from one scale (G major pentatonic), so any mix of places and
// any order of presses stays in tune.
// (12 Nov 2026 was one folk harp note with the grand piano under it at 50% on every press; it's
// kept in the palette as "harp + piano (before)" to compare against.)

// The notes a place can use, low to high (G major pentatonic, G2 to G5). Patterns step along this.
export const LADDER = [
  'G2', 'A2', 'B2', 'D3', 'E3',
  'G3', 'A3', 'B3', 'D4', 'E4',
  'G4', 'A4', 'B4', 'D5', 'E5', 'G5',
]

// What a press plays, starting from the place's note: [steps up the ladder, ms later, volume].
export const PATTERNS = {
  single:  { label: 'one note',           notes: [[0, 0, 1]] },
  pair:    { label: 'note + soft answer', notes: [[0, 0, 1], [3, 170, 0.5]] },
  chord:   { label: 'rolled chord',       notes: [[0, 0, 1], [2, 45, 0.7], [3, 90, 0.6]] },
  flutter: { label: 'quick run up',       notes: [[0, 0, 1], [1, 65, 0.8], [2, 130, 0.65], [3, 195, 0.5]] },
}

// The palette. Each sound is made of parts (a sample folder, or a synthesised handpan or bowl,
// each at its own level), shaped the same way:
//   bright  how far the top end reaches (Hz). Lower is softer and more muffled
//   echo    how much goes to the reverb (0 to 1)
//   room    which reverb: 'room' (short) or 'hall' (long)
//   length  how long a note rings (s)
//   soft    how gently a note starts (ms). 0 is a crisp strike
//   level   volume of this sound against the others
// The synthesised ones cost no download.
export const SOUNDS = {
  handpan: {
    label: 'handpan', parts: [{ kind: 'handpan', level: 1 }],
    bright: 3200, echo: 0.14, room: 'room', length: 1.8, soft: 13, level: 0.45,
  },
  softHandpan: {
    label: 'soft handpan', parts: [{ kind: 'handpan', level: 1, dark: true }],
    bright: 900, echo: 0.16, room: 'room', length: 1.4, soft: 22, level: 0.5,
  },
  feltPiano: {
    label: 'felt piano', parts: [{ kind: 'samples', folder: 'grand-piano', level: 1 }],
    bright: 1900, echo: 0.13, room: 'room', length: 2.1, soft: 19, level: 0.6,
  },
  hallPiano: {
    label: 'hall piano', parts: [{ kind: 'samples', folder: 'grand-piano', level: 1 }],
    bright: 2800, echo: 0.65, room: 'hall', length: 3.6, soft: 4, level: 1,
  },
  pianoHandpan: {
    label: 'handpan + piano', parts: [{ kind: 'handpan', level: 0.8 }, { kind: 'samples', folder: 'grand-piano', level: 0.6 }],
    bright: 2200, echo: 0.5, room: 'hall', length: 3.2, soft: 6, level: 1,
  },
  bowl: {
    label: 'singing bowl', parts: [{ kind: 'bowl', level: 1 }],
    bright: 3000, echo: 0.45, room: 'hall', length: 5, soft: 40, level: 0.9,
  },
  harp: {
    label: 'old harp', parts: [{ kind: 'samples', folder: 'folk-harp', level: 1 }, { kind: 'samples', folder: 'grand-piano', level: 0.5 }],
    bright: 5000, echo: 0.47, room: 'hall', length: 1.3, soft: 12, level: 0.9,
  },
  none: { label: 'silent', parts: [], bright: 3000, echo: 0, room: 'room', length: 1, soft: 0, level: 0 },
}

// Every place sound is wired, in the order the panel lists them. A press counts as many notes as
// its pattern plays, except the butterflies, which count as one note however many they play.
// Not wired yet: a "next" button at the end of a case study (add a place when it's built).
export const PLACES = {
  work:      { label: '[work]',    sound: 'handpan',     note: 'A3', pattern: 'single' },
  about:     { label: '[about]',   sound: 'handpan',     note: 'E4', pattern: 'single' },
  play:      { label: '[play]',    sound: 'handpan',     note: 'A4', pattern: 'single' },
  email:     { label: 'email',     sound: 'softHandpan', note: 'G4', pattern: 'single' },
  linkedin:  { label: 'LinkedIn',  sound: 'softHandpan', note: 'D5', pattern: 'single' },
  x:         { label: 'X',         sound: 'softHandpan', note: 'E5', pattern: 'single' },
  butterfly: { label: 'butterfly', sound: 'feltPiano',   note: 'E3', pattern: 'flutter', countsOne: true },
}

// Shared by every sound
export const TONE = {
  rooms: { room: 1.4, hall: 4.3 },   // reverb lengths (s)
  warmth: { hz: 240, db: 6 },        // low shelf: body at the bottom
  outputDb: -13,
  compressor: { threshold: -20, knee: 14, ratio: 3, attack: 0.006, release: 0.25 },
  humanise: 0.67,                    // tiny random changes in pitch and loudness
}

// Recordings on disk (midi number -> file). Anything in between is pitch-shifted from the nearest
// one. Only the files the current places need are downloaded.
// grand-piano A2 to C4 added 2026-12-17 (Salamander, the same source; 4.5 s, mono) for the low notes.
export const SAMPLES = {
  'folk-harp':   { 62:'D4', 64:'E4', 66:'Fs4', 68:'Gs4', 70:'As4', 74:'D5', 76:'E5', 78:'Fs5', 80:'Gs5', 82:'As5', 86:'D6', 88:'E6', 90:'Fs6' },
  'grand-piano': { 45:'A2', 48:'C3', 51:'Ds3', 54:'Fs3', 57:'A3', 60:'C4', 63:'Ds4', 66:'Fs4', 69:'A4', 72:'C5', 75:'Ds5', 78:'Fs5', 81:'A5', 84:'C6', 87:'Ds6', 90:'Fs6' },
}

export const LIMITS = { maxVoices: 24, retriggerMs: 140, butterflyRetriggerMs: 450 }

// For the colophon (the piano line is required while any place uses the piano; the handpan and
// the bowl are synthesised and owe nobody)
export const SOUND_CREDITS = [
  'Grand piano samples from the Salamander Grand Piano by Alexander Holm, CC BY 3.0.',
  'Folk harp samples from the Versilian Community Sample Library by Versilian Studios, CC0.',
]
