/**
 * A MoodComposer answers the composition-time questions that define a mood.
 * Replaces ~250 scattered `Record<Mood, T>` tables with a single object per
 * mood that owns its identity.
 */

import type { NoteName, ScaleType, ChordQuality } from '../types';
import type { Voicing, Motif, SectionShape, SectionType, CadenceType, PulsePattern, Swing } from './types';

export interface Progression {
  /** One entry per `barsPerChord` bars */
  degrees: number[];
  qualities: ChordQuality[];
  barsPerChord: number;
}

/**
 * Optional cadence-enforcement hook. The engine forces the last phrase of
 * every section to land on tonic ('closed' cadence). Each mood may define
 * its preferred tonic chord quality — e.g. lofi prefers maj7, trance min,
 * ambient sus2. Defaults to the quality of the first degree-0 chord found
 * in the natural progression, or 'maj'/'min' based on scale type.
 */
export type TonicHint = ChordQuality | undefined;

export interface MoodComposer {
  name: string;

  /** Fresh key every time; respects mood aesthetic (bright/dark, etc) */
  pickKey(): { root: NoteName; scaleType: ScaleType };

  /** BPM for this piece; may vary slightly within the mood's range */
  pickTempo(): number;

  /** Which instruments play which roles for this mood */
  pickVoicing(): Voicing;

  /** Build a 4-bar chord loop. Called once per phrase. */
  buildProgression(scaleType: ScaleType): Progression;

  /**
   * Build a short melodic cell. Scale degrees are 0-based (0 = tonic,
   * 2 = third, 4 = fifth, etc). The Performer maps these onto the actual
   * key at render time.
   */
  buildMotif(scaleType: ScaleType): Motif;

  /** Structure for a section: length, active roles, target intensity */
  sectionShape(type: SectionType): SectionShape;

  /** Which bar positions in a 4-bar phrase carry a motif statement */
  motifSlots(bars: number): boolean[];

  /** Cadence type for the phrase ending — determines chord targeting */
  cadenceFor(sectionType: SectionType, phraseIdxWithinSection: number, totalPhrases: number): CadenceType;

  /**
   * Drum pattern for a phrase (optional — return null if this mood doesn't
   * use drums, or if the section shouldn't). Called once per phrase. The
   * returned `baseline` plays on every bar; the optional `fill` plays on
   * the final bar of the section's last phrase.
   */
  buildPulse?(sectionType: SectionType, phraseIdx: number, totalPhrases: number): PulsePattern | null;

  /**
   * Optional override of this mood's tonic chord quality, used when the
   * engine enforces a 'closed' cadence on the last phrase of a section.
   * If undefined, the engine picks the quality of the first degree-0 chord
   * in the natural progression, or falls back to 'maj'/'min'.
   */
  tonicQuality?(): TonicHint;

  /**
   * Optional arp pattern: chord-tone indices + rhythm filling exactly one
   * bar of 4 beats. The performer loops this per bar of the phrase, with
   * the chord-tone indices auto-conformed to whatever chord is sounding.
   *
   * If undefined and the voicing declares an `arp` instrument, the
   * performer uses a default 16th-note 1-3-5-3 cascade.
   */
  buildArp?(scaleType: ScaleType): Motif;

  /** Optional swing feel for the whole piece; omit or return null for straight time. */
  swing?(): Swing | null;
}
