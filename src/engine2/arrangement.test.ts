import { describe, expect, it } from 'vitest';
import type { Pattern } from '@strudel/web';
import { Engine2, ENGINE2_MOODS } from './engine';
import { Engine2Runtime } from './runtime';
import { developMotif } from './motif-development';
import { paletteIndex } from './palette';
import { rhythmIndex } from './rhythm';
import { rerollSeed } from './reroll';
import { inventHook } from './hook';
import { fromTake, takeOf } from './take';
import { evalPattern } from './test-support/strudel-eval';

async function attacks(code: string) {
  const pattern: Pattern = await evalPattern(code);
  return pattern.queryArc(0, 4).filter(h => h.hasOnset()).map(h => ({
    at: Number(h.whole.begin), end: Number(h.whole.end),
    part: h.context.tags?.[0], sound: h.value.s, note: h.value.note, gain: h.value.gain!,
  })).sort((a, b) => a.at - b.at);
}

describe('New take', () => {
  it('moves off both the current instrumentation and the current backing rhythm even on a repeated draw', () => {
    for (const seed of [0, 1, 2, 3, 17, 99, 0xffffffff]) {
      for (const candidate of [seed, seed ^ 1, 0, 0xffffffff]) {
        const next = rerollSeed(seed, candidate);
        expect(next >>> 0).toBe(next);
        expect(paletteIndex(next)).not.toBe(paletteIndex(seed));
        expect(rhythmIndex(next)).not.toBe(rhythmIndex(seed));
      }
    }
  });

  it('retains the listener’s tune, patch and fader while changing the band and the beat', () => {
    const hook = inventHook(35);
    const original = takeOf(new Engine2('lofi', 123, 3, hook));
    original.patches = { lead: 'cello' };
    original.mix.levels.bass = 70;
    const rt = new Engine2Runtime(original);
    rt.regenerate();
    const take = rt.take();
    expect(take).toMatchObject({ mood: original.mood, generation: 0, hook, patches: original.patches, mix: original.mix });
    expect(paletteIndex(take.seed)).not.toBe(paletteIndex(original.seed));
    expect(rhythmIndex(take.seed)).not.toBe(rhythmIndex(original.seed));
    expect(fromTake(take).renderAt(2, 0)).toContain('gm_cello');
  });
});

describe('the shape of the music', () => {
  it.each(ENGINE2_MOODS)('%s develops a recurring theme and changes the ensemble without losing a solo', mood => {
    const passes = [0, 1, 2, 3].map(n => new Engine2(mood, 219, n).getPiece());
    const [first, mirror, contrast, reprise] = passes;
    const theme = first.sections[2].baseMotif;
    expect(first.sections[3].baseMotif).toEqual(developMotif(developMotif(theme, 'fragment'), 'augment'));
    expect(first.sections[4].phrases[0].reply).toEqual(theme);
    expect(mirror.sections[2].baseMotif).toEqual(developMotif(theme, 'invert'));
    expect(contrast.sections[2].phrases[0].reply).toEqual(theme);
    expect(reprise.sections[2].baseMotif).toEqual(theme);
    expect(mirror.sections[2].shape.activeRoles.size).toBeLessThan(first.sections[2].shape.activeRoles.size);
    expect(contrast.sections[3].shape.activeRoles).not.toEqual(first.sections[3].shape.activeRoles);
    for (const [index, pass] of passes.entries()) {
      const players = new Set(pass.sections.flatMap(s => [...s.shape.activeRoles]));
      expect(players).toEqual(new Set(Object.keys(first.voicing)));
      if (index) expect(pass.priorGroove).toEqual(passes[index - 1].sections[4]);
    }
  });

  it('lets the second melody answer across a rest and take over in Groove', async () => {
    const engine = new Engine2('lofi', 42);
    const peak = await attacks(engine.renderAt(2, 0));
    const groove = await attacks(engine.renderAt(4, 0));
    const durations = (notes: typeof peak, bar: number) => notes
      .filter(n => n.part === 'lead' && Math.floor(n.at) === bar)
      .map(n => Math.round((n.end - n.at) * 16));
    expect(durations(peak, 0)).not.toEqual(durations(peak, 2));
    expect(durations(peak, 0)).toEqual(durations(groove, 2));
    expect(durations(peak, 2)).toEqual(durations(groove, 0));
  });

  it('opens the arpeggio up to full speed, then makes space for the breakdown', async () => {
    const engine = new Engine2('trance', 4);
    const arps = async (s: number, p: number) => (await attacks(engine.renderAt(s, p))).filter(n => n.part === 'arp');
    const start = await arps(1, 0);
    expect(start.filter(n => n.at < 2)).toHaveLength(16);
    expect(start.filter(n => n.at >= 2)).toHaveLength(32);
    expect(await arps(2, 0)).toHaveLength(64);
    expect(await arps(3, 0)).toHaveLength(32);
  });

  it('eases the kick out and back in without moving downbeats or triggering a crash every bar', async () => {
    const engine = new Engine2('trance', 4);
    const kicks = async (s: number, p: number) => (await attacks(engine.renderAt(s, p)))
      .filter(n => n.sound === 'bd' && Number.isInteger(n.at));
    const out = await kicks(2, 3);
    const incoming = await kicks(4, 0);
    expect(out.map(n => n.at)).toEqual([0, 1, 2, 3]);
    expect(incoming.map(n => n.at)).toEqual([0, 1, 2, 3]);
    expect(out[3].gain).toBeLessThan(out[0].gain * 0.75);
    expect(incoming[0].gain).toBeLessThan(incoming[3].gain * 0.75);
    const crashes = (await attacks(engine.renderAt(2, 0))).filter(n => n.sound === 'cr');
    expect(crashes.map(n => n.at)).toEqual([0]);
  });
});
