import type { Pattern } from '@strudel/web';
import { describe, expect, it } from 'vitest';
import { Engine2, ENGINE2_MOODS } from './engine';
import { renderPhrase } from './performer';
import { evalPattern } from './test-support/strudel-eval';

/** Keep the notes, harmony, patches and tempo identical. Only the timing
 * of the bass and comping can distinguish these performances. */
describe('accompaniment', () => {
  it.each(ENGINE2_MOODS)('%s has three distinct feels and develops each on the beat', async mood => {
    const { sections, voicing: { bass, chord }, swing } = new Engine2(mood, 0).getPiece();
    const phrase = sections[2].phrases[0];
    const attacks = async (takeSeed: number, phraseIdx: number) => {
      // Use straight time to check every eighth / sixteenth. The waltz
      // compensates for its swing, so listen to that one with swing on.
      const pattern: Pattern = await evalPattern(renderPhrase(phrase, 'C', 'major', { bass, chord }, {
        mood, takeSeed, phraseIdx, sectionType: 'peak', sectionIntensity: 1, phrasesInSection: 2,
        isLastPhraseInSection: phraseIdx === 1, swing: mood === 'avril' ? swing : undefined,
      }));
      const events = pattern.queryArc(0, 4).filter(event => event.hasOnset());
      const grid = mood === 'avril' ? 12 : 16;
      const hits = new Set<string>();
      for (const { whole, context } of events) {
        const tick = Number(whole.begin) * grid;
        expect(tick).toBeCloseTo(Math.round(tick), 6);
        hits.add(`${context.tags?.[0]} ${tick}`);
      }
      return [...hits].sort().join();
    };
    const openings = new Set<string>();
    for (const seed of [0, 1, 4]) {
      const start = await attacks(seed, 0);
      openings.add(start);
      expect(await attacks(seed, 1)).not.toBe(start);
    }
    expect(openings.size).toBe(3);
  });

  it('holds every ambient voice until the chord change, even on a staggered entrance', async () => {
    const { sections, voicing: { chord } } = new Engine2('ambient', 4).getPiece();
    const phrase = sections[0].phrases[0];
    for (const barsPerChord of [2, 4]) {
      for (const takeSeed of [0, 1, 4]) {
        const pattern: Pattern = await evalPattern(renderPhrase({
          ...phrase, barsPerChord, chordDegrees: barsPerChord === 4 ? [0] : [0, 3],
          chordQualities: barsPerChord === 4 ? ['maj'] : ['maj', 'maj'],
        }, 'C', 'major', { chord }, {
          mood: 'ambient', takeSeed, sectionType: 'intro', sectionIntensity: 0.3,
          phraseIdx: 0, phrasesInSection: 2, isLastPhraseInSection: false,
        }));
        const ends = pattern.queryArc(0, 4).filter(event => event.hasOnset()).map(event => Number(event.whole.end));
        expect(ends.sort()).toEqual(barsPerChord === 2 ? [2, 2, 2, 4, 4, 4] : [4, 4, 4]);
      }
    }
  });
});
