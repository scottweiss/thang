import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { ENGINE2_MOODS } from './engine';
import { decodeTake, encodeTake, fromTake, takeOf } from './take';
import { Engine2 } from './engine';

/** A shared link has to reopen the same music after the engine grows a new
 * feature. These digests change only when the music is meant to change, and
 * then every existing link gets a new arrangement in its old key and tempo.
 * Last taken when takes gained alternate bands, rhythms and recurring themes. */
describe('shared takes', () => {
  it.each(ENGINE2_MOODS)('%s still renders every phrase byte for byte', mood => {
    const hash = createHash('sha256');
    for (const [seed, generation] of [[1, 0], [138895, 0], [0xfffffffe, 1], [31361, 7]]) {
      const source = new Engine2(mood, seed, generation);
      source.varyPhrase(4242);
      const engine = fromTake(decodeTake(encodeTake(takeOf(source)))!);
      engine.getPiece().sections.forEach((section, i) =>
        section.phrases.forEach((_, j) => hash.update(engine.renderAt(i, j))));
    }
    expect(hash.digest('hex').slice(0, 20)).toMatchSnapshot();
  });
});
