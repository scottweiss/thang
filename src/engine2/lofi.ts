/**
 * LofiComposer — warm jazz-pop with extended chord voicings and lazy drums.
 *
 * Conventions: Rhodes electric piano chords (maj7/min7/add9/dom7),
 * walking or stepwise acoustic bass, sparse jazz-guitar comping, hip-hop
 * pocket drums (sd on 2 & 4, relaxed hat), occasional vibraphone sparkle.
 * 75-92 BPM. Major keys predominate; relative minor for wistful pieces.
 */

import type { NoteName, ScaleType, ChordQuality } from '../types';
import type { Voicing, Motif, SectionShape, SectionType, CadenceType, PulsePattern, Instrument, Swing } from './types';
import type { MoodComposer, Progression } from './mood-composer';
import { ComposerRandom } from './random';

/** Warm keys — lofi lives in C/F/Bb/Eb major territory, plus A minor for color */
const LOFI_ROOTS: readonly NoteName[] = ['C', 'F', 'Bb', 'Eb', 'D', 'G', 'A'];

/**
 * Jazz-flavored progressions. Extended qualities land consonantly because
 * Performer resolves motif pitches against the current chord root. Over
 * min9/maj7, the motif's 0/1/2/3 pitches are root/3rd/5th/7th of that
 * chord — all chord tones.
 */
const LOFI_PROGRESSIONS: readonly Progression[] = [
  // ii-V-I-vi turnaround, one chord per bar
  { degrees: [1, 4, 0, 5], qualities: ['min7',  'dom7', 'maj7', 'min7'], barsPerChord: 1 },
  // I-vi-ii-V classic jazz loop
  { degrees: [0, 5, 1, 4], qualities: ['maj7',  'min7', 'min7', 'dom7'], barsPerChord: 1 },
  // Imaj7 - IVmaj7 oscillation, each chord holds 2 bars (slower lofi groove)
  { degrees: [0, 3],       qualities: ['maj7',  'maj7'],                 barsPerChord: 2 },
  // I-iii-IV-V with warmer add9
  { degrees: [0, 2, 3, 4], qualities: ['add9',  'min7', 'maj7', 'dom7'], barsPerChord: 1 },
  // ii-V-I (half-time feel): each 2 bars
  { degrees: [1, 4],       qualities: ['min9',  'dom7'],                 barsPerChord: 2 },
  { degrees: [2, 5, 1, 4], qualities: ['min7', 'min7', 'min9', 'dom7'], barsPerChord: 1 },
  { degrees: [3, 2, 5, 0], qualities: ['maj7', 'min7', 'min7', 'maj7'], barsPerChord: 1 },
];

export class LofiComposer extends ComposerRandom implements MoodComposer {
  readonly name = 'lofi';
  readonly roomSize = 1.5;

  pickKey(): { root: NoteName; scaleType: ScaleType } {
    return { root: this.pick(LOFI_ROOTS), scaleType: this.random() < 0.75 ? 'major' : 'minor' };
  }

  swing(): Swing | null {
    return { amount: 0.12, slicesPerBar: 4 };
  }

  pickTempo(): number {
    return 75 + this.random() * 17;  // 75-92 BPM
  }

  pickVoicing(): Voicing {
    return {
      bass: {
        groove: 'walk',
        sound: 'gm_acoustic_bass',
        attack: 0.01,
        decay: 0.5,
        sustain: 0.25,
        release: 0.35,
        lpf: 800,
        gain: 0.648,
        pan: 0.5,
        octaveOffset: -2,
      },
      chord: {
        groove: 'lazy',
        sound: 'gm_epiano1',
        attack: 0.01,
        decay: 1.2,
        sustain: 0.35,
        release: 0.8,
        lpf: 2400,
        gain: 0.2,
        room: 0.40,
        pan: 0.5,
        octaveOffset: -1,
      },
      lead: {
        sound: 'gm_electric_guitar_jazz',
        attack: 0.01,
        decay: 0.3,
        sustain: 0.5,
        release: 0.5,
        lpf: 2600,
        gain: 0.506,
        room: 0.3,
        pan: 0.68,
        octaveOffset: 0,
      },
      color: {
        responses: [
          [[14, 2, 2], [26, 6, 1], [54, 6, 2]],
          [[8, 4, 1], [42, 4, 2], [46, 2, 1]],
          [[18, 6, 2], [28, 4, 0], [58, 4, 1]],
        ],
        sound: 'gm_vibraphone',
        attack: 0.01,
        release: 1.8,
        lpf: 3400,
        gain: 0.172,
        room: 0.6,
        pan: 0.45,
        octaveOffset: 1,
      },
      arp: {
        // A second Rhodes voice running gentle 8ths — fills space between the
        // sparse jazz-guitar lead statements without crowding the pocket.
        // Slightly wetter and quieter so it sits BEHIND the lead, not in front.
        sound: 'gm_epiano1',
        attack: 0.01,
        decay: 0.4,
        sustain: 0.2,
        release: 0.5,
        lpf: 2200,
        gain: 0.343,
        room: 0.45,
        delay: 0.18,
        pan: 0.33,
        octaveOffset: 0,
      } satisfies Instrument,
      pulse: {
        kick: {
          sound: 'bd',
          bank: 'AkaiMPC60',
          attack: 0.001,
          release: 0.25,
          lpf: 1100,
          gain: 0.35,
          pan: 0.5,
        },
        snare: {
          sound: 'sd',
          bank: 'AkaiMPC60',
          nudge: 0.014,
          attack: 0.002,
          release: 0.18,
          lpf: 1900,
          gain: 0.215,
          pan: 0.5,
          room: 0.3,
        },
        hat: {
          sound: 'hh',
          bank: 'AkaiMPC60',
          lpf: 5200,
          nudge: -0.004,
          attack: 0.001,
          release: 0.05,
          gain: 0.0966,
          pan: 0.55,
        },
      },
    };
  }

  buildProgression(_scaleType: ScaleType): Progression {
    return this.pick(LOFI_PROGRESSIONS);
  }

  buildMotif(_scaleType: ScaleType): Motif {
    // Lofi lead noodles — chord-tone arpeggios (1-3-5-7 style).
    // Chord-tone indices: 0=root, 1=3rd, 2=5th, 3=7th, 4=root+oct, 5=3rd+oct.
    const cellPool = [
      [2, 1, 0, 1],       // 5-3-1-3 descending
      [0, 1, 2, 3],       // 1-3-5-7 ascending (sublime on maj7)
      [1, 2, 1, 0],       // 3-5-3-1 gentle
      [3, 2, 1, 0],       // 7-5-3-1 falling (classic jazz motion)
      [0, 2, 1, 2],       // 1-5-3-5 bouncing
    ];
    const pitches = this.pick(cellPool);
    const rhythm = this.pick([[0.75, 0.25, 1, 0.5], [1, 0.5, 0.5, 1.5], [0.5, 1, 0.5, 0.75]]);
    return { pitches: [...pitches], rhythm, length: rhythm.reduce((a, b) => a + b, 0) };
  }

  buildArp(_scaleType: ScaleType): Motif {
    // 8 eighth-note Rhodes noodle — 1-3-5-3 cycling. Soft-spoken motion
    // underneath the sparse jazz-guitar lead.
    const cycle = this.pick([[0, 1, 2, 1], [1, 2, 3, 2], [0, 2, 1, 3]]);
    const pitches = Array(8).fill(0).map((_, i) => cycle[i % cycle.length]);
    return { pitches: pitches.slice(0, 6), rhythm: [0.75, 0.25, 0.5, 1, 0.5, 1], length: 4 };
  }

  sectionShape(type: SectionType): SectionShape {
    // A beat tape: four bars of keys, then the loop. The guitar gets a short solo.
    switch (type) {
      case 'intro':
        return { bars: 4, activeRoles: new Set(['chord', 'color']), intensity: 0.40 };
      case 'build':
        return { bars: 8, activeRoles: new Set(['bass', 'chord', 'color', 'pulse']), intensity: 0.55 };
      case 'peak':
        return { bars: 16, activeRoles: new Set(['bass', 'chord', 'lead', 'arp', 'color', 'pulse']), intensity: 0.70 };
      case 'breakdown':
        return { bars: 4, activeRoles: new Set(['bass', 'lead']), intensity: 0.45 };
      case 'groove':
        return { bars: 16, activeRoles: new Set(['bass', 'chord', 'lead', 'color', 'pulse']), intensity: 0.60 };
    }
  }

  motifSlots(bars: number): boolean[] {
    // Lead plays on bars 1, 3, 5, 7 — sparse, conversational (call-response feel)
    if (bars === 4) return [true, false, true, false];
    if (bars === 8) return [true, false, true, false, true, false, true, true];
    return Array.from({ length: bars }, (_, i) => i % 2 === 0);
  }

  cadenceFor(sectionType: SectionType, phraseIdx: number, totalPhrases: number): CadenceType {
    const isLast = phraseIdx === totalPhrases - 1;
    if (isLast && sectionType === 'peak') return 'closed';
    if (isLast) return 'half';
    return 'open';
  }

  buildPulse(sectionType: SectionType, _phraseIdx: number, _totalPhrases: number): PulsePattern | null {
    if (sectionType === 'intro' || sectionType === 'breakdown') return null;
    // Hip-hop pocket: kick on 1 and 3, snare on 2 and 4, sparse quarter hats.
    return {
      baseline: {
        kick:  'bd ~ ~ ~ bd ~ ~ ~',
        snare: '~ ~ sd ~ ~ ~ sd ~',
        hat:   'hh ~ hh ~ hh ~ hh ~',
      },
      // Fill: keep kick on 1 & 3 (preserve the pocket), add snare drag at
      // the end of the bar — feels like a hand-played fill, not a stop.
      answer: this.pick([
        { kick: 'bd ~ ~ bd ~ bd ~ ~', hat: 'hh hh ~ hh hh ~ hh ~' },
        { kick: 'bd ~ ~ ~ bd ~ ~ bd', hat: 'hh ~ hh ~ hh hh ~ hh' },
      ]),
      fill: {
        kick:  'bd ~ ~ ~ bd ~ ~ ~',
        snare: '~ ~ sd ~ ~ sd sd sd',
        hat:   'hh hh hh hh hh hh hh hh',
      },
    };
  }

  tonicQuality(): ChordQuality {
    return 'maj7';
  }
}
