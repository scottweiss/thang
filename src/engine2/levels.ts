import type { Mood } from '../types';
import type { Role } from './types';

/** Where a part sits with its fader at 100, in LUFS, when soloed at the peak
 * of any mood. An instrument's `gain` is whatever brings it here. It makes up
 * for quiet samples and closed filters, so it is not a measure of how loud a
 * part sounds. e2e/levels.audio.ts checks the result. */
export const PART_LEVEL: Record<Role, number> = {
  pulse: -21, lead: -22.5, bass: -23.5, chord: -24.5, color: -25, arp: -26, pad: -26.5,
};

/** Brings a detail voice forward when it has to carry the tune. */
export const FEATURED = 10 ** ((PART_LEVEL.lead - PART_LEVEL.color) / 20);

/** Decibels that bring each mood to a common loudness. Measured on offline
 * renders of the build, peak and groove (BS.1770). Balanced parts alone leave
 * 3 dB between the fullest band and ambient's four players. A fifth of that
 * stays, so xtal and trance are still bigger records without a volume jump. */
export const MOOD_LEVEL: Record<Mood, number> = {
  plantasia: 1.9, trance: 0.5, ambient: 2.6, lofi: 0.6, disco: 0.6, downtempo: 1.4,
  avril: 1.5, blockhead: 1.1, flim: 2.1, xtal: 0.2, syro: 0.4, dnb: 0.9,
};
