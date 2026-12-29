/**
 * AmbientComposer — Eno and Budd. No beat and no tune, only a wide slow pad
 * that never quite repeats, a drone under it, and single piano notes left to
 * ring in an enormous room. One chord may last the whole phrase.
 */

import type { NoteName, ScaleType, ChordQuality } from '../types';
import type { Voicing, Motif, SectionShape, SectionType, CadenceType } from './types';
import type { MoodComposer, Progression } from './mood-composer';
import { PRESET } from './voices';
import { ComposerRandom } from './random';

const AMBIENT_ROOTS: readonly NoteName[] = ['C', 'D', 'E', 'F', 'G', 'A', 'Bb'];

const AMBIENT_SCALES: readonly ScaleType[] = ['lydian', 'major', 'dorian'];

/**
 * Ambient "progressions" are really chord pairs that oscillate — or one
 * chord that holds the whole phrase. `barsPerChord: 4` means one chord per
 * full phrase; `barsPerChord: 2` means two chords over 4 bars.
 */
const AMBIENT_PROGRESSIONS: readonly Progression[] = [
  // single-chord drones (4 bars of one chord)
  { degrees: [0],        qualities: ['sus2'],                       barsPerChord: 4 },
  { degrees: [0],        qualities: ['maj7'],                       barsPerChord: 4 },
  { degrees: [3],        qualities: ['sus2'],                       barsPerChord: 4 },  // held IV for lydian lift
  // slow two-chord oscillations (2 bars each)
  { degrees: [0, 5],     qualities: ['sus2', 'min7'],               barsPerChord: 2 },
  { degrees: [0, 3],     qualities: ['maj7', 'maj7'],               barsPerChord: 2 },
  { degrees: [0, 1],     qualities: ['sus2', 'min7'],               barsPerChord: 2 },  // Isus-ii for modal drift
  { degrees: [1, 4], qualities: ['min7', 'sus4'], barsPerChord: 2 },
  { degrees: [5, 0], qualities: ['min7', 'sus2'], barsPerChord: 2 },
];

export class AmbientComposer extends ComposerRandom implements MoodComposer {
  readonly name = 'ambient';
  readonly roomSize = 8;

  pickKey(): { root: NoteName; scaleType: ScaleType } {
    return { root: this.pick(AMBIENT_ROOTS), scaleType: this.pick(AMBIENT_SCALES) };
  }

  pickTempo(): number {
    // 62-78 BPM — Eno-slow. Tempo almost doesn't matter at this pace but it
    // still affects phrase length (longer phrases at slower tempos).
    return 62 + this.random() * 16;
  }

  pickVoicing(): Voicing {
    return {
      bass: {
        groove: 'hold',
        sound: 'sine',
        attack: 2.0,
        release: 4.0,
        lpf: 400,
        gain: 0.309,
        pan: 0.5,
        octaveOffset: -2,
      },
      chord: {
        groove: 'hold',
        ...PRESET.superPad,
        attack: 2.6,
        release: 4.5,
        lpf: 1500,
        gain: 0.131,
        room: 0.7,
        pan: 0.5,
        octaveOffset: -1,
      },
      // An upper harmonic emerges only at the crest of the swell.
      pad: {
        sound: 'sine', groove: 'hold', attack: 2.4, release: 3.6,
        vib: 0.8, vibmod: 0.05, gain: 0.0848, room: 0.78, pan: 0.62, octaveOffset: 0,
      },
      color: {
        responses: [
          [[22, 8, 2], [56, 8, 1]],
          [[12, 4, 1], [40, 8, 2]],
          [[34, 10, 1]],
        ],
        // Harold Budd's piano, felt on the hammers
        sound: 'gm_piano',
        attack: 0.02,
        release: 3.5,
        lpf: 1900,
        gain: 0.511,
        room: 0.8,
        pan: 0.29,
        delay: 0.18,
        octaveOffset: 0,
      },
    };
  }

  buildProgression(_scaleType: ScaleType): Progression {
    return this.pick(AMBIENT_PROGRESSIONS);
  }

  buildMotif(_scaleType: ScaleType): Motif {
    // A contour for the few notes the detail voice leaves over the drone.
    const pitches = this.pick([[2, 1, 0], [0, 2, 1], [1, 0, 2], [2, 0, 1]]);
    return { pitches, rhythm: [1, 2, 1], length: 4 };
  }

  sectionShape(type: SectionType): SectionShape {
    switch (type) {
      case 'intro':
        return { bars: 8, activeRoles: new Set(['chord']), intensity: 0.25 };
      case 'build':
        return { bars: 12, activeRoles: new Set(['bass', 'chord', 'color']), intensity: 0.40 };
      case 'peak':
        return { bars: 16, activeRoles: new Set(['bass', 'chord', 'pad', 'color']), intensity: 0.55 };
      case 'breakdown':
        return { bars: 12, activeRoles: new Set(['bass', 'pad', 'color']), intensity: 0.30 };
      case 'groove':
        return { bars: 16, activeRoles: new Set(['bass', 'chord', 'color']), intensity: 0.50 };
    }
  }

  motifSlots(bars: number): boolean[] {
    // No lead ever fires — this field is irrelevant for ambient.
    return Array.from({ length: bars }, () => false);
  }

  cadenceFor(_sectionType: SectionType, _phraseIdx: number, _totalPhrases: number): CadenceType {
    return 'open';
  }

  tonicQuality(): ChordQuality {
    // Ambient prefers the unresolved hover of sus2 over a triad's tonic.
    return 'sus2';
  }
}
