import { describe, expect, it } from 'vitest';
import { registersBefore } from './continuity';
import { Engine2 } from './engine';
import { evalPattern, onsets } from './test-support/strudel-eval';
import type { Arrangement, Phrase, Piece, Role, Section, Voicing } from './types';

const motif = { pitches: [0], rhythm: [1], length: 1 };
const approach: Phrase = {
  bars: 4, barsPerChord: 2, chordDegrees: [1, 4], chordQualities: ['min', 'maj'],
  motif, motifSlots: [], cadence: 'open',
};
const hold: Phrase = { ...approach, barsPerChord: 4, chordDegrees: [4], chordQualities: ['maj'] };
const voices: Voicing = {
  bass: { sound: 'sine', gain: 0.2, octaveOffset: -2 },
  chord: { sound: 'triangle', gain: 0.2, octaveOffset: -1 },
  pad: { sound: 'sawtooth', gain: 0.2 },
};
function section(type: Section['type'], phrases: Phrase[], roles: Role[] = ['bass', 'chord', 'pad']): Section {
  return { type, phrases, baseMotif: motif, shape: { activeRoles: new Set(roles), intensity: 0.5, bars: 4 * phrases.length } };
}

describe('register continuity', () => {
  it('sustains the actual Dm → G voicing into the next phrase and section, even when rendered backwards', async () => {
    const engine = new Engine2('ambient', 7);
    const piece = engine.getPiece();
    piece.key = { root: 'C', scaleType: 'major' };
    piece.voicing = voices;
    piece.sections = [section('intro', [approach, hold]), section('build', [hold])];
    // From C alone G would land at G1 with G at the bottom of both
    // upper parts. Coming from Dm gives us G2, with B under D and G.
    const chord = ['G2', 'B3', 'D4', 'G4', 'B4', 'D5', 'G5'].sort();
    for (const [s, p, at] of [[1, 0, 0], [0, 1, 0], [0, 0, 2]]) {
      const hits = onsets(await evalPattern(engine.renderAt(s, p)), at, at + 1);
      expect(hits.map((hit: any) => hit.value.note).sort()).toEqual(chord);
    }
  });

  it('forgets resting parts and recomputes after transposition and patch changes', () => {
    const score: Arrangement = { sections: [
      section('peak', [approach]), section('breakdown', [hold], ['pad']), section('groove', [hold]),
    ] };
    const key: Piece['key'] = { root: 'C', scaleType: 'major' };
    const before = () => registersBefore(score, 2, 0, key, voices);
    expect(before()).toEqual({ pad: [71, 74, 79] });
    key.root = 'D';
    expect(before().pad).not.toEqual([71, 74, 79]);
    const rooted = { ...voices, pad: { ...voices.pad!, voiceLeading: 'rooted' as const } };
    expect(registersBefore(score, 2, 0, key, rooted).pad![0] % 12).toBe(9);
  });

  it('uses the preceding Groove on later passes and the original score around edits', () => {
    const key: Piece['key'] = { root: 'C', scaleType: 'major' };
    const intro = section('intro', [hold]);
    const sections = [intro, section('build', [hold, hold])];
    const score: Arrangement = { sections };
    const before = (index: number) => registersBefore(score, 1, index, key, voices);
    expect(before(0).bass).toBe(31);
    score.priorGroove = section('groove', [approach]);
    expect(before(0).bass).toBe(43);
    score.originalSections = sections;
    score.sections = [intro, section('build', [{ ...hold, chordDegrees: [0] }, hold])];
    expect(before(1).bass).toBe(43);
  });
});
