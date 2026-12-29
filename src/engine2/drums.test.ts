import type { Pattern } from '@strudel/web';
import { describe, expect, it } from 'vitest';
import { Engine2 } from './engine';
import { evalPattern } from './test-support/strudel-eval';

const moods = ['trance', 'disco', 'lofi', 'downtempo', 'blockhead', 'xtal', 'syro', 'dnb'] as const;

describe('drum grooves', () => {
  it.each(moods)('%s has three different first bars with the same anchors', async mood => {
    const grooves = new Set<string>();
    for (const seed of [4, 1, 0]) {
      const engine = new Engine2(mood, seed);
      engine.setSwing(0);
      const first = engine.getPiece().sections.findIndex(s => s.phrases[0].pulse);
      const pattern: Pattern = await evalPattern(engine.renderAt(first, 0));
      const events = pattern.queryArc(0, 1).filter(h => h.hasOnset() && h.value.bank);
      const ticks = (s: string) => events.filter(h => h.value.s === s).map(h => 16 * Number(h.whole.begin));
      const kicks = ticks('bd');
      expect(kicks[0]).toBe(0);
      if (mood === 'trance' || mood === 'disco') expect(kicks).toEqual([0, 4, 8, 12]);
      if (mood === 'disco') expect(ticks('oh')).toEqual([2, 6, 10, 14]);
      if (mood === 'downtempo') expect(ticks('sd')).toEqual([8]);
      if (['lofi', 'disco', 'blockhead', 'dnb'].includes(mood)) expect(ticks('sd')).toEqual([4, 12]);
      grooves.add(JSON.stringify([kicks, ticks('hh')]));
    }
    expect(grooves.size).toBe(3);
  });

  it.each(moods)('%s builds up the hats, then trades figures over the same kick', mood => {
    for (const seed of [1, 0]) {
      const { sections } = new Engine2(mood, seed).getPiece();
      const hats = (section: number, phrase: number) =>
        sections[section].phrases[phrase].pulse!.baseline.hat!.split(' ').filter(s => s === 'hh').length;
      expect(hats(1, 1)).toBeGreaterThan(hats(1, 0));
      expect(hats(2, 0)).toBeGreaterThan(hats(1, 1));
      expect(hats(4, 0)).toBeLessThan(hats(2, 0));
      const passes = [0, 1, 2].map(pass =>
        new Engine2(mood, seed, pass).getPiece().sections[1].phrases[0].pulse!.baseline);
      expect(new Set(passes.map(bar => bar.kick)).size).toBe(1);
      expect(new Set(passes.map(bar => bar.hat)).size).toBe(3);
    }
  });
});
