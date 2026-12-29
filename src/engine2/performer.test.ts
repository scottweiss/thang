import { describe, it, expect } from 'vitest';
import { accentBar } from './accent';
import { Engine2, ENGINE2_MOODS } from './engine';
import { decorate, renderPhrase, voiceOf } from './performer';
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
      phrase, piece.key.root, piece.key.scaleType,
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

describe('shared bus', () => {
  it('all pitched voices share orbit 1 and drums use orbit 2', () => {
    const e = new Engine2('trance');
    for (let i = 0; i < 2; i++) e.skipSection();
    const p = e.getPattern();
    const orbits = [...p.matchAll(/\.orbit\((\d+)\)/g)].map(m => Number(m[1]));
    expect(new Set(orbits)).toEqual(new Set([1, 2]));
    // every drum layer (starts a line with sound("bd ...") etc.) sits on orbit 2
    expect([...p.matchAll(/\nsound\("/g)].length).toBeGreaterThan(0);
    for (const m of p.matchAll(/\nsound\("[^"]*"\)[^]*?\.orbit\((\d+)\)/g)) {
      expect(m[1]).toBe('2');
    }
  });

  it('delays are tempo-synced and the whole band shares its mood\'s room', () => {
    let sawDelay = false;
    const sizes = new Set<string>();
    for (const mood of ENGINE2_MOODS) {
      const inMood = new Set<string>();
      const e = new Engine2(mood);
      for (let i = 0; i < 4; i++) {
        const p = e.getPattern();
        const delays = (p.match(/\.delay\(/g) ?? []).length;
        if (delays) sawDelay = true;
        expect((p.match(/\.delaysync\(0\.1875\)/g) ?? []).length).toBe(delays);
        const rooms = [...p.matchAll(/\.roomsize\(([\d.]+)\)/g)].map(m => m[1]);
        expect(rooms.length).toBe((p.match(/\.room\(/g) ?? []).length);
        rooms.forEach(size => inMood.add(size));
        e.skipSection();
      }
      expect(inMood.size, mood).toBe(1);
      inMood.forEach(size => sizes.add(size));
    }
    expect(sawDelay).toBe(true);
    expect(sizes.size).toBeGreaterThanOrEqual(6);
  });
});

describe('drum kits', () => {
  it('trance uses the TR-909 bank and ducks the pitched bus on the kick', () => {
    const e = new Engine2('trance');
    for (let i = 0; i < 2; i++) e.skipSection();
    const p = e.getPattern();
    expect(p).toMatch(/\.bank\("RolandTR909"\)/);
    expect(p).toMatch(/\.duckorbit\(1\)/);
    expect(p).toMatch(/\.duckdepth\(0\.55\)/);
  });

  it('lofi snare is nudged late', () => {
    const e = new Engine2('lofi');
    for (let i = 0; i < 2; i++) e.skipSection();
    expect(e.getPattern()).toMatch(/\.nudge\(0\.014\)/);
  });

  it('ducking is limited to the kick (only one .duckorbit per pulse pattern voice set)', () => {
    const e = new Engine2('dnb');
    for (let i = 0; i < 2; i++) e.skipSection();
    const p = e.getPattern();
    expect((p.match(/\.duckorbit\(/g) ?? []).length).toBe(1);
  });
});

describe('playing a part by hand', () => {
  it('gives a live note the same patch as the written part, in every mood', async () => {
    for (const mood of ENGINE2_MOODS) {
      for (const seed of [3, 77, 4021]) {
        const { voicing } = new Engine2(mood, seed).getPiece();
        for (const role of ['lead', 'color'] as const) {
          const inst = voicing[role];
          if (!inst) continue;
          const [written] = onsets(await evalPattern(decorate('note("60")', inst, 1)), 0, 1);
          const { duration, ...live } = voiceOf(inst, 60);
          expect(duration).toBe(0);
          for (const [name, value] of Object.entries({ ...live, ...written.value })) {
            const expected = written.value[name];
            const label = `${mood} ${role} ${name}`;
            if (typeof expected === 'number') expect(Math.abs((live[name] as number) - expected), label).toBeLessThan(name === 'cutoff' ? 0.51 : 6e-4);
            else expect(live[name], label).toEqual(expected ?? value);
          }
        }
      }
    }
  });
});
