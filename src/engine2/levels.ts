import type { Mood } from '../types';

/** Decibels that bring each mood to a common loudness. Measured on offline
 * renders of the build, peak and groove (BS.1770), which spanned 8 dB from
 * flim at -21.9 LUFS to trance at -13.9. A fifth of that difference stays,
 * so trance is still the bigger record without being a volume jump. */
export const MOOD_LEVEL: Record<Mood, number> = {
  plantasia: 3.4, trance: -2.4, ambient: 2.8, lofi: 0, disco: -1.5, downtempo: 2.4,
  avril: 2.6, blockhead: -1.7, flim: 4, xtal: -1, syro: 1.2, dnb: -2.1,
};
