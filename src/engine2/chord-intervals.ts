/**
 * Shared chord-quality → interval-set table used by Performer (chord rendering,
 * motif chord-tone resolution) and voice-leading (candidate voicing
 * generation). Single source of truth for chord shapes.
 */

import type { ChordQuality } from '../types';

export const CHORD_INTERVALS: Record<ChordQuality, number[]> = {
  maj:  [0, 4, 7],
  min:  [0, 3, 7],
  maj7: [0, 4, 7, 11],
  min7: [0, 3, 7, 10],
  min7b5: [0, 3, 6, 10],
  dom7: [0, 4, 7, 10],
  sus2: [0, 2, 7],
  sus4: [0, 5, 7],
  dim:  [0, 3, 6],
  aug:  [0, 4, 8],
  add9: [0, 4, 7, 14],
  min9: [0, 3, 7, 10, 14],
};
