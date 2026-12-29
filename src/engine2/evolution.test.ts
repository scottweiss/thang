import { describe, expect, it } from 'vitest';
import { Engine2, ENGINE2_MOODS } from './engine';
import { decodeTake, encodeTake, fromTake, takeOf } from './take';

describe('endless playback', () => {
  it.each(ENGINE2_MOODS)('%s composes new passes and keeps the opening, clock and mix coherent', mood => {
    const engine = new Engine2(mood, 0x1badf00d);
    const { key, tempo, voicing, sections } = engine.getPiece();
    const bars = sections.reduce((n, s) => n + s.shape.bars, 0);
    const repeat = bars - sections[0].shape.bars;
    const variations = new Set<string>();
    const openings = new Set<string>();
    for (let pass = 0; pass < 8; pass++) {
      const boundary = bars + pass * repeat;
      engine.syncToCycle(boundary - 0.01);
      const scheduled = engine.getScheduledCode();
      const next = engine.getNextSection();
      engine.syncToCycle(boundary);
      expect(engine.getSectionType()).toBe('build');
      expect(engine.getPiece().sections[1]).toBe(next);
      expect(engine.getKey()).toEqual(key);
      expect(engine.getTempo()).toBe(tempo);
      expect(engine.getPiece().voicing).toEqual(voicing);
      expect(scheduled).toContain(engine.getPattern());
      const pattern = engine.getPattern();
      openings.add(pattern);
      expect(engine.snapshot().generation).toBe(pass + 1);
      variations.add(JSON.stringify(engine.getPiece().sections));
    }
    expect(variations.size).toBe(8);
    expect(openings.size).toBeGreaterThan(1);
  });

  it('direct skip, delayed tick and URL restore all hear the same future', () => {
    const engine = new Engine2('trance', 23456);
    const second = new Engine2('trance', 23456);
    engine.setRoot('Bb');
    second.setRoot('Bb');
    engine.setTempo(146);
    second.setTempo(146);
    const [intro, ...pass] = engine.getPiece().sections.map(s => s.shape.bars);
    for (let s = 0; s < 1 + 4 * 32; s++) engine.skipSection();
    second.syncToCycle(intro + pass.reduce((a, b) => a + b) * 32);
    expect(second.getPattern()).toBe(engine.getPattern());
    const restored = fromTake(decodeTake(encodeTake(takeOf(second)))!);
    restored.seekSection(1);
    expect(restored.getPattern()).toBe(second.getPattern());
    for (let i = 0; i < 17; i++) {
      second.skipPhrase();
      restored.skipPhrase();
      expect(restored.getPattern()).toBe(second.getPattern());
    }
  });

  it('keeps a pinned groove until expressly released', () => {
    const engine = new Engine2('trance', 89);
    engine.seekSection(4);
    engine.setLoopSection(true);
    const original = engine.getPattern();
    engine.syncToCycle(16 * 42);
    expect(engine.getPattern()).toBe(original);
    engine.setLoopSection(false);
    engine.syncToCycle(16 * 43);
    expect(engine.getSectionType()).toBe('build');
    expect(engine.getPiece().sections[4].phrases).not.toEqual(new Engine2('trance', 89).getPiece().sections[4].phrases);
  });

  it('can retrieve the last four bars heard across a pass boundary, including edits', () => {
    const engine = new Engine2('dnb', 761);
    engine.seekSection(4, 0, 3);
    engine.varyPhrase(456);
    const groove = engine.getPattern();
    engine.syncToCycle(4);
    engine.varyPhrase(789);
    const build = engine.getPattern();
    engine.previousPhrase(4.5);
    expect(engine.snapshot()).toMatchObject({ generation: 0, sectionType: 'groove', phraseIndex: 3 });
    expect(engine.getPattern()).toBe(groove);
    expect(engine.getScheduledCode()).toContain(build);
    engine.syncToCycle(8.5);
    expect(engine.snapshot()).toMatchObject({ generation: 1, sectionType: 'build', phraseIndex: 0 });
    expect(engine.getPattern()).toBe(build);
    expect(fromTake(takeOf(engine)).renderAt(1, 0)).toBe(build);
  });

  it('keeps Previous in the pinned section and respects a fresh start from Intro', () => {
    const engine = new Engine2('trance', 761, 1);
    engine.previousPhrase();
    expect(engine.getSectionType()).toBe('intro');
    engine.skipSection();
    engine.setLoopSection(true);
    engine.previousPhrase();
    expect(engine.snapshot()).toMatchObject({ generation: 1, sectionType: 'build', phraseIndex: engine.getPiece().sections[1].phrases.length - 1 });
    engine.setLoopSection(false);
    engine.getPiece().sections[1].phrases.forEach(() => engine.previousPhrase());
    expect(engine.snapshot()).toMatchObject({ generation: 1, sectionType: 'intro', phraseIndex: 1 });
  });
});
