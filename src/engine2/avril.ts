/**
 * AvrilComposer — a Paris courtyard. Yann Tiersen, *Amélie*, valse musette.
 *
 * The one mood in three. Each beat is a full turn of a waltz: piano bass, then
 * two chords. An accordion sings over it, a violin answers and a cello joins at
 * Peak. No drums. 58-72 turns a minute, minor-leaning but warm.
 */

import type { NoteName, ScaleType, ChordQuality } from '../types';
import type { Voicing, Motif, SectionShape, SectionType, CadenceType, Swing } from './types';
import type { MoodComposer, Progression } from './mood-composer';
import { ComposerRandom } from './random';

const AVRIL_ROOTS: readonly NoteName[] = ['A', 'D', 'E', 'G', 'C', 'F', 'Bb'];

const AVRIL_PROGRESSIONS: readonly Progression[] = [
  // i-iv-V-i minor cadence — classic Amélie
  { degrees: [0, 3, 4, 0], qualities: ['min', 'min', 'maj',  'min'], barsPerChord: 1 },
  // i-VI-III-VII (doom-soft variant)
  { degrees: [0, 5, 2, 4], qualities: ['min', 'maj', 'maj',  'maj'], barsPerChord: 1 },
  // vi-I-IV-V (starts minor, lifts to major by chord 2)
  { degrees: [5, 0, 3, 4], qualities: ['min', 'maj', 'maj',  'maj'], barsPerChord: 1 },
  // i-iv-VII-III (modal colour shift)
  { degrees: [0, 3, 6, 2], qualities: ['min', 'min', 'maj',  'maj'], barsPerChord: 1 },
  // i-V held slow (2 bars each) — reflective
  { degrees: [0, 4],       qualities: ['min', 'maj'],                barsPerChord: 2 },
  { degrees: [3, 0, 6, 2], qualities: ['min', 'min', 'maj', 'maj'], barsPerChord: 1 },
  { degrees: [2, 6, 5, 4], qualities: ['maj', 'maj', 'maj', 'sus4'], barsPerChord: 1 },
];

export class AvrilComposer extends ComposerRandom implements MoodComposer {
  readonly name = 'avril';
  readonly roomSize = 2.5;

  pickKey(): { root: NoteName; scaleType: ScaleType } {
    const root = this.pick(AVRIL_ROOTS);
    const scaleType: ScaleType = this.random() < 0.65 ? 'minor' : 'major';
    return { root, scaleType };
  }

  pickTempo(): number {
    return 58 + this.random() * 14;  // 58-72 BPM, one waltz bar to a beat
  }

  /** Full triplet swing puts the tune's offbeats on the third step of the waltz. */
  swing(): Swing {
    return { amount: 0.33, slicesPerBar: 4 };
  }

  pickVoicing(): Voicing {
    return {
      bass: {
        groove: 'waltz',
        sound: 'gm_piano',
        attack: 0.01,
        decay: 0.4,
        sustain: 0.56,
        release: 1.2,
        lpf: 1400,
        gain: 0.518,
        pan: 0.5,
        octaveOffset: -2,
      },
      chord: {
        groove: 'waltz',
        sound: 'gm_piano',
        attack: 0.01,
        decay: 0.3,
        sustain: 0.5,
        release: 0.25,
        lpf: 3000,
        gain: 0.193,
        room: 0.35,
        pan: 0.5,
        octaveOffset: -1,
      },
      lead: {
        sound: 'gm_accordion',
        attack: 0.05,
        decay: 0.2,
        sustain: 0.6,
        release: 0.4,
        lpf: 2800,
        gain: 0.341,
        room: 0.35,
        pan: 0.64,
        octaveOffset: 0,
      },
      color: {
        responses: [
          [[14, 2, 2], [26, 6, 1], [60, 4, 0]],
          [[6, 4, 1], [28, 4, 2], [46, 2, 1], [48, 8, 0]],
          [[22, 4, 2], [40, 4, 1], [52, 4, 0], [58, 4, 2]],
        ],
        sound: 'gm_violin',
        attack: 0.09,
        release: 0.5,
        lpf: 3400,
        gain: 0.293,
        room: 0.55,
        pan: 0.45,
        octaveOffset: 0,
      },
      pad: {
        sound: 'gm_cello', attack: 0.45, release: 1.5,
        sustain: 0.6, lpf: 1700, gain: 0.186, room: 0.32, pan: 0.3, octaveOffset: -2,
      },
    };
  }

  buildProgression(_scaleType: ScaleType): Progression {
    return this.pick(AVRIL_PROGRESSIONS);
  }

  buildMotif(_scaleType: ScaleType): Motif {
    // Lyrical, 4-5 notes, mixing long and short — question/answer shape.
    // Chord-tone indices: 0=root, 1=3rd, 2=5th, 3=root+oct.
    const cellPool = [
      { pitches: [0, 1, 2, 1],          rhythm: [1, 0.5, 0.5, 2] },
      { pitches: [2, 1, 0, 1, 0],       rhythm: [0.5, 0.5, 0.5, 0.5, 2] },
      { pitches: [0, 2, 3, 2, 1],       rhythm: [0.5, 0.5, 1, 0.5, 1.5] },
      { pitches: [1, 2, 3, 2],          rhythm: [1, 0.5, 0.5, 2] },
      { pitches: [0, 1, 0, 2, 1, 0],    rhythm: [0.5, 0.5, 0.5, 0.5, 1, 1] },
      { pitches: [3, 2, 1, 2],          rhythm: [1.5, 0.5, 1, 1] },
    ];
    const cell = this.pick(cellPool);
    return { pitches: [...cell.pitches], rhythm: [...cell.rhythm], length: cell.rhythm.reduce((a, b) => a + b, 0) };
  }

  sectionShape(type: SectionType): SectionShape {
    switch (type) {
      case 'intro':
        return { bars: 4, activeRoles: new Set(['bass', 'chord']), intensity: 0.40 };
      case 'build':
        return { bars: 8, activeRoles: new Set(['bass', 'chord', 'lead']), intensity: 0.50 };
      case 'peak':
        return { bars: 16, activeRoles: new Set(['bass', 'chord', 'lead', 'color', 'pad']), intensity: 0.75 };
      case 'breakdown':
        return { bars: 4, activeRoles: new Set(['pad', 'color']), intensity: 0.40 };
      case 'groove':
        return { bars: 12, activeRoles: new Set(['bass', 'chord', 'lead', 'color']), intensity: 0.65 };
    }
  }

  motifSlots(bars: number): boolean[] {
    // AABA — classic song form
    if (bars === 4) return [true, true, false, true];
    if (bars === 8) return [true, true, false, true, true, true, false, true];
    return Array.from({ length: bars }, (_, i) => i % 4 !== 2);
  }

  cadenceFor(sectionType: SectionType, phraseIdx: number, totalPhrases: number): CadenceType {
    const isLast = phraseIdx === totalPhrases - 1;
    if (sectionType === 'peak' && isLast) return 'closed';
    if (sectionType === 'breakdown') return 'open';
    if (isLast) return 'half';
    return 'open';
  }

  tonicQuality(): ChordQuality {
    return 'min';
  }
}
