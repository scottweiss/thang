import type { Pattern } from '@strudel/web';
import { describe, expect, it } from 'vitest';
import { Engine2, ENGINE2_MOODS } from './engine';
import { evalPattern } from './test-support/strudel-eval';

/** Count the instruments actually heard. Ignore key, note density, dynamics,
 * ornament choices and the order of the parts. A bare sine and an FM voice
 * can share a waveform, as can two saws with different filter envelopes. */
async function instruments(code: string) {
  const pattern: Pattern = await evalPattern(code);
  const sounds = new Set<string>();
  for (const event of pattern.queryArc(0, 4)) {
    const { bank, gain, s, fmi, unison, lpenv } = event.value;
    if (!event.hasOnset() || bank || !gain) continue;
    sounds.add([event.context.tags?.[0], s, fmi, unison, lpenv].join('/'));
  }
  expect(sounds.size).toBeGreaterThan(0);
  return [...sounds].sort().join(',');
}

describe('take instrumentation', () => {
  it.each(ENGINE2_MOODS)('%s has four distinct openings and four peak bands', async mood => {
    const openings = new Set<string>();
    const peaks = new Set<string>();
    for (let seed = 0; seed < 4; seed++) {
      const engine = new Engine2(mood, seed);
      openings.add(await instruments(engine.renderAt(0, 0)));
      peaks.add(await instruments(engine.renderAt(2, 0)));
    }
    expect(openings.size).toBe(4);
    expect(peaks.size).toBe(4);
  });

  it.each(ENGINE2_MOODS)('%s restores the take’s own instruments after a mixer reset', mood => {
    const engine = new Engine2(mood, 3);
    const original = engine.renderAt(2, 0);
    engine.setPatches({ chord: 'sax' });
    expect(engine.renderAt(2, 0)).toContain('gm_alto_sax');
    engine.setPatches({});
    expect(engine.renderAt(2, 0)).toBe(original);
  });
});
