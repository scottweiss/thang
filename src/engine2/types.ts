/**
 * engine2 — a clean-slate generative music model.
 *
 * Concepts are first-class: Piece > Section > Phrase > Motif. Mood is a
 * MoodComposer instance (not a string switch). Voicing declares which roles
 * are active per piece. The Performer turns a Phrase + Voicing into one
 * self-contained Strudel pattern (no post-processing regex).
 */

import type { Mood, NoteName, ScaleType, ChordQuality } from '../types';

/**
 * A voicing role. Seven roles cover the polyphonic palette:
 *   bass   — low register, slow-moving, harmonic foundation
 *   chord  — midrange comping, often rhythmically articulated
 *   pad    — sustained atmospheric layer, distinct from rhythmic chord
 *            (active alongside chord in moods that want a wash underneath
 *            stab voicings, e.g. strings under disco brass)
 *   lead   — melodic voice that carries the tune (motif statements)
 *   arp    — continuous chord-tone arpeggio, complements lead's gestures
 *            with non-stop motion (the trance/synth-disco arp staple)
 *   color  — ornaments, sparkle, sparse high-register sprinkle
 *   pulse  — drums / rhythmic percussion
 */
export type Role = 'bass' | 'chord' | 'pad' | 'lead' | 'arp' | 'color' | 'pulse';

export interface Instrument {
  /** Strudel sound name (soundfont id, 'sine'/'triangle'/etc, or synth preset) */
  sound: string;
  attack?: number;
  decay?: number;
  sustain?: number;
  release?: number;
  /** FM modulation index (for FM synths only) */
  fmIndex?: number;
  /** FM harmonicity ratio */
  fmH?: number;
  /** Low-pass filter cutoff in Hz */
  lpf?: number;
  /** Filter resonance */
  lpq?: number;
  /** Reverb room amount (0-1) */
  room?: number;
  /** Reverb length. The composer sets one for the whole band, which shares a room. */
  roomSize?: number;
  /** Delay send (0-1) */
  delay?: number;
  /** Base gain for this role before per-note dynamics */
  gain: number;
  /** Pan position (0=left, 0.5=center, 1=right) */
  pan?: number;
  /** Octave offset — added to the base octave the performer picks for this role */
  octaveOffset?: number;
  /** Supersaw voice count */
  unison?: number;
  /** Stereo spread of unison voices (0-1) */
  spread?: number;
  /** Detune of unison voices */
  detune?: number;
  /** Filter envelope depth and shape (used with lpf) */
  lpenv?: number;
  lpattack?: number;
  lpdecay?: number;
  lpsustain?: number;
  /** Vibrato rate (Hz) and depth */
  vib?: number;
  vibmod?: number;
  /** Waveshaping distortion amount */
  distort?: number;
  /** Phaser depth */
  phaser?: number;
  /** FM envelope: curve and decay */
  fmEnv?: 'exp' | 'lin';
  fmDecay?: number;
  /** Micro-timing in seconds (positive = late) */
  nudge?: number;
  /** Drums only: depth (0-1) to duck the shared pitched-voice orbit on every hit (sidechain feel) */
  duck?: number;
  /** Drum-machine bank, e.g. 'RolandTR909' (drums only) */
  bank?: string;
  /** Depth (0-1) of per-note velocity accents on grid-rendered roles; omit for the role default */
  accent?: number;
  /** Optional second hit behind a kick or snare, sharing its timing. */
  layer?: { sound: string; gain: number; nudge?: number };
  /** Color responses over four bars, in sixteenths. Zero-based chord
   * tones follow the local harmony, even for altered and suspended chords. */
  responses?: [onset: number, length: number, tone: number][][];
  /** Rhythmic articulation of a voice, chosen by the mood. */
  groove?: 'offbeat' | 'octaves' | 'broken' | 'walk' | 'pickup' | 'stabs' | 'roll' | 'chop' | 'hold'
    | 'oompah' | 'waltz' | 'gate' | 'skank' | 'lazy' | 'dub';
  /**
   * Voice-leading style for chord rendering. Most pads (Rhodes, halo,
   * polysynth) sound natural with `'free'` voice leading — inversions are
   * chosen to minimise semitone movement, which gives sustained voicings
   * elegance and connection. Stab-style instruments (brass, strings,
   * sawtooth pads) lose their punch when inverted; for those, set
   * `'rooted'` — the chord stays in root position and only register
   * (octave) is smoothed across changes. Defaults to `'free'`.
   */
  voiceLeading?: 'free' | 'rooted';
}

/**
 * The pulse role carries multiple independent drum voices. Each voice is
 * its own Instrument (different sample, different gain, different filter).
 */
export interface PulseVoicing {
  kick?: Instrument;
  snare?: Instrument;
  hat?: Instrument;
  perc?: Instrument;
}

/**
 * A bundle of step-pattern strings, one per drum voice. Each string covers
 * one bar of Strudel-syntax steps (sample name = hit, `~` = rest, `*N` =
 * multiply). Example kick for four-on-the-floor: `"bd bd bd bd"`.
 */
export interface PulseStrings {
  kick?: string;
  snare?: string;
  hat?: string;
  perc?: string;
}

/**
 * Drum pattern for a phrase. `baseline` is the bar-string each voice plays
 * across the phrase; `fill` is an optional 1-bar substitution played on the
 * very last bar of the section's final phrase, giving every section an
 * audible landing.
 */
export interface PulsePattern {
  baseline: PulseStrings;
  /** Third-bar variation, independent of the last-bar transition fill. */
  answer?: PulseStrings;
  fill?: PulseStrings;
}

/** Which roles are active, and what instrument(s) play each */
export interface Voicing {
  bass?: Instrument;
  chord?: Instrument;
  pad?: Instrument;
  lead?: Instrument;
  arp?: Instrument;
  color?: Instrument;
  pulse?: PulseVoicing;
}

/**
 * A melodic cell with zero-based indices into the chord. Indices wrap
 * into the next octave, so 3 means an octave root on a triad or a seventh
 * on a seventh chord.
 *
 * The rhythm array gives each pitch's duration in beats (1 = quarter
 * note, 0.5 = eighth, 2 = half). Rests between notes are NOT represented
 * here — the Performer decides placement within a bar.
 */
export interface Motif {
  pitches: number[];
  rhythm: number[];
  /** Total motif length in beats */
  length: number;
}

export type CadenceType = 'open' | 'half' | 'closed';

/** A melody note in sixteenths and diatonic steps above the tonic. */
export interface TuneNote {
  at: number;
  len: number;
  step: number;
}

/** What a phrase does with the listener's hook. */
export type Development =
  | 'statement' | 'sequence' | 'mirror' | 'echo' | 'fragments' | 'halftime' | 'hint' | 'climb' | 'return';

/** One phrase of the hook. The detail voice plays the answer, and takes the
 * whole tune in sections where the lead is resting. */
export interface Tune {
  kind: Development;
  lead: TuneNote[];
  answer: TuneNote[];
}

/**
 * A Phrase is a self-contained 4-bar (or 8-bar) musical statement with
 * its own chord progression and motivic content. When the piece advances,
 * it moves to the next Phrase — not the next tick.
 */
export interface Phrase {
  /** Phrase length in bars (typically 4) */
  bars: number;
  /** One chord per `barsPerChord` bars */
  barsPerChord: number;
  chordDegrees: number[];       // length = bars / barsPerChord
  chordQualities: ChordQuality[];
  /** Lead motif for this phrase */
  motif: Motif;
  /** A second gesture for alternate statements of the lead. */
  reply?: Motif;
  /**
   * Which bar positions within the phrase get a motif statement.
   * For AABA over 4 bars: [true, true, false, true] (B = rest).
   */
  motifSlots: boolean[];
  /** Stable random choices for the response notes and rhythmic ornaments. */
  detail?: number;
  /** Replaces the motif when the piece is written around a hook. */
  tune?: Tune;
  /** How the phrase ends harmonically */
  cadence: CadenceType;
  /** Drum pattern — rendered if voicing.pulse is defined and section includes 'pulse' */
  pulse?: PulsePattern | null;
}

export type SectionType = 'intro' | 'build' | 'peak' | 'breakdown' | 'groove';

export interface SectionShape {
  bars: number;
  activeRoles: Set<Role>;
  /** Target dynamic level for this section (0-1, affects overall gain) */
  intensity: number;
}

export interface Section {
  type: SectionType;
  shape: SectionShape;
  phrases: Phrase[];
  /**
   * The base motif for this entire section. Phrases derive their motif
   * via developMotif() from this base — no random re-roll per phrase.
   */
  baseMotif: Motif;
}

/** Swing feel: `slicesPerBar` 4 swings eighth notes, 8 swings sixteenths. */
export interface Swing {
  amount: number;
  slicesPerBar: number;
}

export interface Arrangement {
  sections: Section[];
  arpMotif?: Motif;
  /** Keep the unedited score for voice leading, so edits stay local. */
  originalSections?: Section[];
  /** On later passes the Build follows this Groove, skipping the Intro. */
  priorGroove?: Section;
}

export interface Piece extends Arrangement {
  /** Two bars of melody supplied by the listener. */
  hook?: TuneNote[];
  key: { root: NoteName; scaleType: ScaleType };
  tempo: number;           // BPM
  voicing: Voicing;
  /** Current position within the arc */
  currentSectionIdx: number;
  currentPhraseIdx: number;
  moodName: Mood;
  /** Optional swing feel applied to the whole rendered phrase */
  swing?: Swing;
}
