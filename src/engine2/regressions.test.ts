import { describe, expect, it } from 'vitest';
import { Engine2 } from './engine';
import { evalPattern, onsets } from './test-support/strudel-eval';
import { smoothVoicing } from './voice-leading';
import { renderPhrase } from './performer';
import type { Phrase } from './types';
import gm from '@strudel/soundfonts/gm.mjs';

describe('transport and voices', () => {
  it('crosses exact boundaries after a fractional skip', () => {
    const engine = new Engine2('lofi');
    engine.beginAt(0.001);
    engine.syncToCycle(8.001);
    expect(engine.getSectionType()).toBe('build');
    expect(engine.getPhraseStartCycle()).toBe(8.001);
  });

  it("plays Avril's opening piano using an installed GM program", () => {
    const piano = new Engine2('avril').getPiece().voicing.chord!.sound;
    expect(gm[piano]?.[0]).toBeTruthy();
  });

  it('allows chord inversions with the bass note below the first root in the window', () => {
    // C E G -> B D G, with a common soprano, instead of leaping up to G B D
    expect(smoothVoicing([60, 64, 67], 7, 'maj', 55 + 1, 80)).toEqual([59, 62, 67]);
  });
});

describe('played events, independent of mini-notation formatting', () => {
  it('keeps backbeats in place when a fill has a different subdivision', async () => {
    const engine = new Engine2('trance');
    engine.seekSection(1, 0, engine.getPiece().sections[1].phrases.length - 1);
    const hits = onsets(await evalPattern(engine.getPattern()), 0, 4);
    const snare = hits.filter((h: any) => h.value.s === 'sd').map((h: any) => h.begin);
    expect(snare.slice(0, 6)).toEqual([0.25, 0.75, 1.25, 1.75, 2.25, 2.75]);
    expect(snare.slice(6)).toEqual([3.25, 3.75, 3.8125, 3.875, 3.9375]);
  });

  it('plays fill-only percussion on the last bar, with hat accents', async () => {
    const engine = new Engine2('dnb');
    engine.seekSection(1, 0, engine.getPiece().sections[1].phrases.length - 1);
    const hits = onsets(await evalPattern(engine.getPattern()), 0, 4);
    expect(hits.filter((h: any) => h.value.s === 'cp').map((h: any) => h.begin)).toEqual([3.875, 3.9375]);
    expect(new Set(hits.filter((h: any) => h.value.s === 'hh').map((h: any) => h.value.gain)).size).toBeGreaterThan(1);
  });

  it('sustains lead notes for their written lengths and leaves real rests', async () => {
    const phrase: Phrase = {
      bars: 4, barsPerChord: 4, chordDegrees: [0], chordQualities: ['maj'],
      motif: { pitches: [0, 1, 2], rhythm: [1, 0.5, 1.5], length: 3 },
      motifSlots: [true, false, false, false], cadence: 'open',
    };
    const pattern = await evalPattern(renderPhrase(phrase, 'C', 'major', { lead: { sound: 'sine', gain: 0.2 } },
      { sectionType: 'build', sectionIntensity: 0.5, phraseIdx: 0, phrasesInSection: 2, isLastPhraseInSection: false }));
    const events = pattern.queryArc(0, 4).filter((h: any) => h.hasOnset()).map((h: any) =>
      [Number(h.whole.begin), Number(h.whole.end)]);
    expect(events).toEqual([[0, 0.25], [0.25, 0.375], [0.375, 0.75]]);
  });
});
