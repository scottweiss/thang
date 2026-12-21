/**
 * DiscoComposer — four-on-the-floor funk with slap bass, brass stabs,
 * clavinet chicken-scratch, and iconic disco hi-hats (closed on beats,
 * open on offbeats).
 *
 * Character: bright major keys, 112-125 BPM, dom7-heavy vamps, rhythmic
 * density on the off-beats. Strings swell at peaks.
 */

import type { NoteName, ScaleType, ChordQuality } from '../types';
import type { Voicing, Motif, SectionShape, SectionType, CadenceType, PulsePattern, Instrument, Swing } from './types';
import type { MoodComposer, Progression } from './mood-composer';
import { PRESET } from './voices';
import { ComposerRandom } from './random';

const DISCO_ROOTS: readonly NoteName[] = ['C', 'D', 'E', 'F', 'G', 'A', 'Bb'];

const DISCO_PROGRESSIONS: readonly Progression[] = [
  // I7-IV7-V7-IV7 funk vamp
  { degrees: [0, 3, 4, 3], qualities: ['dom7', 'dom7', 'dom7', 'dom7'], barsPerChord: 1 },
  // Im7-IV7 half-bar oscillation — 2 bars per chord for a slower feel
  { degrees: [0, 3],       qualities: ['min7', 'dom7'],                 barsPerChord: 2 },
  // I-vi-IV-V (classic pop with dom7 on V)
  { degrees: [0, 5, 3, 4], qualities: ['maj',  'min7', 'maj',  'dom7'], barsPerChord: 1 },
  // ii-V-I-IV jazz insert (funk + jazz crossover)
  { degrees: [1, 4, 0, 3], qualities: ['min7', 'dom7', 'maj7', 'dom7'], barsPerChord: 1 },
  // I-V-vi-IV anthem — the "Don't Stop 'Til You Get Enough" feel
  { degrees: [0, 4, 5, 3], qualities: ['maj7', 'dom7', 'min7', 'maj7'], barsPerChord: 1 },
  // I-iii-vi-V — slick changes, very Earth Wind & Fire
  { degrees: [0, 2, 5, 4], qualities: ['maj7', 'min7', 'min7', 'dom7'], barsPerChord: 1 },
  // Im9-bIII7 vamp — Bee Gees / Gibb-brothers minor disco
  { degrees: [0, 2],       qualities: ['min9', 'maj7'],                 barsPerChord: 2 },
  { degrees: [3, 2, 5, 1], qualities: ['maj7', 'min7', 'dom7', 'min9'], barsPerChord: 1 },
  { degrees: [5, 1, 4, 0], qualities: ['min7', 'dom7', 'dom7', 'maj7'], barsPerChord: 1 },
];

export class DiscoComposer extends ComposerRandom implements MoodComposer {
  readonly name = 'disco';

  pickKey(): { root: NoteName; scaleType: ScaleType } {
    return { root: this.pick(DISCO_ROOTS), scaleType: 'major' };
  }

  swing(): Swing | null {
    return { amount: 0.06, slicesPerBar: 8 };
  }

  pickTempo(): number {
    return 112 + this.random() * 13;  // 112-125 BPM
  }

  pickVoicing(): Voicing {
    return {
      bass: {
        groove: 'octaves',
        sound: 'gm_slap_bass_1',
        attack: 0.003,
        decay: 0.18,
        sustain: 0.15,
        release: 0.08,
        lpf: 1800,
        gain: 0.32,
        pan: 0.5,
        octaveOffset: -2,
      },
      chord: {
        groove: 'stabs',
        sound: 'gm_brass_section',
        attack: 0.02,
        decay: 0.4,
        sustain: 0.3,
        release: 0.35,
        lpf: 3000,
        gain: 0.19,
        room: 0.2,
        pan: 0.5,
        octaveOffset: -1,
        voiceLeading: 'rooted', // brass stabs need root-position punch, no inversions
      },
      lead: {
        sound: 'gm_clavinet',
        attack: 0.003,
        decay: 0.12,
        sustain: 0.2,
        release: 0.08,
        lpf: 3200,
        gain: 0.18,
        room: 0.15,
        pan: 0.67,
        octaveOffset: 0,
      },
      color: {
        responses: [
          [[8, 8, 2], [24, 8, 1], [48, 16, 2]],
          [[16, 16, 1], [40, 8, 0], [56, 8, 2]],
          [[4, 12, 1], [32, 16, 2], [52, 12, 1]],
        ],
        // String pad swells between the brass stabs
        sound: 'gm_string_ensemble_1',
        attack: 0.8,
        release: 1.5,
        lpf: 2800,
        gain: 0.08,
        room: 0.4,
        pan: 0.5,
        octaveOffset: 0,
      },
      pad: {
        // Sustained string section UNDER the brass stabs — period-correct
        // 70s disco arrangement (think Donna Summer, Chic). Voicing rooted
        // so the pad doesn't fight the brass for inversion territory.
        sound: 'gm_string_ensemble_2',
        attack: 0.6,
        release: 2.0,
        lpf: 2400,
        gain: 0.10,
        room: 0.45,
        pan: 0.41,
        octaveOffset: -1,
        voiceLeading: 'rooted',
      } satisfies Instrument,
      arp: {
        // Synth-disco era arpeggiator (Donna Summer "I Feel Love" lineage):
        // bright plucky synth running 16ths, heavy delay for cascade.
        ...PRESET.pluckArp,
        attack: 0.005,
        decay: 0.1,
        sustain: 0.2,
        release: 0.12,
        lpf: 4000,
        gain: 0.13,
        room: 0.20,
        delay: 0.25,
        pan: 0.55,
        octaveOffset: 1,
      } satisfies Instrument,
      pulse: {
        kick: {
          sound: 'bd',
          bank: 'LinnDrum',
          duck: 0.4,
          attack: 0.001,
          release: 0.2,
          lpf: 3000,
          gain: 0.58,
          pan: 0.5,
        },
        snare: {
          sound: 'sd',
          bank: 'LinnDrum',
          attack: 0.002,
          release: 0.18,
          lpf: 4800,
          gain: 0.34,
          pan: 0.5,
          room: 0.18,
        },
        hat: {
          // Closed hat on quarters — the "chick" half of chick-cha
          sound: 'hh',
          bank: 'LinnDrum',
          attack: 0.001,
          release: 0.04,
          gain: 0.2,
          pan: 0.6,
        },
        perc: {
          // Open hat on offbeats — the "cha" half; disco's defining sound
          sound: 'oh',
          bank: 'LinnDrum',
          attack: 0.001,
          release: 0.22,
          gain: 0.21,
          pan: 0.38,
        },
      },
    };
  }

  buildProgression(_scaleType: ScaleType): Progression {
    return this.pick(DISCO_PROGRESSIONS);
  }

  buildMotif(_scaleType: ScaleType): Motif {
    // Disco lead: rhythmic chord-tone stabs, syncopated.
    // Chord-tone indices: 0=root, 1=3rd, 2=5th, 3=7th (if present), 4=root+oct.
    const hooks = [
      [0, 2, 1, 0],        // 1-5-3-1 classic
      [1, 2, 3, 2],        // 3-5-7-5 funky upper structure (7th chords)
      [0, 1, 2, 1],        // 1-3-5-3
      [2, 1, 0, 1],        // 5-3-1-3
      [0, 3, 2, 1],        // 1-7-5-3 descending 7th arp (jazz-funk)
      [0, 4, 2, 1],        // 1-root+oct-5-3 with octave leap
    ];
    const pitches = this.pick(hooks);
    // Eighth notes — snappy and on-time
    const rhythm = pitches.map(() => 0.5);
    return { pitches: [...pitches], rhythm, length: pitches.length * 0.5 };
  }

  buildArp(_scaleType: ScaleType): Motif {
    // 16-step Alberti-flavoured pattern — 0-2-1-2 (root-fifth-third-fifth)
    // gives the bouncy "I Feel Love" feel without locking into a single
    // arpeggio shape. Auto-conforms to whichever 7th-chord is sounding.
    const cycle = this.pick([[0, 2, 1, 2], [0, 2, 3, 2], [0, 3, 1, 2]]);
    const pitches = Array(16).fill(0).map((_, i) => cycle[i % cycle.length]);
    return { pitches, rhythm: pitches.map(() => 0.25), length: 4 };
  }

  sectionShape(type: SectionType): SectionShape {
    switch (type) {
      case 'intro':
        return { bars: 4,  activeRoles: new Set(['bass', 'pad', 'pulse']),                                  intensity: 0.45 };
      case 'build':
        return { bars: 8,  activeRoles: new Set(['bass', 'chord', 'pad', 'arp', 'pulse', 'color']),         intensity: 0.65 };
      case 'peak':
        return { bars: 16, activeRoles: new Set(['bass', 'chord', 'pad', 'lead', 'arp', 'pulse', 'color']), intensity: 0.95 };
      case 'breakdown':
        return { bars: 4,  activeRoles: new Set(['bass', 'pad', 'chord', 'pulse']),                         intensity: 0.55 };
      case 'groove':
        return { bars: 16, activeRoles: new Set(['bass', 'chord', 'pad', 'lead', 'arp', 'pulse', 'color']), intensity: 0.85 };
    }
  }

  motifSlots(bars: number): boolean[] {
    // Disco clav/guitar chops every bar — the rhythm IS the lead
    return Array.from({ length: bars }, () => true);
  }

  cadenceFor(sectionType: SectionType, phraseIdx: number, totalPhrases: number): CadenceType {
    const isLast = phraseIdx === totalPhrases - 1;
    if (isLast && sectionType === 'peak') return 'closed';
    if (isLast) return 'half';
    return 'open';
  }

  buildPulse(sectionType: SectionType, _phraseIdx: number, _totalPhrases: number): PulsePattern | null {
    if (sectionType === 'breakdown') {
      // Breakdown drops the kick — snare + hats hold tension
      return {
        baseline: {
          snare: '~ sd ~ sd',
          hat:   'hh hh hh hh hh hh hh hh',
        },
      };
    }
    return {
      baseline: {
        kick:  'bd bd bd bd',
        snare: '~ sd ~ sd',
        hat:   'hh ~ hh ~ hh ~ hh ~',
        perc:  '~ oh ~ oh ~ oh ~ oh',     // open hat on offbeats — THE disco sound
      },
      // Disco fill: keep the four-on-floor + open hat going (those ARE
      // disco), only intensify the snare on beat 4.
      answer: this.pick([
        { hat: 'hh ~ hh hh hh ~ hh ~' },
        { hat: 'hh hh ~ hh hh ~ hh hh' },
      ]),
      fill: {
        kick:  'bd bd bd bd',
        snare: '~ ~ ~ ~ sd ~ ~ ~ ~ ~ ~ ~ sd sd sd sd',
        hat:   'hh ~ hh ~ hh ~ hh ~',
        perc:  '~ oh ~ oh ~ oh ~ oh',
      },
    };
  }

  tonicQuality(): ChordQuality {
    // Disco's home chord is a dom7 vamp; matches the I7-IV7-V7 funk identity.
    return 'dom7';
  }
}
