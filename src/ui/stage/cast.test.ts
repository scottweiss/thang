import { expect, it } from 'vitest';
import { ENGINE2_MOODS, Engine2 } from '../../engine2/engine';
import { castFor, lineup } from './cast';

it.each(ENGINE2_MOODS)('gives every seed of %s a band of its own, and always the same one', mood => {
  const { voicing } = new Engine2(mood, 12).getPiece();
  const band = [...castFor(mood, 12, voicing)];
  expect(band.map(([role]) => role)).toEqual(lineup(voicing));
  expect(band.length).toBeGreaterThan(3);
  expect([...castFor(mood, 12, voicing)]).toEqual(band);
  expect([...castFor(mood, 13, voicing)]).not.toEqual(band);
  // No two of the same color
  expect(new Set(band.map(([, { skin }]) => skin.join())).size).toBe(band.length);
});
