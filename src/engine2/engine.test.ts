import { describe, it, expect } from 'vitest';
import { Engine2, hasEngine2 } from './engine';
import { evalPattern } from './test-support/strudel-eval';
import type { Pattern } from '@strudel/web';

// Pin sound-specific assertions to the original instrumentation and beat.
const ORIGINAL_BAND = 4;

describe('engine2', () => {
  it('has a composer for every mood (full catalog coverage)', () => {
    expect(hasEngine2('plantasia')).toBe(true);
    expect(hasEngine2('trance')).toBe(true);
    expect(hasEngine2('ambient')).toBe(true);
    expect(hasEngine2('lofi')).toBe(true);
    expect(hasEngine2('disco')).toBe(true);
    expect(hasEngine2('downtempo')).toBe(true);
    expect(hasEngine2('avril')).toBe(true);
    expect(hasEngine2('blockhead')).toBe(true);
    expect(hasEngine2('flim')).toBe(true);
    expect(hasEngine2('xtal')).toBe(true);
    expect(hasEngine2('syro')).toBe(true);
    expect(hasEngine2('dnb')).toBe(true);
  });

  it('Dnb runs at 168-178 BPM with dorian/minor + amen-style break', () => {
    const e = new Engine2('dnb', ORIGINAL_BAND);
    expect(e.getTempo()).toBeGreaterThanOrEqual(168);
    expect(e.getTempo()).toBeLessThanOrEqual(178);
    expect(['dorian', 'minor']).toContain(e.getKey().scaleType);
    const pattern = e.renderAt(2, 0);
    // Long strings, sax and nylon guitar
    expect(pattern).toContain('gm_synth_strings_1');
    expect(pattern).toContain('gm_alto_sax');
    expect(pattern).toContain('gm_acoustic_guitar_nylon');
    // Amen-style: kick on 1 and "and of 3" within a 16-step bar
    expect(pattern).toMatch(/bd ~ ~ ~ ~ ~ ~ ~ ~ ~ bd ~ ~ ~ ~ ~/);
    // Snare on 2 and 4 in 16-step grid
    expect(pattern).toMatch(/~ ~ ~ ~ sd ~ ~ ~ ~ ~ ~ ~ sd ~ ~ ~/);
    // Reese-style synth bass: detuned mono supersaw (detune 0.4 is unique to the reese preset).
    // It drops at the peak, so the build has to hold it back.
    expect(pattern).toMatch(/\.sound\("supersaw"\)/);
    expect(pattern).toMatch(/\.detune\(0\.4\)/);
    expect(e.renderAt(1, 0)).not.toMatch(/\.detune\(0\.4\)/);
  });

  it('Lofi uses warm tempo + extended harmony + hip-hop pulse at peak', () => {
    const e = new Engine2('lofi', ORIGINAL_BAND);
    expect(e.getTempo()).toBeGreaterThanOrEqual(75);
    expect(e.getTempo()).toBeLessThanOrEqual(92);
    const pattern = e.renderAt(2, 0);
    expect(pattern).toMatch(/gm_epiano1/);
    expect(pattern).toMatch(/gm_acoustic_bass/);
    // peak section must have drums
    expect(pattern).toMatch(/\bbd\b/);
  });

  it('Disco has the iconic open-hat offbeat pattern at peak', () => {
    const e = new Engine2('disco', ORIGINAL_BAND);
    expect(e.getKey().scaleType).toBe('major');
    expect(e.getTempo()).toBeGreaterThanOrEqual(112);
    expect(e.getTempo()).toBeLessThanOrEqual(125);
    const barSec = (60 / e.getTempo()) * 4;
    e.advance(barSec * 5);  // into build/peak region
    const pattern = e.getPattern();
    // Open hat baseline appears in the multi-bar concatenated pattern
    expect(pattern).toMatch(/~ oh ~ oh ~ oh ~ oh/);
    expect(pattern).toMatch(/gm_slap_bass_1/);
  });

  it('Trance produces a minor-key pattern with drums at peak', () => {
    const e = new Engine2('trance', ORIGINAL_BAND);
    expect(e.getKey().scaleType).toBe('minor');
    expect(e.getTempo()).toBeGreaterThanOrEqual(128);
    expect(e.getTempo()).toBeLessThanOrEqual(138);
    const pattern = e.renderAt(2, 0);
    // Peak should have drums
    expect(pattern).toMatch(/\bbd\b/);
    // native saw voices: rolling bass + saw lead
    expect(pattern).toMatch(/\.sound\("sawtooth"\)/);
  });

  it('Ambient uses slow tempo + lydian/major/dorian + no drums', () => {
    const e = new Engine2('ambient');
    expect(e.getTempo()).toBeLessThan(80);
    expect(['lydian', 'major', 'dorian']).toContain(e.getKey().scaleType);
    // Advance through whole piece — pulse should never appear
    const barSec = (60 / e.getTempo()) * 4;
    for (let i = 0; i < 10; i++) {
      e.advance(barSec * 4);
      const p = e.getPattern();
      expect(p).not.toContain(".tag('pulse')");
    }
  });

  it('produces a non-empty Strudel pattern for plantasia', () => {
    const e = new Engine2('plantasia');
    const pattern = e.getPattern();
    expect(typeof pattern).toBe('string');
    expect(pattern.length).toBeGreaterThan(50);
    // The pattern must be a stack() or a single layer — it's evaluated by Strudel
    expect(pattern.startsWith('stack(') || pattern.startsWith('note(')).toBe(true);
  });

  it('returns a valid tempo and key', () => {
    const e = new Engine2('plantasia');
    expect(e.getTempo()).toBeGreaterThanOrEqual(92);
    expect(e.getTempo()).toBeLessThanOrEqual(98);
    const key = e.getKey();
    expect(key.scaleType).toBe('major');
    expect(['C', 'D', 'F', 'G', 'A', 'Bb', 'Eb']).toContain(key.root);
  });

  it('picks different keys across fresh pieces (random)', () => {
    const keys = new Set<string>();
    for (let i = 0; i < 30; i++) {
      keys.add(new Engine2('plantasia').getKey().root);
    }
    // With 7 possible roots and 30 draws, should see at least 3 distinct
    expect(keys.size).toBeGreaterThanOrEqual(3);
  });

  it('advances phrases after enough elapsed time', () => {
    const e = new Engine2('plantasia');
    const tempoBpm = e.getTempo();
    const barSec = (60 / tempoBpm) * 4;
    // advance half a phrase — should not cross a boundary
    expect(e.advance(barSec * 2)).toBe(false);
    // advance the rest of the phrase — should cross
    expect(e.advance(barSec * 2 + 0.01)).toBe(true);
    // (We don't compare rendered patterns for inequality — two random
    //  plantasia phrases can coincidentally render to the same string
    //  when the same progression + motif are drawn twice in a row.)
  });

  it('caches the pattern between calls within a phrase', () => {
    const e = new Engine2('plantasia');
    const a = e.getPattern();
    const b = e.getPattern();
    expect(a).toBe(b);  // identity — cached string reused
  });

  it('pattern contains all expected Plantasia roles (bass/chord/lead/color)', () => {
    const e = new Engine2('plantasia', ORIGINAL_BAND);
    const pattern = e.renderAt(2, 0);
    // Instruments should appear in the Strudel code
    for (const sound of ['triangle', 'gm_marimba', 'square']) {
      expect(pattern).toContain(`.sound("${sound}")`);
    }
    expect(pattern).not.toContain('supersaw');
  });

  it('Downtempo uses halftime drums + organ skanks at peak', () => {
    const e = new Engine2('downtempo', ORIGINAL_BAND);
    expect(e.getTempo()).toBeGreaterThanOrEqual(70);
    expect(e.getTempo()).toBeLessThanOrEqual(90);
    const pattern = e.renderAt(2, 0);
    expect(pattern).toContain('gm_drawbar_organ');
    expect(pattern).not.toContain('supersaw');
    expect(pattern).toMatch(/\bbd\b/);
    // halftime: kick on 1 only (baseline 'bd ~ ~ ~ ~ ~ ~ ~'), not bd-per-beat
    expect(pattern).toMatch(/bd ~ ~ ~ ~ ~ ~ ~/);
  });

  it('Avril produces a drumless piano waltz throughout', () => {
    const e = new Engine2('avril', ORIGINAL_BAND);
    // One turn of the waltz per beat
    expect(e.getTempo()).toBeGreaterThanOrEqual(58);
    expect(e.getTempo()).toBeLessThanOrEqual(72);
    const barSec = (60 / e.getTempo()) * 4;
    // Walk the whole piece — no drums should ever appear
    for (let i = 0; i < 10; i++) {
      e.advance(barSec * 4);
      const p = e.getPattern();
      expect(p).not.toContain(".tag('pulse')");
      expect(p).not.toMatch(/sound\("bd/);
    }
    // Peak should include piano and accordion
    const peakPattern = e.renderAt(2, 0);
    for (const voice of ['gm_piano', 'gm_accordion', 'gm_violin', 'gm_cello']) {
      expect(peakPattern).toContain(voice);
    }
  });

  it('Blockhead has boom-bap pulse with a chopped harpsichord at peak', () => {
    const e = new Engine2('blockhead', ORIGINAL_BAND);
    expect(e.getTempo()).toBeGreaterThanOrEqual(82);
    expect(e.getTempo()).toBeLessThanOrEqual(96);
    const pattern = e.renderAt(2, 0);
    expect(pattern).toMatch(/gm_harpsichord/);
    expect(pattern).toMatch(/gm_flute/);
    expect(pattern).toMatch(/\bbd\b/);
    // Boom-bap kick baseline: 1 + and-of-2 + 3 (pattern 'bd ~ ~ bd bd ~ ~ ~')
    expect(pattern).toMatch(/bd ~ ~ bd bd ~ ~ ~/);
  });

  it('Flim is drumless, slow, and uses music box / celesta', () => {
    const e = new Engine2('flim', ORIGINAL_BAND);
    expect(e.getTempo()).toBeLessThan(80);
    expect(e.getTempo()).toBeGreaterThanOrEqual(66);
    const barSec = (60 / e.getTempo()) * 4;
    for (let i = 0; i < 10; i++) {
      e.advance(barSec * 4);
      const p = e.getPattern();
      expect(p).not.toContain(".tag('pulse')");
    }
    const peakPattern = e.renderAt(2, 0);
    expect(peakPattern).toContain('gm_music_box');
    expect(peakPattern).toContain('gm_celesta');
    expect(peakPattern).toContain('gm_orchestral_harp');
  });

  it('Xtal uses modal (mixolydian/lydian/major) + drums at peak', () => {
    const e = new Engine2('xtal', ORIGINAL_BAND);
    expect(e.getTempo()).toBeGreaterThanOrEqual(100);
    expect(e.getTempo()).toBeLessThanOrEqual(118);
    expect(['mixolydian', 'lydian', 'major']).toContain(e.getKey().scaleType);
    const pattern = e.renderAt(2, 0);
    expect(pattern).toMatch(/\bbd\b/);
    expect(pattern).toContain('gm_voice_oohs');
    expect(pattern).toContain('gm_glockenspiel');
  });

  it('Syro has polyrhythmic drums including perc/clap at peak', () => {
    const e = new Engine2('syro');
    expect(e.getTempo()).toBeGreaterThanOrEqual(118);
    expect(e.getTempo()).toBeLessThanOrEqual(140);
    const pattern = e.renderAt(2, 0);
    expect(pattern).toMatch(/\bbd\b/);
    expect(pattern).toMatch(/\bsd\b/);
    expect(pattern).toMatch(/\bcp\b/);  // clap — fourth drum voice
    // Syro uses non-4-on-the-floor kick — none of the patterns are 'bd bd bd bd'
    expect(pattern).not.toMatch(/bd bd bd bd/);
  });

  // === Foundational-five upgrades ===

  describe('voice leading', () => {
    it('sustains common tones and moves the remaining voices by step through ii–V–I–vi', async () => {
      const engine = new Engine2('lofi', 0);
      engine.setRoot('C');
      expect(engine.getPiece().sections[2].phrases[2].chordDegrees).toEqual([1, 4, 0, 5]);
      const pattern: Pattern = await evalPattern(engine.renderAt(2, 2));
      const keys = pattern.queryArc(0, 4).filter(h => h.hasOnset() && h.context.tags?.includes('chord'));
      const chords = [0, 1, 2, 3].map(bar =>
        keys.filter(h => Number(h.whole.begin) === bar).map(h => h.value.note).sort());
      // Check the actual attacks in the renderer, including the octaves.
      expect(chords).toEqual([
        ['D3', 'F3', 'A3', 'C4'], ['D3', 'F3', 'G3', 'B3'],
        ['C3', 'E3', 'G3', 'B3'], ['C3', 'E3', 'G3', 'A3'],
      ].map(chord => chord.sort()));
    });
  });

  describe('cadences', () => {
    it('peak\'s last phrase resolves to tonic (composer-declared closed cadence)', () => {
      const e = new Engine2('lofi');
      const piece = e.getPiece();
      const peak = piece.sections.find(s => s.type === 'peak')!;
      const lastPhrase = peak.phrases[peak.phrases.length - 1];
      expect(lastPhrase.cadence).toBe('closed');
      const lastChordDegree = lastPhrase.chordDegrees[lastPhrase.chordDegrees.length - 1];
      expect(lastChordDegree).toBe(0);
    });

    it('applies the mood\'s tonic quality on closed cadence', () => {
      const e = new Engine2('lofi');
      const piece = e.getPiece();
      const peak = piece.sections.find(s => s.type === 'peak')!;
      const lastPhrase = peak.phrases[peak.phrases.length - 1];
      const lastQuality = lastPhrase.chordQualities[lastPhrase.chordQualities.length - 1];
      expect(lastQuality).toBe(piece.key.scaleType === 'major' ? 'maj7' : 'min7');
    });

    it('half cadence on intro/build leans to V (engine post-processes)', () => {
      // Lofi composer returns 'half' for the last phrase of intro/build.
      // Engine should rewrite that phrase's last chord to degree 4 (V).
      const e = new Engine2('lofi');
      const piece = e.getPiece();
      const intro = piece.sections.find(s => s.type === 'intro')!;
      const lastIntroPhrase = intro.phrases[intro.phrases.length - 1];
      if (lastIntroPhrase.cadence === 'half') {
        const lastDeg = lastIntroPhrase.chordDegrees[lastIntroPhrase.chordDegrees.length - 1];
        expect(lastDeg).toBe(4);
      }
    });
  });

  describe('motif development', () => {
    it('all phrases within a section derive from one base motif', () => {
      const e = new Engine2('plantasia');
      const piece = e.getPiece();
      // Plantasia's peak section is 16 bars / 4 phrases = 4 phrases of development.
      const peak = piece.sections.find(s => s.type === 'peak')!;
      expect(peak.phrases.length).toBe(4);
      // baseMotif must exist on the section
      expect(peak.baseMotif).toBeDefined();
      expect(peak.baseMotif.pitches.length).toBeGreaterThan(0);
      // First phrase's motif equals the base motif (identity variant)
      expect(peak.phrases[0].motif.pitches).toEqual(peak.baseMotif.pitches);
      // Last phrase recaps to identity
      expect(peak.phrases[3].motif.pitches).toEqual(peak.baseMotif.pitches);
      // Middle phrases differ from base (sequence/fragment/augment etc.)
      const seqDiff = peak.phrases[1].motif.pitches.some(
        (p, i) => p !== peak.baseMotif.pitches[i],
      );
      expect(seqDiff).toBe(true);
    });

    it('sequence variant shifts every chord-tone index by 1', () => {
      const e = new Engine2('lofi');
      const piece = e.getPiece();
      const peak = piece.sections.find(s => s.type === 'peak')!;
      // Phrase 1 is sequence: every pitch should be base + 1
      const base = peak.baseMotif.pitches;
      const seq = peak.phrases[1].motif.pitches;
      for (let i = 0; i < base.length; i++) {
        expect(seq[i]).toBe(base[i] + 1);
      }
    });
  });

  describe('drum fills', () => {
    it('section\'s last phrase includes fill content on the final bar', () => {
      // Lofi has a fill defined; force into the last phrase of peak.
      const e = new Engine2('lofi');
      // Skip directly to the last phrase of peak via skipPhrase().
      // Sections: intro(2 phrases), build(2), peak(4) → seek to peak phrase 3.
      e.skipSection();  // build
      e.skipSection();  // peak
      e.skipPhrase();   // peak phrase 1
      e.skipPhrase();   // peak phrase 2
      e.skipPhrase();   // peak phrase 3 (last)
      const snap = e.snapshot();
      expect(snap.sectionType).toBe('peak');
      expect(snap.phraseIndex).toBe(snap.phrasesInSection - 1);
      const pattern = e.getPattern();
      // Lofi fill includes the trailing snare flam 'sd sd sd' at the end of bar
      expect(pattern).toMatch(/sd sd sd/);
    });
  });

  describe('arp and pad voices', () => {
    it('Trance peak includes the iconic chiff arp running 16ths', () => {
      const e = new Engine2('trance', ORIGINAL_BAND);
      const pattern = e.renderAt(2, 0);
      expect(pattern).toMatch(/\.lpdecay\(0\.14\)/);   // pluckArp preset
    });

    it('Plantasia peak includes the warm Moog-era arp', () => {
      const e = new Engine2('plantasia', ORIGINAL_BAND);
      const pattern = e.renderAt(2, 0);
      expect(pattern).toContain('.sound("square")');
      expect(pattern).toContain('.lpattack(0.018)');
    });

    it('Disco peak has both pad strings AND rhythm guitar under the brass', () => {
      const e = new Engine2('disco', ORIGINAL_BAND);
      const pattern = e.renderAt(2, 0);
      expect(pattern).toMatch(/gm_string_ensemble_2/);  // pad
      expect(pattern).toMatch(/gm_electric_guitar_clean/);  // arp
      expect(pattern).toMatch(/gm_brass_section/);      // chord still there
    });

    it('Blockhead peak has a choir pad alongside the harpsichord', () => {
      const e = new Engine2('blockhead', ORIGINAL_BAND);
      const pattern = e.renderAt(2, 0);
      expect(pattern).toMatch(/gm_choir_aahs/);
      expect(pattern).toContain(".tag('pad')");
      expect(pattern).toMatch(/gm_harpsichord/);    // chord still present
    });

    it('Ambient never spawns drums, arp, or lead — sparse by design', () => {
      const e = new Engine2('ambient');
      const barSec = (60 / e.getTempo()) * 4;
      for (let i = 0; i < 10; i++) {
        e.advance(barSec * 4);
        const p = e.getPattern();
        expect(p).not.toContain(".tag('pulse')");
        expect(p).not.toContain(".tag('lead')");
        expect(p).not.toContain(".tag('arp')");
      }
    });
  });

  describe('dynamics arc', () => {
    it('peak section gain is greater than intro gain for the same instrument', () => {
      const e = new Engine2('lofi', ORIGINAL_BAND);
      const gain = (section: number) =>
        parseFloat(e.renderAt(section, 0).match(/gm_epiano1[\s\S]*?\.gain\("?([\d.]+)/)![1]);
      expect(gain(0)).toBeGreaterThan(0);
      expect(gain(2)).toBeGreaterThan(gain(0));
    });
  });
});

describe('engine2 cycle clock', () => {
  it('crosses a phrase boundary exactly at start + bars', () => {
    const e = new Engine2('lofi');
    e.beginAt(10);
    expect(e.syncToCycle(13.9)).toBe(false);
    expect(e.getPhraseStartCycle()).toBe(10);
    expect(e.syncToCycle(14)).toBe(true);
    expect(e.getPhraseStartCycle()).toBe(14);
  });

  it('advances through several boundaries in one call (throttled timer)', () => {
    const e = new Engine2('lofi');
    e.beginAt(0);
    expect(e.syncToCycle(4 * 9 + 1)).toBe(true);
    expect(e.getPhraseStartCycle()).toBe(36);
    expect(e.getPhrasePosition()).toBeCloseTo(1, 5);
  });

  it('restart at cycle 0 resets phrase timing', () => {
    const e = new Engine2('lofi');
    e.beginAt(0);
    e.syncToCycle(30);
    e.beginAt(0);
    expect(e.getPhraseStartCycle()).toBe(0);
    expect(e.getPhrasePosition()).toBe(0);
    expect(e.syncToCycle(3.5)).toBe(false);
  });

  it('never goes backwards if the clock reading is behind the anchor', () => {
    const e = new Engine2('lofi');
    e.beginAt(8);
    expect(e.syncToCycle(2)).toBe(false);
    expect(e.getPhrasePosition()).toBe(0);
  });

  it('skipPhrase re-anchors at the current cycle', () => {
    const e = new Engine2('lofi');
    e.beginAt(0);
    e.syncToCycle(2);
    e.skipPhrase();
    expect(e.getPhraseStartCycle()).toBe(2);
    expect(e.getPhrasePosition()).toBe(0);
  });

  it('skipSection cycles intro->build->peak->breakdown->groove->build', () => {
    const e = new Engine2('lofi');
    const seen: string[] = [e.getSectionType()];
    for (let i = 0; i < 5; i++) { e.skipSection(); seen.push(e.getSectionType()); }
    expect(seen).toEqual(['intro', 'build', 'peak', 'breakdown', 'groove', 'build']);
  });

  it('skipPhrase wraps after the last section the same way as skipSection', () => {
    const e = new Engine2('lofi');
    for (let i = 0; i < 4; i++) e.skipSection();          // groove
    const phrases = e.getPiece().sections[4].phrases.length;
    for (let i = 0; i < phrases; i++) e.skipPhrase();
    expect(e.getSectionType()).toBe('build');
  });

  it('scheduled code anchors to the start cycle and carries the tempo', () => {
    const e = new Engine2('trance');
    e.beginAt(12);
    const code = e.getScheduledCode();
    expect(code).toContain(`setCps(${e.getTempo() / 240})`);
    expect(code).toContain('arrange(');
    expect(code).toContain('.late(12)');
  });
});
