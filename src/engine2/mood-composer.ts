/**
 * A MoodComposer answers the composition-time questions that define a mood.
 * Replaces ~250 scattered `Record<Mood, T>` tables with a single object per
 * mood that owns its identity.
 */

import type { Mood, NoteName, ScaleType, ChordQuality } from '../types';
import type { Voicing, Motif, SectionShape, SectionType, CadenceType, PulsePattern, Swing } from './types';

export interface Progression {
  /** One entry per `barsPerChord` bars */
  degrees: number[];
  qualities: ChordQuality[];
  barsPerChord: number;
}

/**
 * Optional cadence-enforcement hook. For a closed cadence each mood may define
 * its preferred tonic chord quality — e.g. lofi prefers maj7, trance min,
 * ambient sus2. Defaults to the tonic triad of the selected mode.
 */
export type TonicHint = ChordQuality | undefined;

export interface MoodComposer {
  readonly name: Mood;

  /** Fresh key every time; respects mood aesthetic (bright/dark, etc) */
  pickKey(): { root: NoteName; scaleType: ScaleType };

  /** BPM for this piece; may vary slightly within the mood's range */
  pickTempo(): number;

  /** Which instruments play which roles for this mood */
  pickVoicing(): Voicing;

  /** Build a 4-bar chord loop. Called once per phrase. */
  buildProgression(scaleType: ScaleType): Progression;

  /**
   * Build a short melodic cell. Indices start at the root of the current
   * chord (0 = root, 1 = third, 2 = fifth for a triad). The Performer maps these onto the actual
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
   * The harmonic rules adapt the extension to the mode.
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

  /** Length of the shared reverb, from a dry booth at 1 to a cathedral at 8. */
  readonly roomSize: number;

  /** Optional swing feel for the whole piece; omit or return null for straight time. */
  swing?(): Swing | null;
}
