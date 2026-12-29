import { getScaleNotes, noteIndex } from '../theory/scales';
import type { Arrangement, Piece, Section, Voicing } from './types';
import { nearestOctave, pitchFromName, smoothVoicing, type Pitch } from './voice-leading';

/** Where the previous chord left each part. Bass follows the underlying
 * root line, ignoring octave pops and pickups within a bar. */
export interface Registers {
  bass?: Pitch;
  chord?: Pitch[];
  pad?: Pitch[];
}

interface Plan {
  key: Piece['key'];
  voicing: Voicing;
  priorGroove?: Section;
  before: Registers[][];
}

const plans = new WeakMap<Section[], Plan>();

/** Trace one pass in score order, independent of playback order. Keep a
 * snapshot at every phrase so scheduling and export can enter anywhere. */
function planRegisters(
  sections: Section[], key: Piece['key'], voicing: Voicing, priorGroove?: Section,
): Registers[][] {
  const scale = getScaleNotes(key.root, key.scaleType).map(noteIndex);
  const bassOct = 4 + (voicing.bass?.octaveOffset ?? 0);
  const floor = pitchFromName('C', bassOct) - 7;
  let last: Registers = {};
  function trace({ shape, phrases }: Section): Registers[] {
    for (const role of ['bass', 'chord', 'pad'] as const) {
      if (!shape.activeRoles.has(role)) delete last[role];
    }
    return phrases.map(phrase => {
      const before = { ...last };
      for (const [i, degree] of phrase.chordDegrees.entries()) {
        const pc = scale[degree % scale.length];
        if (voicing.bass && shape.activeRoles.has('bass')) {
          last.bass = nearestOctave(pc, last.bass ?? pitchFromName(key.root, bassOct), floor, floor + 18);
        }
        for (const role of ['chord', 'pad'] as const) {
          const part = voicing[role];
          if (!part || !shape.activeRoles.has(role)) continue;
          const low = pitchFromName('C', 4 + (part.octaveOffset ?? 0));
          last[role] = smoothVoicing(last[role] ?? null, pc, phrase.chordQualities[i], low, low + 24, part.voiceLeading);
        }
      }
      return before;
    });
  }
  return sections.map(section => {
    // Intro plays once. Use just the preceding Groove as a lead-in on
    // later passes so jumping hours ahead never walks the intervening score.
    if (priorGroove && section.type === 'build') {
      last = {};
      trace(priorGroove);
    }
    return trace(section);
  });
}

export function registersBefore(
  arrangement: Arrangement, sectionIdx: number, phraseIdx: number, key: Piece['key'], voicing: Voicing,
): Registers {
  // An edit must leave the *other* phrases unchanged, even after a reload.
  const sections = arrangement.originalSections ?? arrangement.sections;
  const { priorGroove } = arrangement;
  let plan = plans.get(sections);
  if (!plan || plan.key.root !== key.root || plan.key.scaleType !== key.scaleType ||
      plan.voicing !== voicing || plan.priorGroove !== priorGroove) {
    plan = { key: { ...key }, voicing, priorGroove, before: planRegisters(sections, key, voicing, priorGroove) };
    plans.set(sections, plan);
  }
  return plan.before[sectionIdx][phraseIdx];
}
