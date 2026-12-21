import { describe, expect, it } from 'vitest';
import { Engine2, ENGINE2_MOODS } from './engine';
import { decodeTake, encodeTake, fromTake, takeOf } from './take';
import { harmonize } from './harmony';
import { smoothVoicing } from './voice-leading';
import { developMotif } from './motif-development';

describe('composing a pass', () => {
  it.each(ENGINE2_MOODS)('%s can start away from home and still land on the right cadence', mood => {
    const starts = new Set<number>();
    const developments = new Set<string>();
    for (let pass = 0; pass < 16; pass++) {
      const piece = new Engine2(mood, 416, pass).getPiece();
      for (const { phrases, baseMotif, shape } of piece.sections) {
        if (phrases.length === 4 && baseMotif && shape.activeRoles.has('lead')) {
          for (const variant of ['fragment', 'augment', 'invert'] as const) {
            if (JSON.stringify(phrases[2].motif) === JSON.stringify(developMotif(baseMotif, variant))) developments.add(variant);
          }
        }
        for (const phrase of phrases) {
          starts.add(phrase.chordDegrees[0]);
          if (phrase.cadence === 'closed') expect(phrase.chordDegrees.at(-1)).toBe(0);
          if (phrase.cadence === 'half') expect(phrase.chordDegrees.at(-1)).toBe(4);
        }
      }
    }
    expect(starts.size).toBeGreaterThanOrEqual(3);
    if (mood !== 'ambient') expect(developments).toEqual(new Set(['fragment', 'augment', 'invert']));
  });

  it('keeps the approach in a two-chord cadence', () => {
    const original = { degrees: [0, 3], qualities: ['min7', 'min7'] as const, barsPerChord: 2 };
    const result = harmonize({ ...original, qualities: [...original.qualities] }, 'minor', 'dnb', 'closed', 'min7');
    expect(result.degrees).toEqual([3, 0]);
    expect(result.qualities).toEqual(['min7', 'min7']);
  });

  it('preserves harmonic motion into both half and closed endings', () => {
    const qualities = ['min', 'maj', 'min', 'maj'] as const;
    const prog = (degrees: number[]) => ({ degrees, qualities: [...qualities], barsPerChord: 1 });
    expect(harmonize(prog([5, 3, 0, 4]), 'minor', 'trance', 'closed').degrees).toEqual([5, 3, 4, 0]);
    expect(harmonize(prog([0, 3, 4, 0]), 'minor', 'trance', 'half').degrees).toEqual([0, 3, 0, 4]);
  });

  it('uses the raised fourth as the third of a bright Lydian II chord', () => {
    const result = harmonize({ degrees: [0, 3], qualities: ['maj7', 'sus2'], barsPerChord: 2 }, 'lydian', 'ambient', 'open');
    expect(result).toEqual({ degrees: [0, 1], qualities: ['maj7', 'add9'], barsPerChord: 2 });
  });

  it('centers the notes of a voicing in the register', () => {
    const notes = smoothVoicing(null, 7, 'maj7', 48, 72);
    const mean = notes.reduce((a, b) => a + b) / notes.length;
    expect(Math.abs(mean - 60)).toBeLessThan(3);
  });

  it.each(['trance', 'dnb', 'lofi', 'disco'] as const)('renews the %s arpeggio along with the chords', mood => {
    const arps = new Set<string>();
    for (let index = 0; index < 12; index++) {
      arps.add(JSON.stringify(new Engine2(mood, 2159, index).getPiece().arpMotif));
    }
    expect(arps.size).toBeGreaterThan(1);
  });

  it.each(ENGINE2_MOODS)('can vary a %s phrase, save it, then play the same unedited future', mood => {
    const original = new Engine2(mood, 72, 2);
    const engine = new Engine2(mood, 72, 2);
    const voicing = engine.getPiece().voicing;
    engine.seekSection(2, 0, 1);
    const before = engine.getPattern();
    engine.varyPhrase(35324);
    expect(engine.getPattern()).not.toBe(before);
    expect(engine.getPiece().voicing).toEqual(voicing);
    expect(engine.renderAt(2, 0)).toEqual(original.renderAt(2, 0));
    expect(engine.renderAt(2, 2)).toEqual(original.renderAt(2, 2));
    const restored = fromTake(decodeTake(encodeTake(takeOf(engine)))!);
    expect(restored.renderAt(2, 1)).toEqual(engine.getPattern());
    for (const item of [original, engine, restored]) {
      item.seekSection(4);
      item.skipSection();
    }
    expect(engine.getPattern()).toBe(original.getPattern());
    expect(restored.getPattern()).toBe(original.getPattern());
    expect(encodeTake(takeOf(engine))).toBe(encodeTake(takeOf(original)));
  });
});
