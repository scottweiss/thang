/**
 * BlockheadComposer — a dusty sampler. Blockhead, J Dilla, Madlib.
 *
 * 82-96 BPM, minor and dorian, loose. Everything sounds lifted from a record:
 * a finger bass, a driven harpsichord chopped into the beat, a flute loop, a
 * low choir and palm-muted guitar. The boom-bap comes first and hits harder
 * than lo-fi's, with skittering rim shots behind it.
 */

import type { NoteName, ScaleType, ChordQuality } from '../types';
import type { Voicing, Motif, SectionShape, SectionType, CadenceType, PulsePattern, Swing } from './types';
import type { MoodComposer, Progression } from './mood-composer';
import { ComposerRandom } from './random';

const BLOCKHEAD_ROOTS: readonly NoteName[] = ['C', 'F', 'Bb', 'Eb', 'G', 'A', 'D'];

const BLOCKHEAD_PROGRESSIONS: readonly Progression[] = [
  // i-IV-ii-V (minor jazz turnaround)
  { degrees: [0, 3, 1, 4], qualities: ['min7', 'dom7', 'min7', 'dom7'], barsPerChord: 1 },
  // vi-ii-I-V (jazz comp)
  { degrees: [5, 1, 0, 4], qualities: ['min7', 'min7', 'maj7', 'dom7'], barsPerChord: 1 },
  // i-iv-V-i
  { degrees: [0, 3, 4, 0], qualities: ['min7', 'min7', 'dom7', 'min9'], barsPerChord: 1 },
  // Imaj7-VIImaj7 slow (2 bars each) — modal dorian feel
  { degrees: [0, 6],       qualities: ['maj7', 'maj7'],                 barsPerChord: 2 },
  // ii-V vamp held 2 bars each
  { degrees: [1, 4],       qualities: ['min9', 'dom7'],                 barsPerChord: 2 },
  { degrees: [3, 2, 6, 0], qualities: ['dom7', 'min7', 'maj7', 'min9'], barsPerChord: 1 },
  { degrees: [6, 3], qualities: ['maj7', 'dom7'], barsPerChord: 2 },
];

export class BlockheadComposer extends ComposerRandom implements MoodComposer {
  readonly name = 'blockhead';
  readonly roomSize = 1;

  pickKey(): { root: NoteName; scaleType: ScaleType } {
    const root = this.pick(BLOCKHEAD_ROOTS);
    // Dorian bias for jazz-modal feel; minor second; major rare
    const r = this.random();
    const scaleType: ScaleType = r < 0.50 ? 'dorian' : r < 0.85 ? 'minor' : 'major';
    return { root, scaleType };
  }

  swing(): Swing | null {
    return { amount: 0.15, slicesPerBar: 4 };
  }

  pickTempo(): number {
    return 82 + this.random() * 14;  // 82-96 BPM
  }

  pickVoicing(): Voicing {
    return {
      bass: {
        groove: 'broken',
        sound: 'gm_electric_bass_finger',
        attack: 0.01,
        decay: 0.45,
        sustain: 0.2,
        release: 0.3,
        lpf: 700,
        gain: 0.753,
        pan: 0.5,
        octaveOffset: -2,
      },
      chord: {
        groove: 'chop',
        sound: 'gm_harpsichord',
        distort: 0.25,
        attack: 0.005,
        decay: 0.7,
        sustain: 0.3,
        release: 0.15,
        lpf: 1900,
        gain: 0.258,
        room: 0.45,
        pan: 0.5,
        octaveOffset: -1,
      },
      lead: {
        sound: 'gm_flute',
        attack: 0.03,
        decay: 0.25,
        sustain: 0.5,
        release: 0.6,
        lpf: 2400,
        gain: 0.395,
        room: 0.35,
        delay: 0.15,
        pan: 0.67,
        octaveOffset: 0,
      },
      color: {
        responses: [
          [[10, 2, 1], [14, 2, 2], [38, 2, 2], [44, 4, 0]],
          [[2, 2, 0], [6, 2, 2], [26, 4, 1], [58, 2, 1]],
          [[12, 2, 2], [28, 2, 1], [30, 2, 0], [50, 2, 1], [56, 4, 2]],
        ],
        sound: 'gm_electric_guitar_muted',
        attack: 0.005,
        release: 0.2,
        lpf: 3000,
        gain: 0.864,
        room: 0.3,
        pan: 0.3,
        octaveOffset: 0,
      },
      pad: {
        // A choir from the back of the record, with the top rolled off
        sound: 'gm_choir_aahs',
        attack: 0.4,
        release: 0.8,
        lpf: 1300,
        gain: 0.116,
        room: 0.4,
        pan: 0.6,
        octaveOffset: -1,
        voiceLeading: 'rooted',
      },
      pulse: {
        kick: {
          sound: 'bd',
          bank: 'LinnDrum',
          attack: 0.001,
          release: 0.28,
          lpf: 1800,
          gain: 0.416,
          pan: 0.5,
        },
        snare: {
          sound: 'sd',
          bank: 'LinnDrum',
          nudge: 0.012,
          attack: 0.002,
          release: 0.20,
          lpf: 2800,
          gain: 0.25,
          pan: 0.5,
          room: 0.35,
        },
        hat: {
          sound: 'hh',
          bank: 'LinnDrum',
          nudge: -0.003,
          attack: 0.001,
          release: 0.06,
          gain: 0.114,
          pan: 0.55,
        },
        perc: {
          // Rim clicks — ghost-snare skitter, J Dilla trademark
          sound: 'rim',
          bank: 'LinnDrum',
          attack: 0.001,
          release: 0.08,
          lpf: 4000,
          gain: 0.156,
          pan: 0.48,
        },
      },
    };
  }

  buildProgression(_scaleType: ScaleType): Progression {
    return this.pick(BLOCKHEAD_PROGRESSIONS);
  }

  buildMotif(_scaleType: ScaleType): Motif {
    // Bluesy — lean on b3/b7 (positions 1 and 3 of min7/dom7 chord tones).
    // Include triplet-simulation rhythms for a shuffled feel.
    const cellPool = [
      { pitches: [3, 1, 0],       rhythm: [0.33, 0.33, 0.34] },     // 7-3-1 triplet fall
      { pitches: [1, 3, 1, 0],    rhythm: [0.5, 0.5, 0.5, 1.5] },   // 3-7-3-1 gesture
      { pitches: [0, 1, 3, 1],    rhythm: [0.5, 0.5, 0.5, 1.0] },   // 1-3-7-3
      { pitches: [3, 2, 1, 0],    rhythm: [0.5, 0.5, 0.5, 1.0] },   // 7-5-3-1 descent
      { pitches: [1, 0, 3],       rhythm: [0.33, 0.33, 0.34] },     // 3-1-7 blue triplet
      { pitches: [0, 3, 1, 2],    rhythm: [0.5, 0.5, 0.5, 0.75] },  // 1-7-3-5 zigzag
    ];
    const cell = this.pick(cellPool);
    return { pitches: [...cell.pitches], rhythm: [...cell.rhythm], length: cell.rhythm.reduce((a, b) => a + b, 0) };
  }

  sectionShape(type: SectionType): SectionShape {
    switch (type) {
      case 'intro':
        return { bars: 4, activeRoles: new Set(['bass', 'pulse']), intensity: 0.50 };
      case 'build':
        return { bars: 12, activeRoles: new Set(['bass', 'chord', 'color', 'pulse']), intensity: 0.60 };
      case 'peak':
        return { bars: 16, activeRoles: new Set(['bass', 'chord', 'pad', 'lead', 'color', 'pulse']), intensity: 0.75 };
      case 'breakdown':
        return { bars: 4, activeRoles: new Set(['chord', 'lead', 'color']), intensity: 0.45 };
      case 'groove':
        return { bars: 16, activeRoles: new Set(['bass', 'chord', 'lead', 'color', 'pulse']), intensity: 0.65 };
    }
  }

  motifSlots(bars: number): boolean[] {
    // Call-response — lead on odd bars mostly, letting chords speak between
    if (bars === 4) return [true, false, true, true];
    if (bars === 8) return [true, false, true, true, false, true, false, true];
    return Array.from({ length: bars }, (_, i) => i % 2 === 0 || i === bars - 1);
  }

  cadenceFor(sectionType: SectionType, phraseIdx: number, totalPhrases: number): CadenceType {
    const isLast = phraseIdx === totalPhrases - 1;
    if (isLast && sectionType === 'peak') return 'closed';
    if (isLast) return 'half';
    return 'open';
  }

  buildPulse(sectionType: SectionType, _phraseIdx: number, _totalPhrases: number): PulsePattern | null {
    if (sectionType === 'breakdown') return null;
    // Boom-bap: kick on 1 + "and" of 2 + 3; snare on 2 and 4; swung hats.
    return {
      baseline: {
        kick:  'bd ~ ~ bd bd ~ ~ ~',
        snare: '~ ~ sd ~ ~ ~ sd ~',
        hat:   'hh hh ~ hh hh ~ hh hh',
        perc:  '~ rim ~ ~ rim ~ rim ~',
      },
      // Boom-bap fill — preserve the swung kick, just add snare flam at
      // the end of the bar plus extra rim skitter.
      answer: this.pick([
        { kick: 'bd ~ ~ bd bd ~ ~ bd', perc: '~ rim ~ ~ ~ rim rim ~' },
        { kick: 'bd ~ ~ ~ ~ bd ~ ~', hat: 'hh ~ hh hh ~ hh hh ~' },
      ]),
      fill: {
        kick:  'bd ~ ~ bd bd ~ ~ ~',
        snare: '~ ~ sd ~ ~ sd sd sd',
        hat:   'hh hh ~ hh hh ~ hh hh',
        perc:  '~ rim ~ rim rim ~ rim ~',
      },
    };
  }

  tonicQuality(): ChordQuality {
    return 'min7';
  }
}
