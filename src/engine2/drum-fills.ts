/**
 * Drum fills — short 1-bar patterns played at section boundaries (the
 * last bar of the last phrase in a section). Each mood's composer can
 * supply its own fill set; this module is the fallback library when a
 * composer doesn't.
 *
 * Patterns use the same Strudel step syntax as PulsePattern: each string
 * is one bar of 8 or 16 step events.
 */

import type { Mood } from '../types';
import type { PulseStrings } from './types';

/**
 * Generic fills indexed by mood. Fill is a single PulseStrings — the same
 * shape as a baseline drum bar. Engine selects a fill at the last bar of
 * the last phrase in a section.
 */
const DEFAULT_FILLS: Partial<Record<Mood, PulseStrings>> = {
  // Hip-hop snare drag with a tom-y kick echo
  lofi: {
    kick:  'bd ~ ~ ~ ~ ~ ~ ~',
    snare: '~ ~ sd ~ sd sd ~ ~',
    hat:   'hh hh hh hh hh hh hh hh',
  },
  // Trance crash + 16th-snare roll into the next section
  trance: {
    kick:  'bd ~ ~ ~ bd ~ ~ ~',
    snare: '~ ~ ~ ~ sd sd sd sd',
    hat:   'oh ~ ~ ~ ~ ~ ~ ~',
  },
  // Disco open-hat barrage + half-bar snare
  disco: {
    kick:  'bd bd bd bd',
    snare: '~ sd ~ sd sd sd sd sd',
    hat:   'oh oh oh oh oh oh oh oh',
  },
  // Halftime fill — kick on 1 & "and of 3", snare ghost flam
  downtempo: {
    kick:  'bd ~ ~ ~ ~ ~ bd ~',
    snare: '~ ~ sd ~ sd ~ sd sd',
    hat:   'hh ~ hh ~ hh hh hh ~',
  },
  // Boom-bap fill with a stutter snare
  blockhead: {
    kick:  'bd ~ ~ bd ~ ~ ~ ~',
    snare: '~ ~ sd ~ sd sd sd ~',
    hat:   'hh hh hh hh hh hh hh hh',
  },
  // IDM stutter — random-feeling fast snare burst, displaced kick
  syro: {
    kick:  '~ ~ bd ~ ~ bd ~ ~',
    snare: 'sd ~ sd sd ~ sd sd sd',
    hat:   'hh ~ hh hh ~ hh hh ~',
    perc:  'cp ~ ~ cp ~ ~ cp ~',
  },
  // Xtal — gentle breakbeat fill, no extra ornament
  xtal: {
    kick:  'bd ~ ~ bd ~ ~ ~ ~',
    snare: '~ ~ sd sd ~ ~ sd sd',
    hat:   'hh hh hh hh hh hh hh hh',
  },
};

/** Return the mood's fill, or null if none exists (mood is drumless). */
export function pickFill(mood: Mood): PulseStrings | null {
  return DEFAULT_FILLS[mood] ?? null;
}
