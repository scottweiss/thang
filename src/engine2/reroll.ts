import { paletteIndex } from './palette';
import { freshSeed } from './random';
import { rhythmIndex } from './rhythm';

/** Reject a repeat of either the band or the backing figure. Only the chosen
 * seed travels with a take, so loading a link never depends on play history. */
export function rerollSeed(current: number, candidate = freshSeed()): number {
  candidate >>>= 0;
  const palette = paletteIndex(current);
  const rhythm = rhythmIndex(current);
  while (paletteIndex(candidate) === palette || rhythmIndex(candidate) === rhythm) {
    candidate = (candidate + 1) >>> 0;
  }
  return candidate;
}
