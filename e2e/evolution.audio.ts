import { test } from '@playwright/test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { Engine2, ENGINE2_MOODS } from '../src/engine2/engine';

/** A reproducible survey of entire arrangements. Compare rendered programs
 * so changes to a seed or silent metadata alone cannot count as new music.
 * Individual chords, hooks and even whole phrases are free to recur. */
test('endless scores vary across passes and agree with the scheduler preview', () => {
  test.setTimeout(180_000);
  const seeds = 96;
  const passes = 3;
  let total = 0;
  for (const mood of ENGINE2_MOODS) {
    const arrangements = new Set<string>();
    const openings = new Set<string>();
    for (let i = 0; i < seeds; i++) {
      const seed = Math.imul(i + 1, 0x9e3779b1) >>> 0;
      const engine = new Engine2(mood, seed);
      const key = engine.getKey();
      const tempo = engine.getTempo();
      const piece = engine.getPiece();
      const bars = piece.sections.reduce((n, section) => n + section.shape.bars, 0);
      const repeat = bars - piece.sections[0].shape.bars;

      for (let pass = 0; pass < passes; pass++) {
        const label = `${mood}, seed ${seed}, pass ${pass + 1}`;
        const digest = createHash('sha256');
        for (const [s, section] of piece.sections.entries()) {
          assert.equal(section.phrases.length * 4, section.shape.bars, label);
          for (const [n, phrase] of section.phrases.entries()) {
            const where = `${label}, ${section.type} phrase ${n + 1}`;
            assert.equal(phrase.chordDegrees.length * phrase.barsPerChord, 4, where);
            assert.equal(phrase.chordQualities.length, phrase.chordDegrees.length, where);
            assert.equal(phrase.motif.pitches.length, phrase.motif.rhythm.length, where);
            const code = engine.renderAt(s, n);
            assert.doesNotMatch(code, /NaN|Infinity|undefined|@\d+\.\d+/, where);
            assert.match(code, /note\("[^"]*[a-g]#?\d/i, where);
            if (s === 1 && n === 0) openings.add(code);
            // A new Intro alone would be inaudible during endless playback.
            if (section.type !== 'intro') digest.update(code);
            total++;
          }
        }
        const id = digest.digest('hex');
        assert(!arrangements.has(id), `Repeated arrangement at ${label}`);
        arrangements.add(id);
        const end = bars + repeat * pass;
        engine.syncToCycle(end - 0.01);
        const scheduled = engine.getScheduledCode();
        engine.syncToCycle(end);
        assert.equal(engine.snapshot().generation, pass + 1, label);
        assert.equal(engine.getSectionType(), 'build', label);
        assert.deepEqual(engine.getKey(), key, label);
        assert.equal(engine.getTempo(), tempo, label);
        assert(scheduled.includes(engine.getPattern()), label);
      }

      engine.syncToCycle(bars + repeat * 99_999 + 0.3);
      assert.equal(engine.snapshot().generation, 100_000);
      assert.equal(engine.getSectionType(), 'build');
      assert.equal(engine.getPattern(), new Engine2(mood, seed, 100_000).renderAt(1, 0));
    }
    console.log(`${mood}   ${arrangements.size} distinct arrangements   ${openings.size} distinct Build openings`);
  }
  console.log(`${total} four-bar programs across ${ENGINE2_MOODS.length * seeds * passes} arrangements`);
});
