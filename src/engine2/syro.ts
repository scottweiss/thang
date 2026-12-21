/**
 * SyroComposer — Aphex Twin *SYRO* — IDM chaos rendered through engine2's
 * phrase-first constraint. Engine2 can't do tick-level variation cheaply,
 * so we lean on:
 *   - jagged motif intervals (wide chord-tone leaps, asymmetric rhythms)
 *   - fast harmonic rhythm (1 bar per chord; unpredictable progressions)
 *   - polyrhythmic / non-4-on-the-floor drum patterns
 *   - four drum voices including perc (clap/rim)
 *
 * Expect syro to sound a bit more constrained than v1's tick-chaos version;
 * that's the architectural trade-off.
 *
 * 118-140 BPM. Phrygian / dorian / minor modes.
 */

import type { NoteName, ScaleType, ChordQuality } from '../types';
import type { Voicing, Motif, SectionShape, SectionType, CadenceType, PulsePattern } from './types';
import type { MoodComposer, Progression } from './mood-composer';
import { PRESET } from './voices';
import { ComposerRandom } from './random';

const SYRO_ROOTS: readonly NoteName[] = ['C', 'D', 'E', 'F', 'G', 'A', 'Bb'];

const SYRO_PROGRESSIONS: readonly Progression[] = [
  // Unpredictable hops — no tonal rest points
  { degrees: [0, 3, 5, 1], qualities: ['min7', 'dim',  'min7', 'sus4'], barsPerChord: 1 },
  { degrees: [0, 6, 2, 4], qualities: ['min9', 'dom7', 'min',  'maj7'], barsPerChord: 1 },
  { degrees: [0, 1, 5, 4], qualities: ['min',  'min7', 'dim',  'dom7'], barsPerChord: 1 },
  { degrees: [0, 4, 1, 5], qualities: ['sus2', 'min7', 'maj7', 'dim'],  barsPerChord: 1 },
  { degrees: [0, 2, 3, 6], qualities: ['min9', 'sus4', 'min7', 'dom7'], barsPerChord: 1 },
  // Fast oscillation — chord change every 2 beats simulated via 2x the chords in 4 bars
  // (barsPerChord: 1 with 4 entries = 1 chord/bar; engine2 doesn't support sub-bar changes)
  { degrees: [1, 4, 6, 0], qualities: ['sus2', 'dim', 'dom7', 'min9'], barsPerChord: 1 },
  { degrees: [6, 3, 1, 5], qualities: ['maj7', 'min7', 'dom7', 'dim'], barsPerChord: 1 },
];

export class SyroComposer extends ComposerRandom implements MoodComposer {
  readonly name = 'syro';

  pickKey(): { root: NoteName; scaleType: ScaleType } {
    const root = this.pick(SYRO_ROOTS);
    const r = this.random();
    const scaleType: ScaleType = r < 0.40 ? 'phrygian' : r < 0.75 ? 'dorian' : 'minor';
    return { root, scaleType };
  }

  pickTempo(): number {
    return 118 + this.random() * 22;  // 118-140 BPM
  }

  pickVoicing(): Voicing {
    return {
      bass: {
        groove: 'broken',
        ...PRESET.fmBass,
        attack: 0.005,
        decay: 0.15,
        sustain: 0.2,
        release: 0.12,
        lpf: 1400,
        gain: 0.30,
        pan: 0.5,
        octaveOffset: -2,
      },
      chord: {
        groove: 'chop',
        sound: 'sine', fmIndex: 1.8, fmH: 1.5, fmDecay: 0.35, fmEnv: 'exp',
        attack: 0.018,
        release: 1.2,
        lpf: 2400,
        gain: 0.19,
        room: 0.35,
        pan: 0.5,
        octaveOffset: -1,
      },
      lead: {
        sound: 'square', lpenv: 1.8, lpattack: 0.003, lpdecay: 0.15, lpsustain: 0.1,
        attack: 0.01,
        decay: 0.18,
        sustain: 0.4,
        release: 0.2,
        lpf: 3200,
        gain: 0.135,
        room: 0.25,
        delay: 0.22,
        pan: 0.63,
        octaveOffset: 0,
      },
      color: {
        responses: [
          [[3, 1, 0], [11, 2, 1], [23, 1, 2], [38, 2, 0], [51, 1, 2], [55, 2, 1]],
          [[7, 1, 1], [10, 2, 2], [29, 1, 0], [34, 2, 1], [43, 1, 0], [61, 2, 2]],
          [[2, 2, 0], [9, 1, 2], [14, 2, 1], [35, 1, 2], [42, 2, 1], [47, 1, 0]],
        ],
        ...PRESET.fmBell,
        attack: 0.005,
        release: 0.8,
        lpf: 4000,
        gain: 0.08,
        room: 0.45,
        pan: 0.47,
        octaveOffset: 1,
      },
      pulse: {
        kick: {
          sound: 'bd',
          bank: 'RolandTR808',
          attack: 0.001,
          release: 0.18,
          lpf: 2800,
          gain: 0.70,
          pan: 0.5,
        },
        snare: {
          sound: 'sd',
          bank: 'RolandTR808',
          attack: 0.002,
          release: 0.15,
          lpf: 4200,
          gain: 0.38,
          pan: 0.5,
          room: 0.2,
        },
        hat: {
          sound: 'hh',
          bank: 'RolandTR808',
          attack: 0.001,
          release: 0.04,
          gain: 0.26,
          pan: 0.55,
        },
        perc: {
          sound: 'cp',                    // clap — syro's defining skitter
          bank: 'RolandTR808',
          attack: 0.001,
          release: 0.12,
          lpf: 5000,
          gain: 0.24,
          pan: 0.48,
        },
      },
    };
  }

  buildProgression(_scaleType: ScaleType): Progression {
    return this.pick(SYRO_PROGRESSIONS);
  }

  buildMotif(_scaleType: ScaleType): Motif {
    // Jagged chord-tone leaps + asymmetric rhythms. 5-note cells mixing
    // durations to prevent any groove lock. Chord-tone indices: 0=root,
    // 1=3rd, 2=5th, 3=7th, 4=root+oct, 5=3rd+oct.
    const cellPool = [
      { pitches: [0, 3, 1, 5, 2],    rhythm: [0.25, 0.5, 0.75, 0.5, 1.0] },    // zigzag asymmetric
      { pitches: [4, 0, 3, 1, 2],    rhythm: [0.5, 0.25, 0.75, 0.5, 0.5] },    // fragmented
      { pitches: [0, 5, 2, 4],       rhythm: [0.25, 0.75, 0.5, 0.5] },         // leap-down-leap
      { pitches: [2, 0, 4, 1, 3],    rhythm: [0.5, 0.25, 0.5, 0.25, 1.0] },    // IDM skitter
      { pitches: [0, 4, 3, 5, 1],    rhythm: [0.33, 0.67, 0.5, 0.5, 1.0] },    // polymetric feel
      { pitches: [3, 0, 2],          rhythm: [0.75, 0.25, 1.0] },              // fragmented short
      { pitches: [0, 3, 5, 1, 4, 2], rhythm: [0.25, 0.25, 0.5, 0.5, 0.5, 0.5] }, // dense scramble
    ];
    const cell = this.pick(cellPool);
    return { pitches: [...cell.pitches], rhythm: [...cell.rhythm], length: cell.rhythm.reduce((a, b) => a + b, 0) };
  }

  sectionShape(type: SectionType): SectionShape {
    switch (type) {
      case 'intro':
        // Short intro — chaos enters sooner
        return { bars: 4,  activeRoles: new Set(['bass', 'chord', 'color']),                     intensity: 0.45 };
      case 'build':
        return { bars: 8,  activeRoles: new Set(['bass', 'chord', 'color', 'pulse']),            intensity: 0.65 };
      case 'peak':
        return { bars: 16, activeRoles: new Set(['bass', 'chord', 'lead', 'color', 'pulse']),    intensity: 0.90 };
      case 'breakdown':
        return { bars: 8,  activeRoles: new Set(['chord', 'lead', 'color']),                     intensity: 0.50 };
      case 'groove':
        return { bars: 16, activeRoles: new Set(['bass', 'chord', 'lead', 'color', 'pulse']),    intensity: 0.80 };
    }
  }

  motifSlots(bars: number): boolean[] {
    // Irregular — on every bar when lead is active; density gives syro character
    return Array.from({ length: bars }, () => true);
  }

  cadenceFor(sectionType: SectionType, phraseIdx: number, totalPhrases: number): CadenceType {
    const isLast = phraseIdx === totalPhrases - 1;
    // syro mostly refuses resolution — "open" everywhere except final peak phrase
    if (sectionType === 'peak' && isLast) return 'half';
    return 'open';
  }

  buildPulse(sectionType: SectionType, phraseIdx: number, _totalPhrases: number): PulsePattern | null {
    if (sectionType === 'intro') return null;
    if (sectionType === 'breakdown') {
      return {
        baseline: {
          hat:   'hh ~ hh hh ~ hh ~ hh',
          perc:  '~ ~ cp ~ ~ cp ~ ~',
        },
      };
    }
    // Rotate between two polyrhythmic baselines across phrases for variety;
    // both share the same fill so section endings are consistent.
    const baselines = [
      {
        kick:  'bd ~ bd ~ ~ bd ~ ~',          // unusual kick placement
        snare: '~ ~ sd ~ ~ ~ sd ~',
        hat:   'hh hh hh ~ hh ~ hh hh',
        perc:  '~ cp ~ ~ cp ~ ~ cp',
      },
      {
        kick:  'bd ~ ~ bd ~ ~ bd ~',          // 3-against-8 kick
        snare: '~ ~ sd ~ sd ~ ~ sd',
        hat:   'hh ~ hh hh ~ hh hh ~',
        perc:  'cp ~ ~ cp ~ ~ cp ~',
      },
    ];
    return {
      baseline: baselines[phraseIdx % baselines.length],
      answer: this.pick(baselines),
      // IDM stutter — rapid snare/clap dump
      fill: {
        kick:  '~ ~ bd ~ ~ bd ~ ~',
        snare: 'sd ~ sd sd ~ sd sd sd',
        hat:   'hh ~ hh hh ~ hh hh ~',
        perc:  'cp ~ ~ cp ~ ~ cp ~',
      },
    };
  }

  tonicQuality(): ChordQuality {
    return 'min7';
  }
}
