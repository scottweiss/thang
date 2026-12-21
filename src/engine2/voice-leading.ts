/**
 * Voice leading — least-motion smoothing between consecutive chord voicings.
 *
 * The Performer renders chords bar-by-bar. Without smoothing, each bar's
 * triad is in root position, so a I → IV change produces a parallel jump
 * (every voice moves up by the same interval). Real music chooses an
 * inversion of the next chord that minimises total semitone movement —
 * one or two voices step, the rest hold or move by step.
 *
 * Voicings here are MIDI-style absolute pitch numbers (C4 = 60). The
 * Performer converts back to note names + octaves.
 */

import { noteIndex, noteFromIndex } from '../theory/scales';
import type { NoteName, ChordQuality } from '../types';
import { CHORD_INTERVALS } from './chord-intervals';

/** Pitch in absolute semitones from C-1 (MIDI). C4 = 60. */
export type Pitch = number;

/** Convert a NoteName + octave label into a MIDI pitch number. */
export function pitchFromName(note: NoteName, octave: number): Pitch {
  return (octave + 1) * 12 + noteIndex(note);
}

/** Convert a MIDI pitch back to "Eb4"-style note name. */
export function nameFromPitch(p: Pitch): string {
  const octave = Math.floor(p / 12) - 1;
  const pc = ((p % 12) + 12) % 12;
  return `${noteFromIndex(pc)}${octave}`;
}

/**
 * Build the close-position voicing of a chord starting from the given
 * root pitch. Every interval stacks above the root within the same
 * octave. Used for the very first bar (no previous voicing to smooth from).
 */
export function closeVoicing(rootPitch: Pitch, quality: ChordQuality): Pitch[] {
  return CHORD_INTERVALS[quality].map(iv => rootPitch + iv);
}

/**
 * Generate every inversion (and a few register-shifted variants) of a chord
 * whose root pitch class is `rootPc` and whose pitches must lie in
 * `[low, high]` (inclusive, MIDI semitones).
 *
 * Each candidate is a multiset of pitches representing the same chord —
 * different orderings of which chord tone is on the bottom, in different
 * octaves. We score each by total semitone distance from `prev`.
 */
function candidateVoicings(
  rootPc: number,
  quality: ChordQuality,
  low: Pitch,
  high: Pitch,
): Pitch[][] {
  const intervals = CHORD_INTERVALS[quality];
  const out: Pitch[][] = [];
  // Start each inversion at its own lowest possible pitch, even when the
  // theoretical root of that voicing would fall below the register window.
  for (let i = 0; i < intervals.length; i++) {
    const bassPc = (rootPc + intervals[i]) % 12;
    const first = low + ((bassPc - low) % 12 + 12) % 12;
    for (let bass = first; bass <= high; bass += 12) {
      const voicing = [bass];
      for (let j = 1; j < intervals.length; j++) {
        const interval = intervals[(i + j) % intervals.length];
        const prev = voicing[j - 1];
        const distance = ((rootPc + interval - prev) % 12 + 12) % 12;
        voicing.push(prev + (distance || 12));
      }
      if (voicing[voicing.length - 1] <= high) out.push(voicing);
    }
  }
  return out;
}

/** Total semitone distance between two voicings (paired by sorted pitch). */
function voicingDistance(prev: Pitch[], next: Pitch[]): number {
  // Pair them by sorted order so we measure soprano→soprano, alto→alto, etc.
  const a = [...prev].sort((x, y) => x - y);
  const b = [...next].sort((x, y) => x - y);
  // Voicings can have different sizes (e.g. min7 → maj). Pair as many as we can.
  const len = Math.min(a.length, b.length);
  let total = 0;
  for (let i = 0; i < len; i++) total += Math.abs(a[i] - b[i]);
  // Penalise voicing-size changes slightly so consistent-size voicings win
  // when distances tie.
  total += Math.abs(a.length - b.length) * 2;
  return total;
}

/**
 * Choose the next chord's voicing.
 *
 *   mode='free'   → minimise total semitone motion from `prev` over all
 *                   inversions and registers. Best for sustained pads where
 *                   smooth voice leading sounds elegant.
 *   mode='rooted' → keep the chord in root position; only register (which
 *                   octave the root sits in) is smoothed. Preserves the
 *                   stab/punch character of brass, strings, and sawtooth
 *                   pads where inversions sound thin.
 */
export function smoothVoicing(
  prev: Pitch[] | null,
  rootPc: number,
  quality: ChordQuality,
  low: Pitch,
  high: Pitch,
  mode: 'free' | 'rooted' = 'free',
): Pitch[] {
  const allCandidates = candidateVoicings(rootPc, quality, low, high);
  // In rooted mode, keep only voicings whose lowest note is the chord root —
  // that filters out inversions, leaving close-position root-position voicings
  // at various octaves.
  const candidates = mode === 'rooted'
    ? allCandidates.filter(v => ((v[0] % 12) + 12) % 12 === rootPc)
    : allCandidates;
  if (candidates.length === 0) {
    return closeVoicing(low + ((rootPc - low) % 12 + 12) % 12, quality);
  }
  if (!prev || prev.length === 0) {
    const target = (low + high) / 2;
    // Center the whole voicing, not its lowest note. Otherwise even a
    // mid-register backing chord can mask a high lead.
    const distance = (c: Pitch[]) => Math.abs(c.reduce((a, b) => a + b) / c.length - target);
    let best = candidates[0];
    let bestScore = distance(best);
    for (const c of candidates) {
      const score = distance(c);
      if (score < bestScore) { best = c; bestScore = score; }
    }
    return best;
  }
  let best = candidates[0];
  let bestDist = voicingDistance(prev, best);
  for (let i = 1; i < candidates.length; i++) {
    const d = voicingDistance(prev, candidates[i]);
    if (d < bestDist) { best = candidates[i]; bestDist = d; }
  }
  return best;
}

/**
 * Pick the octave for a melody pitch closest to `prevPitch`. Given a
 * concrete pitch class (semitones from C, 0–11) and the previous note's
 * absolute pitch, return the absolute pitch in the same pitch class that
 * is nearest to `prevPitch` (within `[low, high]`).
 */
export function nearestOctave(pc: number, prevPitch: Pitch | null, low: Pitch, high: Pitch): Pitch {
  const candidates: Pitch[] = [];
  let p = ((pc - low) % 12 + 12) % 12 + low;
  while (p <= high) { candidates.push(p); p += 12; }
  if (candidates.length === 0) return low + (((pc - low) % 12) + 12) % 12;
  if (prevPitch === null) {
    // Centre of window
    const target = (low + high) / 2;
    return candidates.reduce((best, c) => Math.abs(c - target) < Math.abs(best - target) ? c : best, candidates[0]);
  }
  return candidates.reduce((best, c) => Math.abs(c - prevPitch) < Math.abs(best - prevPitch) ? c : best, candidates[0]);
}
