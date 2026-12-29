import { describe, expect, it } from 'vitest';
import { getScaleNotes, noteIndex } from '../theory/scales';
import { composePiece } from './composition';
import { Engine2, ENGINE2_MOODS } from './engine';
import { decodeHook, encodeHook, HIGH_STEP, HOOK_STEPS, inventHook, LOW_STEP, melodyFit, normalizeHook, stepPitch, type Hook } from './hook';
import { ROLES } from './mix';
import { PATCHES } from './patches';
import { decodeTake, encodeTake, fromTake, takeOf } from './take';
import { evalPattern, onsets } from './test-support/strudel-eval';

const SEEDS = [3, 77, 4021, 90210];
// Frozen: composing must never write to the listener's tune.
const ode: Hook = [2, 2, 3, 4, 4, 3, 2, 1].map((step, i) => Object.freeze({ at: i * 4, len: 4, step }));

describe('the notation', () => {
  it('survives a round trip and always stays one voice inside two bars', () => {
    for (let seed = 0; seed < 400; seed++) {
      const hook = inventHook(seed);
      expect(decodeHook(encodeHook(hook))).toEqual(hook);
      expect(normalizeHook(hook)).toEqual(hook);
      hook.forEach((n, i) => {
        expect(n.at + n.len).toBeLessThanOrEqual(hook[i + 1]?.at ?? HOOK_STEPS);
        expect(n.step).toBeGreaterThanOrEqual(LOW_STEP);
        expect(n.step).toBeLessThanOrEqual(HIGH_STEP);
      });
    }
  });

  it('lets a later note cut an earlier one and drops what cannot be played', () => {
    expect(normalizeHook([{ at: 4, len: 4, step: 2 }, { at: 0, len: 9, step: 0 }, { at: 40, len: 1, step: 0 }, { at: 8, len: 0, step: 1 }]))
      .toEqual([{ at: 0, len: 4, step: 0 }, { at: 4, len: 4, step: 2 }]);
  });

  it.each(['', '0', '00', '0000', 'zzz', '000', '01x', '013'.repeat(33), '023013', '<b>', '0130 3'])('rejects %j', text => {
    expect(decodeHook(text)).toBeNull();
  });

  it('fits a link with every other setting changed at once', () => {
    const engine = new Engine2('downtempo', 0xffffffff, 0xffffffff,
      Array.from({ length: HOOK_STEPS }, (_, at) => ({ at, len: 1, step: HIGH_STEP })));
    const longest = Object.keys(PATCHES).sort((a, b) => b.length - a.length)[0];
    const take = {
      ...takeOf(engine), tempo: 200, swing: 0.35, root: 'C#' as const,
      mix: { levels: Object.fromEntries(ROLES.map(role => [role, 149])), muted: [...ROLES], solo: ROLES[1] },
      patches: { ...Object.fromEntries(ROLES.map(role => [role, longest])), pulse: 'RolandTR808' as const },
      edits: Object.fromEntries([0, 1, 2, 3, 4].flatMap(i => [0, 1, 2, 3].map(j => [`${i}${j}`, 0xffffffff]))),
    };
    const link = encodeTake(take);
    expect(link.length).toBeLessThanOrEqual(800);
    expect(decodeTake(link)?.hook).toEqual(take.hook);
  });
});

describe('a band built around a hook', () => {
  it.each(ENGINE2_MOODS)('%s quotes it at Peak, develops it elsewhere and closes with it', mood => {
    for (const seed of SEEDS) {
      const { sections } = composePiece(mood, seed, ode);
      const peak = sections.find(s => s.type === 'peak')!;
      const [first] = peak.phrases;
      expect(first.tune!.kind).toBe('statement');
      expect(first.tune!.lead.slice(0, 8)).toEqual(ode);
      expect(peak.phrases[peak.phrases.length - 1].tune!.kind).toBe('return');
      const kinds = new Set(sections.flatMap(s => s.phrases.map(p => p.tune!.kind)));
      expect(kinds.size).toBeGreaterThanOrEqual(5);
      for (const section of sections) {
        expect(section.shape.activeRoles.has('lead') || section.shape.activeRoles.has('color')).toBe(true);
        for (const { tune } of section.phrases) {
          for (const line of [tune!.lead, tune!.answer]) {
            for (const n of line) expect(n.at + n.len).toBeLessThanOrEqual(64);
          }
        }
      }
    }
  });

  it.each(ENGINE2_MOODS)('%s keeps its drums, sounds, tempo and form', mood => {
    for (const seed of SEEDS) {
      const plain = composePiece(mood, seed);
      const hooked = composePiece(mood, seed, ode);
      expect(hooked.voicing).toEqual(plain.voicing);
      expect(hooked.tempo).toBe(plain.tempo);
      expect(hooked.sections.map(s => [s.type, s.shape.bars, s.phrases.map(p => p.pulse)]))
        .toEqual(plain.sections.map(s => [s.type, s.shape.bars, s.phrases.map(p => p.pulse)]));
      expect(composePiece(mood, seed, ode)).toEqual(hooked);
    }
  });

  it('picks chords that carry the tune far better than the ones it would have used', () => {
    let hooked = 0;
    let plain = 0;
    let count = 0;
    for (const mood of ENGINE2_MOODS) {
      for (const seed of SEEDS) {
        const hook = inventHook(seed * 7 + 1);
        const own = composePiece(mood, seed);
        const piece = composePiece(mood, seed, hook);
        const scale = getScaleNotes('C', piece.key.scaleType).map(noteIndex);
        const harmony = (p: typeof own.sections[0]['phrases'][0]) => ({ degrees: p.chordDegrees, qualities: p.chordQualities, barsPerChord: p.barsPerChord });
        piece.sections.forEach((section, i) => section.phrases.forEach((phrase, j) => {
          hooked += melodyFit(phrase.tune!.lead, harmony(phrase), scale);
          plain += melodyFit(phrase.tune!.lead, harmony(own.sections[i].phrases[j]), scale);
          count++;
        }));
      }
    }
    expect(hooked / count).toBeGreaterThan(0.5);
    expect(hooked / count - plain / count).toBeGreaterThan(0.25);
  });

  it('is what actually reaches the synthesizer, on time and in tune', async () => {
    for (const mood of ENGINE2_MOODS) {
      const engine = new Engine2(mood, 77, 0, ode);
      const { key, voicing } = engine.getPiece();
      const role = voicing.lead ? 'lead' : 'color';
      const pattern = await evalPattern(engine.renderAt(2, 0));
      const notes = onsets(pattern.withHap((h: any) => h.withValue((v: any) => ({ ...v, role: h.context.tags?.[0] }))), 0, 2)
        .filter((h: any) => h.value.role === role);
      expect(notes, mood).toHaveLength(ode.length);
      notes.forEach((note: any, i: number) => {
        expect(note.begin * 16, mood).toBeCloseTo(ode[i].at, 0);
        const midi = stepPitch(ode[i].step, key.root, key.scaleType, 4 + (voicing[role]!.octaveOffset ?? 0));
        const names = ['c', 'c#', 'd', 'd#', 'e', 'f', 'f#', 'g', 'g#', 'a', 'a#', 'b'];
        const played = typeof note.value.note === 'number' ? note.value.note
          : names.indexOf(String(note.value.note).toLowerCase().replace(/-?\d+$/, '')) + 12 * (Number(/-?\d+$/.exec(String(note.value.note))![0]) + 1);
        // An altered chord may bend a note by a semitone to agree with it.
        expect(Math.abs(played - midi), `${mood} note ${i}`).toBeLessThanOrEqual(1);
      });
    }
  });

  it('stays through new passes, edits, saved links and a change of band', () => {
    const engine = new Engine2('disco', 4021, 0, ode);
    engine.seekSection(2);
    engine.varyPhrase();
    const copy = fromTake(decodeTake(encodeTake(takeOf(engine)))!);
    expect(copy.getHook()).toEqual(ode);
    expect(copy.getPiece().sections).toEqual(engine.getPiece().sections);
    const tunes = () => engine.getPiece().sections.flatMap(s => s.phrases.map(p => p.tune));
    const first = tunes();
    for (let i = 0; i < 3; i++) engine.skipSection();
    expect(engine.snapshot().generation).toBe(1);
    expect(engine.getHook()).toEqual(ode);
    expect(engine.getPiece().sections[2].phrases[0].tune!.lead.slice(0, 8)).toEqual(ode);
    expect(tunes()).not.toEqual(first);
    engine.setHook(undefined);
    expect(engine.getPiece().sections.every(s => s.phrases.every(p => !p.tune))).toBe(true);
  });

  it('can come and go without keeping older variations from being taken back', () => {
    for (const mood of ENGINE2_MOODS) {
      const engine = new Engine2(mood, 4021);
      engine.seekSection(2);
      const sections = [engine.getPiece().sections];
      const undos = [1, 2].map(seed => {
        const undo = engine.varyPhrase(seed);
        sections.push(engine.getPiece().sections);
        return undo;
      });
      engine.setHook(ode);
      engine.setHook(undefined);
      expect(undos[1](), mood).toBe(true);
      expect(engine.getPiece().sections, mood).toEqual(sections[1]);
      expect(undos[0](), mood).toBe(true);
      expect(engine.getPiece().sections, mood).toEqual(sections[0]);
      expect(engine.getEdits()).toEqual({});
      expect(undos[0]()).toBe(false);
    }
  });
});

describe('stepPitch', () => {
  it('climbs by scale steps without a jump at the octave', () => {
    for (const root of ['C', 'F#', 'G', 'B'] as const) {
      for (let step = LOW_STEP; step < HIGH_STEP; step++) {
        const rise = stepPitch(step + 1, root, 'dorian', 4) - stepPitch(step, root, 'dorian', 4);
        expect([1, 2]).toContain(rise);
      }
      expect(stepPitch(7, root, 'dorian', 4) - stepPitch(0, root, 'dorian', 4)).toBe(12);
    }
  });
});
