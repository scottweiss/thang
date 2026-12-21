/**
 * TranceComposer — anthemic minor-key electronic dance.
 *
 * Conventions: i-V-VI-IV progressions in natural minor, four-on-the-floor
 * drums, synth bass on every eighth note, soaring sawtooth lead, pad
 * swells between beats. 128-138 BPM.
 */

import type { NoteName, ScaleType, ChordQuality } from '../types';
import type { Voicing, Motif, SectionShape, SectionType, CadenceType, PulsePattern, Instrument } from './types';
import type { MoodComposer, Progression } from './mood-composer';
import { PRESET } from './voices';
import { ComposerRandom } from './random';

const TRANCE_ROOTS: readonly NoteName[] = ['A', 'D', 'E', 'F', 'G', 'B', 'C'];

/** Anthemic minor progressions (degrees are in natural minor) */
const TRANCE_PROGRESSIONS: readonly Progression[] = [
  { degrees: [0, 5, 3, 4], qualities: ['min', 'maj', 'maj', 'maj'], barsPerChord: 1 },  // i-VI-IV-V  (e.g. Am-F-Dm-E)
  { degrees: [0, 4, 5, 3], qualities: ['min', 'maj', 'maj', 'maj'], barsPerChord: 1 },  // i-V-VI-IV
  { degrees: [5, 3, 0, 4], qualities: ['maj', 'maj', 'min', 'maj'], barsPerChord: 1 },  // VI-IV-i-V
  { degrees: [0, 3, 4, 0], qualities: ['min', 'maj', 'maj', 'min'], barsPerChord: 1 },  // i-IV-V-i
  { degrees: [0, 6, 5, 4], qualities: ['min', 'maj', 'maj', 'maj'], barsPerChord: 1 },  // i-VII-VI-V (Andalusian-flavoured)
  { degrees: [5, 0, 3, 4], qualities: ['maj', 'min', 'maj', 'maj'], barsPerChord: 1 },  // VI-i-IV-V
  { degrees: [0, 3],       qualities: ['min7', 'maj7'],             barsPerChord: 2 },  // i7-iv held — meditative trance breakdown vibe
  { degrees: [0, 5],       qualities: ['min', 'maj'],               barsPerChord: 2 },  // i-VI held — uplifting hover
  { degrees: [6, 2, 5, 3], qualities: ['maj', 'add9', 'maj', 'min'], barsPerChord: 1 },
  { degrees: [3, 5, 6, 4], qualities: ['min', 'maj', 'maj', 'sus4'], barsPerChord: 1 },
];

export class TranceComposer extends ComposerRandom implements MoodComposer {
  readonly name = 'trance';

  pickKey(): { root: NoteName; scaleType: ScaleType } {
    return { root: this.pick(TRANCE_ROOTS), scaleType: 'minor' };
  }

  pickTempo(): number {
    return 128 + this.random() * 10;  // 128-138 BPM
  }

  pickVoicing(): Voicing {
    return {
      bass: {
        groove: 'offbeat',
        ...PRESET.rollingBass,
        attack: 0.005,
        decay: 0.15,
        sustain: 0.1,
        release: 0.08,
        lpf: 1200,
        gain: 0.30,
        pan: 0.5,
        octaveOffset: -2,      // bass at octave 2
      },
      chord: {
        ...PRESET.superPad,
        attack: 0.15,
        release: 1.5,
        lpf: 3200,
        gain: 0.215,
        room: 0.35,
        pan: 0.5,
        octaveOffset: -1,      // strings at octave 3
        voiceLeading: 'rooted', // anthemic parallel motion — no thin inversions
      },
      lead: {
        ...PRESET.sawLead,
        attack: 0.01,
        decay: 0.15,
        sustain: 0.7,
        release: 0.25,
        lpf: 3500,
        gain: 0.20,
        room: 0.30,
        delay: 0.25,
        pan: 0.52,
        octaveOffset: 0,       // lead at octave 4
      },
      color: {
        responses: [
          [[16, 16, 2], [48, 16, 1]],
          [[4, 12, 1], [32, 16, 2], [48, 16, 0]],
          [[16, 16, 1], [36, 12, 2]],
        ],
        ...PRESET.superPad,
        attack: 1.2,
        release: 2.5,
        lpf: 2800,
        gain: 0.08,
        room: 0.55,
        pan: 0.5,
        octaveOffset: 0,
      },
      arp: {
        // The iconic trance arp — short plucky synth, fast 16ths, generous
        // delay for that cascading "rolling" character.
        ...PRESET.pluckArp,
        attack: 0.005,
        decay: 0.12,
        sustain: 0.15,
        release: 0.15,
        lpf: 4200,
        gain: 0.135,
        room: 0.20,
        delay: 0.30,
        pan: 0.34,
        octaveOffset: 1,         // arp shimmers an octave above the lead
      } satisfies Instrument,
      pulse: {
        kick: {
          sound: 'bd',
          bank: 'RolandTR909',
          duck: 0.55,
          attack: 0.001,
          release: 0.25,
          lpf: 3000,
          gain: 0.43,
          pan: 0.5,
        },
        snare: {
          sound: 'sd',
          layer: { sound: 'cp', gain: 0.11, nudge: 0.009 },
          bank: 'RolandTR909',
          attack: 0.002,
          release: 0.2,
          lpf: 4500,
          gain: 0.32,
          pan: 0.5,
          room: 0.2,
        },
        hat: {
          sound: 'hh',
          bank: 'RolandTR909',
          attack: 0.001,
          release: 0.06,
          gain: 0.19,
          pan: 0.61,
        },
        perc: {
          // Crash cymbal — peak-bar accent for anthemic lift
          sound: 'cr',
          bank: 'RolandTR909',
          attack: 0.001,
          release: 1.5,
          lpf: 6000,
          gain: 0.22,
          pan: 0.52,
        },
      },
    };
  }

  buildProgression(_scaleType: ScaleType): Progression {
    return this.pick(TRANCE_PROGRESSIONS);
  }

  buildMotif(_scaleType: ScaleType): Motif {
    // Trance hooks — repeating triadic phrases outlining the current chord.
    // Chord-tone indices: 0=root, 1=3rd, 2=5th, 3=root+oct, 4=3rd+oct.
    const hookPool = [
      [0, 1, 2, 1],   // 1-3-5-3 — classic triadic hook
      [0, 2, 1, 0],   // 1-5-3-1 — descending
      [0, 1, 0, 2],   // 1-3-1-5 — skipping
      [2, 1, 0, 1],   // 5-3-1-3 — from above
      [0, 1, 2, 3],   // 1-3-5-8 — ascending through octave
    ];
    const pitches = this.pick(hookPool);
    // Rhythm: eighth notes (0.5 beat each) — 4 eighths = 2 beats
    const rhythm = pitches.map(() => 0.5);
    const length = rhythm.reduce((a, b) => a + b, 0);
    return { pitches: [...pitches], rhythm, length };
  }

  buildArp(_scaleType: ScaleType): Motif {
    // The cascading trance arp — 16 sixteenths cycling through chord tones.
    // 0-1-2-3 (root-3rd-5th-7th) repeating gives the rolling staircase
    // sound that defines the genre.
    const cycle = this.pick([[0, 1, 2, 3], [0, 2, 3, 1], [0, 1, 3, 2]]);
    const pitches = Array(16).fill(0).map((_, i) => cycle[i % cycle.length]);
    return { pitches, rhythm: pitches.map(() => 0.25), length: 4 };
  }

  sectionShape(type: SectionType): SectionShape {
    switch (type) {
      case 'intro':
        return { bars: 8,  activeRoles: new Set(['bass', 'chord', 'color']),                              intensity: 0.30 };
      case 'build':
        // Arp enters in the build — that cascading "we're going somewhere" feel
        return { bars: 8,  activeRoles: new Set(['bass', 'chord', 'arp', 'color', 'pulse']),              intensity: 0.55 };
      case 'peak':
        return { bars: 16, activeRoles: new Set(['bass', 'chord', 'lead', 'arp', 'color', 'pulse']),      intensity: 0.95 };
      case 'breakdown':
        // Arp persists through the breakdown — the moment the lead and arp
        // lock together over filtered drums is the genre's signature.
        return { bars: 8,  activeRoles: new Set(['chord', 'lead', 'arp', 'color']),                       intensity: 0.40 };
      case 'groove':
        return { bars: 16, activeRoles: new Set(['bass', 'chord', 'lead', 'arp', 'color', 'pulse']),      intensity: 0.75 };
    }
  }

  motifSlots(bars: number): boolean[] {
    // Trance leads repeat relentlessly — motif on every bar (but gated by section)
    return Array.from({ length: bars }, () => true);
  }

  cadenceFor(sectionType: SectionType, phraseIdx: number, totalPhrases: number): CadenceType {
    const isLast = phraseIdx === totalPhrases - 1;
    if (sectionType === 'peak' && isLast) return 'closed';
    if (sectionType === 'build' && isLast) return 'half';
    return 'open';
  }

  buildPulse(sectionType: SectionType, phraseIdx: number, _totalPhrases: number): PulsePattern | null {
    if (sectionType === 'intro' || sectionType === 'breakdown') return null;
    // Four-on-the-floor; first phrase of peak gets a crash anthem-lift.
    const crashThisPhrase = sectionType === 'peak' && phraseIdx === 0;
    return {
      baseline: {
        kick:  'bd bd bd bd',
        snare: '~ sd ~ sd',
        hat:   '~ hh ~ hh ~ hh ~ hh',
        ...(crashThisPhrase ? { perc: 'cr ~ ~ ~ ~ ~ ~ ~' } : {}),
      },
      // Trance fill: keep four-on-floor kick driving, snare 16th roll on
      // beat 4, crash on bar 1 of the next section. No silenced hats —
      // dropping them mid-section made the fill feel like a stop button.
      answer: this.pick([
        { hat: '~ hh ~ hh ~ hh ~ hh hh hh ~ hh ~ hh ~ hh' },
        { hat: '~ hh ~ hh ~ hh hh hh' },
      ]),
      fill: {
        kick:  'bd bd bd bd',
        snare: '~ ~ ~ ~ sd ~ ~ ~ ~ ~ ~ ~ sd sd sd sd',
        hat:   '~ hh ~ hh ~ hh ~ hh',
        perc:  'cr ~ ~ ~ ~ ~ ~ ~',
      },
    };
  }

  tonicQuality(): ChordQuality {
    return 'min';
  }
}
