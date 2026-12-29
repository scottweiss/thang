import type { Mood } from '../types';
import { patchVoicing, type Patches } from './patches';
import type { Voicing } from './types';

/** Each trio complements the composer's original band. Change an instrument
 * heard in the opening as well as one further in. Keep the rhythm section's
 * articulation and kit, including each drummer's layering and dynamics. */
const ALTERNATES: Record<Mood, [Patches, Patches, Patches]> = {
  plantasia: [
    { arp: 'pluck', lead: 'bell' },
    { arp: 'bell', chord: 'marimba', color: 'harp' },
    { arp: 'harp', lead: 'lead', color: 'celesta' },
  ],
  trance: [
    { bass: 'reese', arp: 'bell' },
    { bass: 'sub', chord: 'velvet', lead: 'pluck' },
    { bass: 'pluck', lead: 'bell', color: 'velvet' },
  ],
  ambient: [
    { chord: 'choir', color: 'harp' },
    { chord: 'strings', color: 'vibes' },
    { chord: 'velvet', color: 'bell' },
  ],
  lofi: [
    { chord: 'guitar', lead: 'sax', color: 'piano' },
    { chord: 'piano', lead: 'trumpet' },
    { chord: 'vibes', bass: 'fretless', color: 'rhodes' },
  ],
  disco: [
    { bass: 'fretless', lead: 'sax' },
    { bass: 'pluck', chord: 'rhodes', lead: 'lead' },
    { bass: 'reese', lead: 'trumpet', pad: 'velvet' },
  ],
  downtempo: [
    { bass: 'fretless', lead: 'guitar' },
    { bass: 'bass', chord: 'rhodes', lead: 'sax' },
    { bass: 'reese', chord: 'pluck', color: 'marimba' },
  ],
  avril: [
    { bass: 'bass', lead: 'piano' },
    { chord: 'harp', lead: 'cello', pad: 'strings' },
    { bass: 'cello', lead: 'harp', pad: 'strings' },
  ],
  blockhead: [
    { bass: 'bass', lead: 'trumpet', pad: 'strings' },
    { bass: 'fretless', chord: 'guitar', lead: 'cello' },
    { bass: 'sub', chord: 'piano', color: 'marimba' },
  ],
  flim: [
    { lead: 'marimba', arp: 'vibes' },
    { arp: 'marimba', chord: 'vibes' },
    { lead: 'celesta', arp: 'harp', chord: 'marimba' },
  ],
  xtal: [
    { pad: 'velvet', bass: 'sub', color: 'guitar' },
    { pad: 'strings', lead: 'rhodes', color: 'harp' },
    { chord: 'velvet', color: 'vibes' },
  ],
  syro: [
    { bass: 'pluck', chord: 'bell' },
    { bass: 'reese', color: 'pluck' },
    { bass: 'sub', chord: 'pluck', color: 'lead' },
  ],
  dnb: [
    { chord: 'choir', arp: 'guitar', lead: 'trumpet' },
    { chord: 'velvet', arp: 'piano', lead: 'rhodes' },
    { chord: 'strings', arp: 'pluck', lead: 'guitar' },
  ],
};

/** Take seeds are uniform unsigned integers. Leave the composer's random
 * stream untouched and keep this choice fixed across passes and edits. */
export function paletteIndex(seed: number): number {
  return seed % 4;
}

export function takeVoicing(mood: Mood, seed: number, base: Voicing): Voicing {
  const index = paletteIndex(seed);
  if (!index) return base;
  const band = patchVoicing(base, ALTERNATES[mood][index - 1]);
  // These long swells are the entire ambient intro, even with a choir.
  if (mood === 'ambient' && band.chord && base.chord) {
    band.chord.attack = base.chord.attack;
    band.chord.release = base.chord.release;
  }
  return band;
}
