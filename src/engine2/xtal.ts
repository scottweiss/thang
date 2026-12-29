/**
 * Dream Dub — slow-moving modal chords and displaced echoes over a soft
 * shuffled break. The empty space after each call belongs to the delay.
 */

import type { NoteName, ScaleType, ChordQuality } from '../types';
import type { Voicing, Motif, SectionShape, SectionType, CadenceType, PulsePattern, Swing } from './types';
import type { MoodComposer, Progression } from './mood-composer';
import { ComposerRandom } from './random';

const XTAL_ROOTS: readonly NoteName[] = ['E', 'A', 'D', 'F#', 'G', 'C', 'Bb'];

const XTAL_PROGRESSIONS: readonly Progression[] = [
  // I-bVII-vi-V — mixolydian color (bVII = degree 6 flattened, but using
  // the 7th scale degree which is the flat-seven in mixolydian naturally)
  { degrees: [0, 6, 5, 4], qualities: ['maj7', 'maj7', 'min7', 'maj7'], barsPerChord: 1 },
  // I-V-IV-I lydian-ish
  { degrees: [0, 4, 3, 0], qualities: ['maj7', 'dom7', 'maj7', 'maj7'], barsPerChord: 1 },
  // I-iii-IV-V (gentle lift)
  { degrees: [0, 2, 3, 4], qualities: ['add9', 'min7', 'maj7', 'dom7'], barsPerChord: 1 },
  // I-IV oscillation — 2 bars each, holds the shimmer
  { degrees: [0, 3],       qualities: ['maj7', 'maj7'],                 barsPerChord: 2 },
  // I-vi-IV-V modal
  { degrees: [0, 5, 3, 4], qualities: ['add9', 'min7', 'maj7', 'dom7'], barsPerChord: 1 },
  { degrees: [4, 1, 0, 5], qualities: ['sus4', 'min7', 'maj7', 'min7'], barsPerChord: 1 },
  { degrees: [1, 0], qualities: ['maj7', 'add9'], barsPerChord: 2 },
];

export class XtalComposer extends ComposerRandom implements MoodComposer {
  readonly name = 'xtal';
  readonly roomSize = 6;

  pickKey(): { root: NoteName; scaleType: ScaleType } {
    const root = this.pick(XTAL_ROOTS);
    // Mixolydian / lydian primary; major fallback
    const r = this.random();
    const scaleType: ScaleType = r < 0.45 ? 'mixolydian' : r < 0.80 ? 'lydian' : 'major';
    return { root, scaleType };
  }

  swing(): Swing | null {
    return { amount: 0.05, slicesPerBar: 8 };
  }

  pickTempo(): number {
    return 100 + this.random() * 18;  // 100-118 BPM
  }

  pickVoicing(): Voicing {
    return {
      bass: {
        groove: 'pickup',
        // Fretless bass — warmer, more organic than synth_bass_1 (which trance owns)
        sound: 'gm_fretless_bass',
        attack: 0.02,
        decay: 0.4,
        sustain: 0.35,
        release: 0.4,
        lpf: 1100,
        gain: 0.513,
        pan: 0.5,
        octaveOffset: -2,
      },
      chord: {
        // Phasing FM glass, struck once per chord and left to bloom
        groove: 'hold',
        sound: 'sine', fmIndex: 1.6, fmH: 2, fmDecay: 1.4, fmEnv: 'exp', phaser: 0.35,
        attack: 0.12,
        release: 2.4,
        lpf: 3000,
        gain: 0.111,
        room: 0.50,
        pan: 0.5,
        octaveOffset: -1,
      },
      lead: {
        // Hollow and muffled, like the tape was dubbed twice
        sound: 'square', lpenv: 0.8, lpattack: 0.05, lpdecay: 0.4, lpsustain: 0.5, vib: 4.8, vibmod: 0.1,
        attack: 0.08,
        decay: 0.2,
        sustain: 0.65,
        release: 0.5,
        lpf: 1300,
        gain: 0.298,
        room: 0.45,
        delay: 0.46,
        pan: 0.65,
        octaveOffset: 0,
      },
      color: {
        responses: [
          [[10, 4, 1], [44, 4, 2], [58, 4, 0]],
          [[12, 4, 2], [26, 6, 1], [52, 6, 0]],
          [[6, 2, 1], [10, 6, 2], [42, 6, 0]],
        ],
        sound: 'gm_glockenspiel',
        attack: 0.005,
        release: 1.4,
        lpf: 4200,
        gain: 1.72,
        room: 0.60,
        pan: 0.45,
        octaveOffset: 1,
      },
      pad: {
        sound: 'gm_voice_oohs', attack: 0.7, release: 1.7,
        lpf: 2350, gain: 0.069, room: 0.6, pan: 0.32, octaveOffset: -1,
      },
      pulse: {
        kick: {
          sound: 'bd',
          bank: 'RolandTR707',
          attack: 0.001,
          release: 0.22,
          lpf: 1300,
          gain: 0.363,
          pan: 0.5,
        },
        snare: {
          sound: 'sd',
          bank: 'RolandTR707',
          attack: 0.002,
          release: 0.15,
          lpf: 2100,
          gain: 0.185,
          pan: 0.5,
          room: 0.5,
        },
        hat: {
          sound: 'hh',
          bank: 'RolandTR707',
          lpf: 4800,
          room: 0.35,
          attack: 0.001,
          release: 0.05,
          gain: 0.146,
          pan: 0.55,
        },
      },
    };
  }

  buildProgression(_scaleType: ScaleType): Progression {
    return this.pick(XTAL_PROGRESSIONS);
  }

  buildMotif(_scaleType: ScaleType): Motif {
    const { pitches, rhythm } = this.pick([
      { pitches: [2, 1], rhythm: [1.5, 0.75] },
      { pitches: [3, 2, 0], rhythm: [0.75, 0.25, 1.75] },
      { pitches: [1, 3, 2], rhythm: [0.5, 1.5, 0.5] },
      { pitches: [2, 4, 1], rhythm: [1.25, 0.5, 0.75] },
      { pitches: [1, 2], rhythm: [0.75, 1.75] },
    ]);
    return { pitches, rhythm, length: rhythm.reduce((a, b) => a + b, 0) };
  }

  sectionShape(type: SectionType): SectionShape {
    switch (type) {
      case 'intro':
        return { bars: 8, activeRoles: new Set(['pad', 'color']), intensity: 0.40 };
      case 'build':
        return { bars: 16, activeRoles: new Set(['bass', 'chord', 'pad', 'pulse']), intensity: 0.55 };
      case 'peak':
        return { bars: 16, activeRoles: new Set(['bass', 'chord', 'lead', 'color', 'pulse', 'pad']), intensity: 0.80 };
      case 'breakdown':
        return { bars: 8, activeRoles: new Set(['chord', 'pad', 'lead']), intensity: 0.40 };
      case 'groove':
        return { bars: 16, activeRoles: new Set(['bass', 'chord', 'lead', 'color', 'pulse']), intensity: 0.70 };
    }
  }

  motifSlots(bars: number): boolean[] {
    return Array.from({ length: bars }, (_, i) => i % 4 === 0 || i % 4 === 3);
  }

  cadenceFor(sectionType: SectionType, phraseIdx: number, totalPhrases: number): CadenceType {
    const isLast = phraseIdx === totalPhrases - 1;
    if (sectionType === 'peak' && isLast) return 'closed';
    if (isLast) return 'half';
    return 'open';
  }

  buildPulse(sectionType: SectionType, _phraseIdx: number, _totalPhrases: number): PulsePattern | null {
    if (sectionType === 'intro' || sectionType === 'breakdown') return null;
    return {
      baseline: {
        kick:  'bd ~ ~ ~ ~ ~ ~ bd ~ ~ bd ~ ~ ~ ~ ~',
        snare: '~ ~ ~ ~ sd ~ ~ ~ ~ sd ~ ~ sd ~ ~ ~',
        hat:   '~ ~ hh ~ hh ~ ~ hh ~ ~ hh ~ hh ~ hh ~',
      },
      // Gentle breakbeat fill — extra snare drag, no break in shimmer
      answer: this.pick([
        { kick: 'bd ~ ~ bd ~ bd ~ ~', hat: 'hh ~ hh hh hh hh ~ hh' },
        { kick: 'bd ~ ~ ~ bd bd ~ ~', snare: '~ ~ sd ~ ~ ~ sd sd' },
      ]),
      fill: {
        kick:  'bd ~ ~ bd ~ ~ ~ ~',
        snare: '~ ~ sd sd ~ ~ sd sd',
        hat:   'hh hh hh hh hh hh hh hh',
      },
    };
  }

  tonicQuality(): ChordQuality {
    return 'maj7';
  }
}
