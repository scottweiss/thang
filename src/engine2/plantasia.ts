/**
 * PlantasiaComposer — a Moog in a greenhouse.
 *
 * Inspired by Mort Garson's *Mother Earth's Plantasia* (1976). Everything is a
 * small analog voice with a quick filter. A tuba-like bass and offbeat chords
 * bounce along without drums or pads. Plain major keys, I-V-vi-IV progressions,
 * two-or-three-note tunes with vibrato, wooden marimba replies, a dry room.
 */

import type { NoteName, ScaleType, ChordQuality } from '../types';
import type { Voicing, Motif, SectionShape, SectionType, CadenceType, Instrument } from './types';
import type { MoodComposer, Progression } from './mood-composer';
import { ComposerRandom } from './random';

/** Bright, warm keys typical of Plantasia-era Moog records */
const PLANTASIA_ROOTS: readonly NoteName[] = ['C', 'D', 'F', 'G', 'A', 'Bb', 'Eb'];

/** Classic diatonic loops in major — every progression resolves and loops cleanly */
const PLANTASIA_PROGRESSIONS: readonly Progression[] = [
  { degrees: [0, 4, 5, 3], qualities: ['maj', 'maj', 'min', 'maj'],  barsPerChord: 1 },  // I-V-vi-IV
  { degrees: [0, 3, 4, 0], qualities: ['maj', 'maj', 'maj', 'maj'],  barsPerChord: 1 },  // I-IV-V-I
  { degrees: [0, 5, 3, 4], qualities: ['maj', 'min', 'maj', 'maj'],  barsPerChord: 1 },  // I-vi-IV-V
  { degrees: [0, 3, 5, 3], qualities: ['maj', 'maj', 'min', 'maj'],  barsPerChord: 1 },  // I-IV-vi-IV
  { degrees: [0, 2, 3, 4], qualities: ['add9', 'min', 'maj', 'maj'], barsPerChord: 1 },  // Iadd9-iii-IV-V
  { degrees: [0, 4, 5, 3], qualities: ['add9', 'maj', 'min', 'add9'], barsPerChord: 1 }, // Iadd9-V-vi-IVadd9
  { degrees: [5, 3, 1, 4], qualities: ['min', 'add9', 'min', 'maj'], barsPerChord: 1 },
  { degrees: [1, 3, 0, 4], qualities: ['min7', 'maj', 'add9', 'sus4'], barsPerChord: 1 },
];

export class PlantasiaComposer extends ComposerRandom implements MoodComposer {
  readonly name = 'plantasia';
  readonly roomSize = 1.5;

  pickKey(): { root: NoteName; scaleType: ScaleType } {
    return { root: this.pick(PLANTASIA_ROOTS), scaleType: 'major' };
  }

  pickTempo(): number {
    // 92–98 BPM — Plantasia's unhurried walking pace
    return 92 + this.random() * 6;
  }

  pickVoicing(): Voicing {
    return {
      bass: {
        groove: 'oompah',
        sound: 'triangle', lpenv: 2.4, lpattack: 0.004, lpdecay: 0.2, lpsustain: 0.2,
        attack: 0.008,
        decay: 0.3,
        sustain: 0.4,
        release: 0.12,
        lpf: 420,
        gain: 0.8,
        pan: 0.5,
        octaveOffset: -2,
      },
      chord: {
        // Short organ-like stabs between the bass notes
        groove: 'oompah',
        sound: 'square', lpenv: 1.8, lpattack: 0.004, lpdecay: 0.14, lpsustain: 0.2,
        attack: 0.008,
        decay: 0.18,
        sustain: 0.3,
        release: 0.1,
        lpf: 1100,
        gain: 0.265,
        room: 0.2,
        pan: 0.42,
        octaveOffset: -1,
      },
      lead: {
        // Moog-era voice lead — rounder and more vocal than saw, fits the Plantasia nostalgia
        sound: 'triangle', fmIndex: 1.3, fmH: 2, fmDecay: 0.22, vib: 5, vibmod: 0.11,
        attack: 0.05,
        decay: 0.25,
        sustain: 0.55,
        release: 0.35,
        lpf: 2800,
        gain: 0.547,
        room: 0.25,
        pan: 0.62,
        octaveOffset: 0,       // lead at octave 4
      },
      color: {
        responses: [
          [[12, 2, 1], [14, 2, 2], [36, 4, 0], [58, 2, 2]],
          [[10, 2, 2], [28, 4, 0], [44, 2, 2], [46, 2, 1]],
          [[6, 2, 0], [10, 2, 1], [24, 4, 2], [54, 2, 1], [60, 4, 0]],
        ],
        // Marimba — wooden, percussive, organic sparkle (frees celesta for avril/flim identity)
        sound: 'gm_marimba',
        attack: 0.005,
        release: 0.9,
        lpf: 3200,
        gain: 0.83,
        room: 0.45,
        pan: 0.45,
        octaveOffset: 1,       // marimba pings an octave above (octave 5)
      },
      arp: {
        // Mort Garson's Moog arpeggiator — soft, warm, hovering over the chord bed.
        sound: 'square', lpenv: 1.5, lpattack: 0.018, lpdecay: 0.18, lpsustain: 0.16,
        attack: 0.04,
        decay: 0.2,
        sustain: 0.5,
        release: 0.3,
        lpf: 1450,
        gain: 0.187,
        room: 0.35,
        pan: 0.32,
        octaveOffset: 1,        // arp sparkles an octave above the lead
      } satisfies Instrument,
      // no pulse role — Plantasia has no drums
    };
  }

  buildArp(_scaleType: ScaleType): Motif {
    // Gentle 8th-note Alberti-style: root-fifth-third-fifth cycling.
    // 8 eighth notes per bar fits Plantasia's unhurried 92-98 BPM.
    const cycle = this.pick([[0, 2, 1, 2], [0, 2, 3, 1], [0, 1, 2, 1]]);
    const pitches = Array(8).fill(0).map((_, i) => cycle[i % cycle.length]);
    return { pitches, rhythm: pitches.map(() => 0.5), length: 4 };
  }

  buildProgression(_scaleType: ScaleType): Progression {
    return this.pick(PLANTASIA_PROGRESSIONS);
  }

  buildMotif(_scaleType: ScaleType): Motif {
    // A 2–3 note cell stepping through chord tones starting on root/3rd/5th.
    // Chord-tone semantics: pitch 0=root, 1=3rd, 2=5th, 3=root+oct, 4=3rd+oct.
    const cellSize = 2 + Math.floor(this.random() * 2);         // 2 or 3
    const startPool: number[] = [0, 1, 2, 3, 4];                // root, 3rd, 5th, root+oct, 3rd+oct
    const pitches: number[] = [startPool[Math.floor(this.random() * startPool.length)]];
    // Pick a direction and mostly stay in it (creates arches and tumbles)
    const dir = this.random() < 0.55 ? 1 : -1;
    for (let i = 1; i < cellSize; i++) {
      // mostly move 1 chord tone (root→3rd, 3rd→5th, etc), occasional skip
      const step = this.random() < 0.75 ? 1 : 2;
      // occasional direction flip
      const thisDir = this.random() < 0.2 ? -dir : dir;
      let next = pitches[i - 1] + step * thisDir;
      // Clamp to a friendly range: 0 (tonic) up to 5 (5th two octaves up)
      next = Math.max(0, Math.min(5, next));
      pitches.push(next);
    }
    const rhythm = cellSize === 2 ? [1, 1] : [1, 0.5, 0.5];
    const length = rhythm.reduce((a, b) => a + b, 0);
    return { pitches, rhythm, length };
  }

  sectionShape(type: SectionType): SectionShape {
    switch (type) {
      case 'intro':
        return { bars: 8, activeRoles: new Set(['bass', 'arp']), intensity: 0.40 };
      case 'build':
        return { bars: 8, activeRoles: new Set(['bass', 'chord', 'arp', 'color']), intensity: 0.55 };
      case 'peak':
        return { bars: 16, activeRoles: new Set(['bass', 'chord', 'lead', 'arp', 'color']), intensity: 0.75 };
      case 'breakdown':
        return { bars: 8, activeRoles: new Set(['arp', 'color']), intensity: 0.35 };
      case 'groove':
        return { bars: 12, activeRoles: new Set(['bass', 'chord', 'lead', 'color']), intensity: 0.60 };
    }
  }

  motifSlots(bars: number): boolean[] {
    if (bars === 4) {
      // AABA: statement, statement, rest (gives the tune breath), statement
      return [true, true, false, true];
    }
    if (bars === 8) {
      // AABA over 8 bars: statement, statement, rest, statement, statement, statement, rest, statement
      return [true, true, false, true, true, true, false, true];
    }
    // Default: every other bar
    return Array.from({ length: bars }, (_, i) => i % 2 === 0);
  }

  cadenceFor(sectionType: SectionType, phraseIdx: number, totalPhrases: number): CadenceType {
    const isLast = phraseIdx === totalPhrases - 1;
    if (sectionType === 'peak' && isLast) return 'closed';
    if (sectionType === 'breakdown') return 'open';
    if (isLast) return 'half';
    return 'open';
  }

  tonicQuality(): ChordQuality {
    return 'maj';
  }
}
