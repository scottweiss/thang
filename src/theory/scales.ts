/**
 * Scale primitives — the only theory module engine2 depends on.
 * Provides note-index conversion and scale-degree → note-name mapping.
 */

import type { NoteName, ScaleType } from '../types';

const CHROMATIC: NoteName[] = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

const SCALE_INTERVALS: Record<ScaleType, number[]> = {
  major:           [0, 2, 4, 5, 7, 9, 11],
  minor:           [0, 2, 3, 5, 7, 8, 10],
  dorian:          [0, 2, 3, 5, 7, 9, 10],
  phrygian:        [0, 1, 3, 5, 7, 8, 10],
  lydian:          [0, 2, 4, 6, 7, 9, 11],
  mixolydian:      [0, 2, 4, 5, 7, 9, 10],
  aeolian:         [0, 2, 3, 5, 7, 8, 10],
  locrian:         [0, 1, 3, 5, 6, 8, 10],
  pentatonic:      [0, 2, 4, 7, 9],
  minor_pentatonic:[0, 3, 5, 7, 10],
};

const NOTE_INDEX: Record<string, number> = {
  'C': 0, 'C#': 1, 'Db': 1, 'D': 2, 'D#': 3, 'Eb': 3,
  'E': 4, 'F': 5, 'F#': 6, 'Gb': 6, 'G': 7, 'G#': 8,
  'Ab': 8, 'A': 9, 'A#': 10, 'Bb': 10, 'B': 11,
};

export function noteIndex(note: NoteName): number {
  return NOTE_INDEX[note];
}

export function noteFromIndex(idx: number): NoteName {
  return CHROMATIC[((idx % 12) + 12) % 12];
}

export function getScaleNotes(root: NoteName, type: ScaleType): NoteName[] {
  const rootIdx = noteIndex(root);
  return SCALE_INTERVALS[type].map(interval => noteFromIndex(rootIdx + interval));
}
