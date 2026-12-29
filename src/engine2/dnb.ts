/**
 * DnbComposer — liquid drum & bass. A fast break under slow jazz harmony.
 *
 * Electric piano and long strings float in alone, then the break, and the Reese
 * bass drops only at Peak. Alto sax and nylon guitar take turns on top.
 * 168-178 BPM, dorian and minor.
 */

import type { NoteName, ScaleType, ChordQuality } from '../types';
import type { Voicing, Motif, SectionShape, SectionType, CadenceType, PulsePattern } from './types';
import type { MoodComposer, Progression } from './mood-composer';
import { PRESET } from './voices';
import { ComposerRandom } from './random';

const DNB_ROOTS: readonly NoteName[] = ['A', 'C', 'D', 'E', 'F', 'G', 'Bb'];

/**
 * Liquid-DnB progressions: jazzy minor with extended harmony. Two-bar holds
 * give the listener room to breathe between drum onslaughts.
 */
const DNB_PROGRESSIONS: readonly Progression[] = [
  // i-iv-VII-III  dorian turnaround held 2 bars each
  { degrees: [0, 3, 6, 2], qualities: ['min7', 'min7', 'maj7', 'maj7'], barsPerChord: 1 },
  // i9-iv9 jazz hover
  { degrees: [0, 3],       qualities: ['min9', 'min9'],                 barsPerChord: 2 },
  // i-vi-ii-V (modal minor jazz)
  { degrees: [0, 5, 1, 4], qualities: ['min7', 'maj7', 'min7', 'dom7'], barsPerChord: 1 },
  // i-VII descend, 2 bars each
  { degrees: [0, 6],       qualities: ['min7', 'maj7'],                 barsPerChord: 2 },
  // Goldie-esque i-VII-VI-iv
  { degrees: [0, 6, 5, 3], qualities: ['min7', 'maj7', 'maj7', 'min7'], barsPerChord: 1 },
  { degrees: [3, 6, 2, 5], qualities: ['min7', 'dom7', 'maj7', 'maj7'], barsPerChord: 1 },
  { degrees: [2, 1], qualities: ['maj7', 'min9'], barsPerChord: 2 },
];

export class DnbComposer extends ComposerRandom implements MoodComposer {
  readonly name = 'dnb';
  readonly roomSize = 4;

  pickKey(): { root: NoteName; scaleType: ScaleType } {
    const root = this.pick(DNB_ROOTS);
    // Dorian dominant for the modal jazz feel; minor as fallback
    const scaleType: ScaleType = this.random() < 0.65 ? 'dorian' : 'minor';
    return { root, scaleType };
  }

  pickTempo(): number {
    return 168 + this.random() * 10;  // 168-178 BPM (liquid range)
  }

  pickVoicing(): Voicing {
    return {
      bass: {
        groove: 'broken',
        // Reese-ish: synth bass with longer release for that growling sustain.
        ...PRESET.reeseBass,
        attack: 0.005,
        decay: 0.4,
        sustain: 0.5,
        release: 0.4,
        lpf: 1100,
        gain: 0.405,
        pan: 0.5,
        octaveOffset: -2,         // bass at octave 2 (sub-rumble)
      },
      chord: {
        // Long strings, against the fastest drums of any mood
        groove: 'hold',
        sound: 'gm_synth_strings_1',
        attack: 0.35,
        release: 1.4,
        lpf: 2600,
        gain: 0.123,
        room: 0.5,
        pan: 0.5,
        octaveOffset: -1,
        voiceLeading: 'rooted',
      },
      lead: {
        // Jazzy sax — sparse motivic gestures over fast drums
        sound: 'gm_alto_sax',
        attack: 0.04,
        decay: 0.2,
        sustain: 0.6,
        release: 0.5,
        lpf: 2800,
        gain: 0.334,
        room: 0.4,
        delay: 0.18,
        pan: 0.55,
        octaveOffset: 0,
      },
      color: {
        responses: [
          [[10, 4, 1], [14, 2, 2], [44, 4, 1]],
          [[6, 4, 2], [28, 4, 0], [38, 4, 1], [46, 2, 2]],
          [[12, 4, 2], [34, 6, 0], [44, 4, 1], [58, 6, 2]],
        ],
        sound: 'gm_acoustic_guitar_nylon',
        attack: 0.005,
        release: 0.6,
        lpf: 3600,
        gain: 0.421,
        room: 0.4,
        pan: 0.62,
        octaveOffset: 0,
      },
      arp: {
        // Liquid DnB occasionally rides a sparse Rhodes-y arp underneath
        // the sax — adds motion without crowding the break.
        sound: 'gm_epiano1',
        attack: 0.01,
        decay: 0.25,
        sustain: 0.25,
        release: 0.35,
        lpf: 2800,
        gain: 0.212,
        room: 0.4,
        delay: 0.20,
        pan: 0.32,
        octaveOffset: 0,
      },
      pulse: {
        kick: {
          sound: 'bd',
          bank: 'RolandTR909',
          duck: 0.3,
          attack: 0.001,
          release: 0.30,
          lpf: 2200,
          gain: 0.244,
          pan: 0.5,
        },
        snare: {
          sound: 'sd',
          bank: 'RolandTR909',
          attack: 0.002,
          release: 0.18,
          lpf: 3800,
          gain: 0.192,
          pan: 0.5,
          room: 0.30,
        },
        hat: {
          sound: 'hh',
          bank: 'RolandTR909',
          attack: 0.001,
          release: 0.04,
          gain: 0.0804,
          pan: 0.6,
        },
        perc: {
          sound: 'cp',
          bank: 'RolandTR909',
          attack: 0.001,
          release: 0.10,
          lpf: 4500,
          gain: 0.0933,
          pan: 0.48,
        },
      },
    };
  }

  buildProgression(_scaleType: ScaleType): Progression {
    return this.pick(DNB_PROGRESSIONS);
  }

  buildArp(_scaleType: ScaleType): Motif {
    // Sparse jazzy 8th-note arp — fewer notes than trance/disco for liquid
    // breathability. 0-2-3-2 (root-fifth-seventh-fifth) hits the jazz tones.
    const cycle = this.pick([[0, 2, 3, 2], [1, 2, 3, 2], [0, 3, 2, 1]]);
    const pitches = Array(8).fill(0).map((_, i) => cycle[i % cycle.length]);
    return { pitches, rhythm: pitches.map(() => 0.5), length: 4 };
  }

  buildMotif(_scaleType: ScaleType): Motif {
    // Sparse, jazz-flavoured cells — long notes that breathe over the
    // fast pulse. Chord-tone indices: 0=root, 1=3rd, 2=5th, 3=7th, 4=9th.
    const cellPool = [
      { pitches: [3, 1, 0],       rhythm: [1.0, 1.0, 2.0] },        // 7-3-1 long fall
      { pitches: [2, 1, 3, 2],    rhythm: [0.5, 0.5, 1.0, 1.0] },   // 5-3-7-5 jazz turn
      { pitches: [0, 2, 3],       rhythm: [1.0, 1.0, 1.5] },        // 1-5-7 ascending
      { pitches: [1, 2, 3, 2, 1], rhythm: [0.5, 0.5, 0.5, 0.5, 1.5] }, // 3-5-7-5-3 wave
      { pitches: [0, 4, 3],       rhythm: [0.75, 0.75, 1.5] },      // 1-9-7 modal swell
    ];
    const cell = this.pick(cellPool);
    return { pitches: [...cell.pitches], rhythm: [...cell.rhythm], length: cell.rhythm.reduce((a, b) => a + b, 0) };
  }

  sectionShape(type: SectionType): SectionShape {
    switch (type) {
      case 'intro':
        return { bars: 8, activeRoles: new Set(['chord', 'arp']), intensity: 0.35 };
      case 'build':
        return { bars: 16, activeRoles: new Set(['chord', 'arp', 'color', 'pulse']), intensity: 0.60 };
      case 'peak':
        return { bars: 16, activeRoles: new Set(['bass', 'chord', 'lead', 'arp', 'color', 'pulse']), intensity: 0.90 };
      case 'breakdown':
        return { bars: 8, activeRoles: new Set(['chord', 'lead', 'pulse']), intensity: 0.45 };
      case 'groove':
        return { bars: 16, activeRoles: new Set(['bass', 'chord', 'lead', 'color', 'pulse']), intensity: 0.75 };
    }
  }

  motifSlots(bars: number): boolean[] {
    // Sparse sax — once or twice per phrase, leaves space for the drums
    if (bars === 4) return [false, true, false, true];
    if (bars === 8) return [false, true, false, false, false, true, false, true];
    return Array.from({ length: bars }, (_, i) => i % 4 === 1);
  }

  cadenceFor(sectionType: SectionType, phraseIdx: number, totalPhrases: number): CadenceType {
    const isLast = phraseIdx === totalPhrases - 1;
    if (sectionType === 'peak' && isLast) return 'closed';
    if (isLast) return 'half';
    return 'open';
  }

  buildPulse(sectionType: SectionType, _phraseIdx: number, _totalPhrases: number): PulsePattern | null {
    if (sectionType === 'intro') return null;
    // The break drops to half speed under the sax.
    if (sectionType === 'breakdown') {
      return { baseline: { snare: '~ ~ ~ ~ ~ ~ ~ ~ sd ~ ~ ~ ~ ~ ~ ~', hat: 'hh ~ ~ ~ hh ~ ~ ~ hh ~ ~ ~ hh ~ hh ~' } };
    }
    // Amen-flavoured break at 16-step resolution. At 170 BPM the 16ths
    // fly — that's the genre's energy. Kick on 1 + "and of 3", classic
    // amen snare on 2 + 4, fast riding hats.
    return {
      baseline: {
        kick:  'bd ~ ~ ~ ~ ~ ~ ~ ~ ~ bd ~ ~ ~ ~ ~',
        snare: '~ ~ ~ ~ sd ~ ~ ~ ~ ~ ~ ~ sd ~ ~ ~',
        hat:   'hh hh hh hh hh hh hh hh hh hh hh hh hh hh hh hh',
      },
      // Fill: keep the ride going, double up the snare on beat 4, throw
      // a clap accent on the "and" of 4 to telegraph the next section.
      answer: this.pick([
        { kick: 'bd ~ ~ ~ ~ ~ ~ bd ~ ~ bd ~ ~ ~ ~ ~', hat: 'hh hh ~ hh hh hh hh ~ hh hh hh hh ~ hh hh hh' },
        { snare: '~ ~ ~ ~ sd ~ ~ sd ~ ~ ~ ~ sd ~ ~ sd', hat: 'hh hh ~ hh hh ~ hh hh hh hh hh ~ hh ~ hh hh' },
      ]),
      fill: {
        kick:  'bd ~ ~ ~ ~ ~ ~ ~ ~ ~ bd ~ ~ ~ ~ ~',
        snare: '~ ~ ~ ~ sd ~ ~ ~ ~ ~ sd sd sd sd sd sd',
        hat:   'hh hh hh hh hh hh hh hh hh hh hh hh hh hh hh hh',
        perc:  '~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ cp cp',
      },
    };
  }

  tonicQuality(): ChordQuality {
    return 'min7';
  }
}
