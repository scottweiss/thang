/**
 * FlimComposer — a music box on a windowsill. Fragile, childlike, high.
 *
 * Music box lead, celesta figures, rolled harp chords and a soft ocarina.
 * Nothing sustains, so every part is a bright small sound that dies away, with
 * one low sine under it. No drums or pads. 66-80 BPM, major and lydian.
 */

import type { NoteName, ScaleType, ChordQuality } from '../types';
import type { Voicing, Motif, SectionShape, SectionType, CadenceType, Swing } from './types';
import type { MoodComposer, Progression } from './mood-composer';
import { ComposerRandom } from './random';

const FLIM_ROOTS: readonly NoteName[] = ['C', 'D', 'F', 'G', 'A', 'Bb'];

const FLIM_PROGRESSIONS: readonly Progression[] = [
  // I-IV-vi-V — pure diatonic warmth
  { degrees: [0, 3, 5, 4], qualities: ['maj',  'maj', 'min', 'maj'], barsPerChord: 1 },
  // I-vi-IV-I — gentle cradle
  { degrees: [0, 5, 3, 0], qualities: ['maj',  'min', 'maj', 'maj'], barsPerChord: 1 },
  // Iadd9-IVadd9 — two chords holding for 2 bars each
  { degrees: [0, 3],       qualities: ['add9', 'add9'],              barsPerChord: 2 },
  // I-iii-IV-V with add9 sparkle
  { degrees: [0, 2, 3, 4], qualities: ['add9', 'min', 'maj', 'maj'], barsPerChord: 1 },
  // I-V-vi-iii (pachelbel-ish)
  { degrees: [0, 4, 5, 2], qualities: ['maj',  'maj', 'min', 'min'], barsPerChord: 1 },
  { degrees: [5, 1, 4, 0], qualities: ['min7', 'maj', 'sus4', 'add9'], barsPerChord: 1 },
  { degrees: [1, 4, 0, 5], qualities: ['maj', 'add9', 'add9', 'min7'], barsPerChord: 1 },
];

export class FlimComposer extends ComposerRandom implements MoodComposer {
  readonly name = 'flim';
  readonly roomSize = 5;

  pickKey(): { root: NoteName; scaleType: ScaleType } {
    const root = this.pick(FLIM_ROOTS);
    const scaleType: ScaleType = this.random() < 0.70 ? 'major' : 'lydian';
    return { root, scaleType };
  }

  swing(): Swing | null {
    return { amount: 0.08, slicesPerBar: 4 };
  }

  pickTempo(): number {
    return 66 + this.random() * 14;  // 66-80 BPM
  }

  pickVoicing(): Voicing {
    return {
      bass: {
        sound: 'sine',
        attack: 0.15,
        decay: 0.5,
        sustain: 0.6,
        release: 1.5,
        lpf: 500,
        gain: 0.459,
        pan: 0.5,
        octaveOffset: -2,
        groove: 'hold',
      },
      chord: {
        groove: 'roll',
        sound: 'gm_orchestral_harp',
        attack: 0.005,
        decay: 0.9,
        sustain: 0.2,
        release: 1.4,
        lpf: 3000,
        gain: 0.201,
        room: 0.45,
        pan: 0.36,
        octaveOffset: 0,
      },
      lead: {
        sound: 'gm_music_box',
        attack: 0.005,
        decay: 0.3,
        sustain: 0.1,
        release: 1.8,
        lpf: 3400,
        gain: 0.534,
        room: 0.55,
        pan: 0.62,
        octaveOffset: 1,
      },
      color: {
        responses: [
          [[10, 2, 1], [12, 4, 2], [44, 4, 1]],
          [[16, 6, 2], [28, 4, 1], [56, 4, 0]],
          [[8, 4, 2], [22, 4, 0], [42, 2, 1], [46, 2, 2]],
        ],
        sound: 'gm_ocarina',
        attack: 0.06,
        release: 0.6,
        lpf: 3400,
        gain: 0.261,
        room: 0.65,
        pan: 0.45,
        octaveOffset: 0,
      },
      arp: {
        sound: 'gm_celesta', attack: 0.005, release: 1.2, lpf: 4200,
        gain: 0.153, room: 0.5, pan: 0.7, octaveOffset: 1,
      },
    };
  }

  buildProgression(_scaleType: ScaleType): Progression {
    return this.pick(FLIM_PROGRESSIONS);
  }

  buildArp(): Motif {
    // A three-note rocking figure leaves the second half of each bar open.
    return { pitches: this.pick([[0, 2, 1], [1, 0, 2], [0, 1, 3]]), rhythm: [0.75, 0.75, 0.5], length: 2 };
  }

  buildMotif(_scaleType: ScaleType): Motif {
    // Delicate 3-4 note stepwise patterns. Chord-tone indices — everything
    // lands on chord tones so it reads as cradle-safe.
    const cellPool = [
      { pitches: [0, 2, 1, 0],    rhythm: [0.75, 0.75, 0.75, 0.75] },  // 1-5-3-1 gentle
      { pitches: [2, 1, 0],       rhythm: [1.0, 1.0, 1.0] },           // 5-3-1 settle
      { pitches: [0, 1, 2, 1],    rhythm: [0.5, 0.5, 0.5, 1.5] },      // 1-3-5-3 arch
      { pitches: [1, 2, 1, 0],    rhythm: [0.5, 0.5, 1.0, 1.0] },      // 3-5-3-1 lullaby
      { pitches: [0, 2, 3, 2],    rhythm: [0.5, 0.5, 1.0, 1.0] },      // 1-5-root+oct-5
    ];
    const cell = this.pick(cellPool);
    return { pitches: [...cell.pitches], rhythm: [...cell.rhythm], length: cell.rhythm.reduce((a, b) => a + b, 0) };
  }

  sectionShape(type: SectionType): SectionShape {
    // Flim never shouts — intensity capped at 0.55.
    switch (type) {
      case 'intro':
        return { bars: 8, activeRoles: new Set(['lead', 'arp']), intensity: 0.30 };
      case 'build':
        return { bars: 8, activeRoles: new Set(['bass', 'chord', 'arp', 'color']), intensity: 0.40 };
      case 'peak':
        return { bars: 12, activeRoles: new Set(['bass', 'chord', 'lead', 'color', 'arp']), intensity: 0.55 };
      case 'breakdown':
        return { bars: 8, activeRoles: new Set(['chord', 'lead']), intensity: 0.35 };
      case 'groove':
        // Long enough for the tune to change shape before it comes home
        return { bars: 16, activeRoles: new Set(['bass', 'chord', 'lead', 'color']), intensity: 0.45 };
    }
  }

  motifSlots(bars: number): boolean[] {
    // Sparse statements — every other bar
    if (bars === 4) return [true, false, true, false];
    if (bars === 8) return [true, false, true, false, false, true, false, true];
    return Array.from({ length: bars }, (_, i) => i % 2 === 0);
  }

  cadenceFor(sectionType: SectionType, phraseIdx: number, totalPhrases: number): CadenceType {
    const isLast = phraseIdx === totalPhrases - 1;
    if (sectionType === 'peak' && isLast) return 'closed';
    if (isLast) return 'half';
    return 'open';
  }

  tonicQuality(): ChordQuality {
    return 'add9';
  }
}
