import { describe, it, expect } from 'vitest';
import { accentBar } from './accent';
import { Engine2 } from './engine';
import { renderPhrase } from './performer';
import { evalPattern, onsets } from './test-support/strudel-eval';

describe('accentBar', () => {
  const bar = 'c4 c4 c4 c4 c4 c4 c4 c4 c4 c4 c4 c4 c4 c4 c4 c4';
  it('accents the downbeat over offbeat sixteenths', () => {
    const g = accentBar(bar, 0.2, 0.5).split(' ').map(Number);
    expect(g[0]).toBeGreaterThan(g[4]);
    expect(g[4]).toBeGreaterThan(g[2]);
    expect(g[2]).toBeGreaterThan(g[1]);
  });
  it('keeps rests as rests and is flat at depth 0', () => {
    const g = accentBar('c4 ~ c4 ~', 0.2, 0).split(' ');
    expect(g[1]).toBe('~');
    expect(g[0]).toBe(g[2]);
  });
});

describe('performer output is valid Strudel', () => {
  it('evaluates for every mood and every section', async () => {
    const moods = ['plantasia','trance','ambient','lofi','disco','downtempo','avril','blockhead','flim','xtal','syro','dnb'] as const;
    for (const m of moods) {
      const e = new Engine2(m);
      for (let i = 0; i < 5; i++) {
        const p = await evalPattern(e.getPattern());
        expect(() => p.queryArc(0, 4)).not.toThrow();
        e.skipSection();
      }
    }
  }, 60_000);

  it('gives lead notes varying gain (velocity accents) when it is the only voice', async () => {
    const e = new Engine2('trance');
    const piece = e.getPiece();
    const phrase = piece.sections[2].phrases[0];
    const code = renderPhrase(
      phrase, piece.key.root, piece.key.scaleType as any,
      { lead: piece.voicing.lead },
      { sectionType: 'peak', sectionIntensity: 1, phraseIdx: 0, phrasesInSection: 1, isLastPhraseInSection: false },
    );
    const p = await evalPattern(code);
    const hits = onsets(p, 0, 4);
    const gains = hits.map((h: any) => h.value.gain as number);
    expect(gains.length).toBeGreaterThan(2);
    expect(new Set(gains.map((g: number) => g.toFixed(3))).size).toBeGreaterThan(1);
    // a note landing exactly on a bar downbeat is never quieter than the quietest note
    const downbeat = hits.filter((h: any) => Math.abs(h.begin - Math.round(h.begin)) < 1e-6).map((h: any) => h.value.gain as number);
    if (downbeat.length) expect(Math.min(...downbeat)).toBeGreaterThanOrEqual(Math.max(...gains) - 1e-9);
  });
});

describe('native synth voicing', () => {
  it('trance uses native synths for its synth roles', () => {
    const e = new Engine2('trance');
    for (let i = 0; i < 2; i++) e.skipSection();          // peak
    const p = e.getPattern();
    expect(p).toMatch(/\.sound\("supersaw"\)/);
    expect(p).toMatch(/\.unison\(/);
    expect(p).not.toMatch(/gm_lead_2_sawtooth|gm_synth_bass_1|gm_pad_sweep|gm_lead_4_chiff/);
  });

  it('acoustic moods keep their soundfonts', () => {
    for (const m of ['lofi', 'avril', 'blockhead'] as const) {
      const e = new Engine2(m);
      e.skipSection();
      expect(e.getPattern()).toMatch(/gm_/);
    }
  });
});

describe('swing', () => {
  it('lofi applies swing to the whole stack', () => {
    const e = new Engine2('lofi');
    e.skipSection(); e.skipSection();
    expect(e.getPattern()).toMatch(/\)\.swingBy\(0\.12, 4\)\s*$/);
  });

  it('trance is straight', () => {
    const e = new Engine2('trance');
    e.skipSection(); e.skipSection();
    expect(e.getPattern()).not.toMatch(/swingBy/);
  });

  it('swung output still evaluates and moves offbeat onsets later', async () => {
    const e = new Engine2('lofi');
    e.skipSection(); e.skipSection();
    const p = await evalPattern(e.getPattern());
    const begins = onsets(p, 0, 1).map((h: any) => h.begin);
    // an unswung 16-step grid only has onsets on multiples of 1/16
    expect(begins.some((b: number) => Math.abs(b * 16 - Math.round(b * 16)) > 1e-6)).toBe(true);
  });
});
