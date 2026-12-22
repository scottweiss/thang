/**
 * Performer — turns a Phrase + Voicing + Key into one self-contained Strudel
 * `stack(...)` pattern that loops as one full phrase (4 bars).
 *
 * Adds three musicality layers on top of raw rendering:
 *   - Voice leading: chord upper voices choose octaves & inversions to
 *     minimise total semitone movement bar-to-bar (smoothVoicing). Lead
 *     octaves anchor to the previous bar's last note (nearestOctave).
 *   - Dynamics: each Instrument is run through applyDynamics() with the
 *     section's intensity + per-phrase envelope. Gain, attack, lpf, room
 *     all track the section arc.
 *   - Drum fills: drums render bar-by-bar; the final bar of the section's
 *     last phrase swaps to the mood's fill pattern. Each section now lands.
 */

import type { Voice } from '@strudel/web';
import type { NoteName, ScaleType, ChordQuality } from '../types';
import { getScaleNotes, noteIndex, noteFromIndex } from '../theory/scales';
import type {
  Phrase, Voicing, Instrument, Motif, PulseVoicing, PulsePattern,
  SectionType, Role, Swing, TuneNote,
} from './types';
import { chordAt } from './harmony';
import { stepPitch } from './hook';
import { CHORD_INTERVALS } from './chord-intervals';
import {
  smoothVoicing, nearestOctave, pitchFromName, nameFromPitch,
  type Pitch,
} from './voice-leading';
import { applyDynamics, phraseEnvelope } from './dynamics';
import { accentBar, DEFAULT_ACCENT, stepWeight } from './accent';

/** Shared effects orbits: one reverb/delay for all pitched voices, dry-ish drums. */
export const ORBIT_SPACE = 1;
export const ORBIT_DRUMS = 2;

/** Clamp to GM soundfont safe range (2-6) */
function clampOctave(n: number): number {
  return Math.max(2, Math.min(6, n));
}

/** Decorate a note/silence pattern with instrument params. */
export function decorate(pattern: string, inst: Instrument, orbit: number, gainPattern?: string): string {
  const parts: string[] = [pattern];
  parts.push(`.sound("${inst.sound}")`);
  if (inst.attack  !== undefined) parts.push(`.attack(${inst.attack})`);
  if (inst.decay   !== undefined) parts.push(`.decay(${inst.decay})`);
  if (inst.sustain !== undefined) parts.push(`.sustain(${inst.sustain})`);
  if (inst.release !== undefined) parts.push(`.release(${inst.release})`);
  if (inst.fmIndex !== undefined) parts.push(`.fm(${inst.fmIndex})`);
  if (inst.fmH     !== undefined) parts.push(`.fmh(${inst.fmH})`);
  if (inst.fmEnv   !== undefined) parts.push(`.fmenv('${inst.fmEnv}')`);
  if (inst.fmDecay !== undefined) parts.push(`.fmdecay(${inst.fmDecay})`);
  if (inst.unison  !== undefined) parts.push(`.unison(${inst.unison})`);
  if (inst.spread  !== undefined) parts.push(`.spread(${inst.spread})`);
  if (inst.detune  !== undefined) parts.push(`.detune(${inst.detune})`);
  if (inst.lpf     !== undefined) parts.push(`.lpf(${Math.round(inst.lpf)})`);
  if (inst.lpenv   !== undefined) parts.push(`.lpenv(${inst.lpenv})`);
  if (inst.lpattack  !== undefined) parts.push(`.lpattack(${inst.lpattack})`);
  if (inst.lpdecay   !== undefined) parts.push(`.lpdecay(${inst.lpdecay})`);
  if (inst.lpsustain !== undefined) parts.push(`.lpsustain(${inst.lpsustain})`);
  if (inst.vib     !== undefined) parts.push(`.vib(${inst.vib})`);
  if (inst.vibmod  !== undefined) parts.push(`.vibmod(${inst.vibmod})`);
  if (inst.distort !== undefined) parts.push(`.distort(${inst.distort})`);
  if (inst.phaser  !== undefined) parts.push(`.phaser(${inst.phaser})`);
  if (inst.room    !== undefined) parts.push(`.room(${inst.room.toFixed(3)})`, `.roomsize(3)`);
  if (inst.delay   !== undefined) parts.push(`.delay(${inst.delay.toFixed(3)})`, `.delaysync(0.1875)`, `.delayfeedback(0.38)`);
  parts.push(gainPattern !== undefined ? `.gain(${gainPattern})` : `.gain(${inst.gain.toFixed(3)})`);
  if (inst.pan     !== undefined) parts.push(`.pan(${inst.pan})`);
  if (inst.nudge   !== undefined) parts.push(`.nudge(${inst.nudge})`);
  parts.push(`.orbit(${orbit})`);
  return parts.join('\n  ');
}

/** The same patch as plain control values, for a note played by hand. It
 * must agree with `decorate`, which the performer tests compare. */
export function voiceOf(inst: Instrument, midi: number, orbit = ORBIT_SPACE): Voice {
  const { sound, fmIndex, fmH, fmEnv, fmDecay, lpf, phaser, room, delay } = inst;
  const { attack, decay, sustain, release, unison, spread, detune, lpenv, lpattack, lpdecay, lpsustain, vib, vibmod, distort, gain, pan } = inst;
  const controls = {
    attack, decay, sustain, release, fmi: fmIndex, fmh: fmH, fmenv: fmEnv, fmdecay: fmDecay, unison, spread, detune,
    cutoff: lpf, lpenv, lpattack, lpdecay, lpsustain, vib, vibmod, distort, phaserrate: phaser, gain, pan,
    room, ...(room !== undefined && { roomsize: 3 }),
    delay, ...(delay !== undefined && { delaysync: 0.1875, delayfeedback: 0.38 }),
  };
  const defined = Object.fromEntries(Object.entries(controls).filter(([, value]) => value !== undefined));
  return { ...defined, s: sound, note: midi, orbit, duration: 0 };
}

/**
 * Most voices stay byte-identical across phrases within a section so
 * Strudel's per-phrase re-eval doesn't audibly restart a steady groove.
 * Only the lead modulates with phraseEnv (because motif development
 * legitimately changes its string each phrase).
 */
const STABLE_PHRASE_ENV = 0.5;

/** Render the bass: chord root per bar, whole-note feel */
function renderBass(
  phrase: Phrase,
  scaleNotes: NoteName[],
  inst: Instrument,
  orbit: number,
  intensity: number,
  groove?: Instrument['groove'],
): string {
  const dynInst = applyDynamics(inst, intensity, STABLE_PHRASE_ENV, 'bass');
  const baseOct = 4 + (inst.octaveOffset ?? 0);
  const low = pitchFromName('C', baseOct) - 7;
  let previous = pitchFromName(scaleNotes[0], baseOct);
  const notes: string[] = [];
  for (let bar = 0; bar < phrase.bars; bar++) {
    const { root, quality } = chordAt(phrase, scaleNotes, bar);
    const pc = noteIndex(root);
    // Keep the bass in its own register. A G -> F descent must not jump
    // up ten semitones just because F is below the tonic.
    const pitch = nearestOctave(pc, previous, low, low + 18);
    previous = pitch;
    const note = nameFromPitch(pitch);
    const fifth = nameFromPitch(pitch + CHORD_INTERVALS[quality][2]);
    const octave = nameFromPitch(pitch + 12);
    if (groove === 'hold') {
      if (bar % phrase.barsPerChord === 0) notes.push(note);
    } else if (groove === 'offbeat') {
      notes.push(`[~ ${note} ~ ${note} ~ ${note} ~ ${bar % 2 ? fifth : note}]`);
    } else if (groove === 'octaves') {
      notes.push(`[${note} ${octave} ~ ${note} ${fifth} ${octave} ${note} ~]`);
    } else if (groove === 'broken') {
      notes.push(`[${note}@3 ~ ${fifth} ${note}@2 ~]`);
    } else if (groove === 'walk') {
      const next = chordAt(phrase, scaleNotes, (bar + 1) % phrase.bars);
      const approachPc = noteIndex(scaleNotes[(next.degree + scaleNotes.length - 1) % scaleNotes.length]);
      const approach = nameFromPitch(nearestOctave(approachPc, pitch, low, low + 18));
      notes.push(bar % 2 ? `[${note}@2 ${fifth} ${approach}]` : `[${note}@3 ~ ${fifth}@2 ${note} ~]`);
    } else if (groove === 'pickup' && bar % 2) {
      notes.push(`[${note}@5 ~ ${fifth} ${note}]`);
    } else {
      notes.push(note);
    }
  }
  return decorate(`note("${notes.join(' ')}").slow(${phrase.bars})`, dynInst, orbit);
}

/**
 * Render the chord comping: triad/tetrad per bar, with voice leading from
 * one bar to the next. The first bar uses a close-position voicing centred
 * in the chord-instrument's register window; subsequent bars choose the
 * inversion/octave of the next chord that minimises total semitone motion
 * from the previous voicing.
 */
function renderChord(
  phrase: Phrase,
  scaleNotes: NoteName[],
  inst: Instrument,
  orbit: number,
  intensity: number,
  _phraseEnv: number,
  role: Role = 'chord',
): string {
  const dynInst = applyDynamics(inst, intensity, STABLE_PHRASE_ENV, role);
  const baseOct = 4 + (inst.octaveOffset ?? 0);
  // 2-octave register window for upper-voice movement
  const low: Pitch = pitchFromName('C', baseOct);
  const high: Pitch = low + 24;

  const chordStrs: string[] = [];
  let prevVoicing: Pitch[] | null = null;
  for (let bar = 0; bar < phrase.bars; bar++) {
    const { quality, root: rootNote } = chordAt(phrase, scaleNotes, bar);
    const rootPc = noteIndex(rootNote);

    const voicing = smoothVoicing(prevVoicing, rootPc, quality, low, high, inst.voiceLeading ?? 'free');
    prevVoicing = voicing;

    const noteNames = voicing.map(p =>
      `${noteFromIndex(((p % 12) + 12) % 12)}${clampOctave(Math.floor(p / 12) - 1)}`,
    );
    const chord = `[${noteNames.join(',')}]`;
    const [bottom, middle, top] = noteNames;
    switch (inst.groove) {
      case 'stabs':
        chordStrs.push(`[~ ${chord} ~ ~ ~ ${chord} ${chord} ~]`);
        break;
      case 'roll':
        chordStrs.push(bar % 2
          ? `[${bottom} ${middle} ${top} ${middle} [${bottom},${top}]@2 ${middle}@2]`
          : `[${bottom} ${middle} ${top}@2 ${bottom} ${top} ${middle}@2]`);
        break;
      case 'chop':
        chordStrs.push(bar % 2 ? `[${chord}@2 ~ ${chord} ~ ~ ${chord} ~]` : `[${chord}@3 ~ ~ ${chord}@2 ~]`);
        break;
      case 'hold':
        if (bar % phrase.barsPerChord === 0) chordStrs.push(chord);
        break;
      default:
        chordStrs.push(chord);
    }
  }
  return decorate(`note("${chordStrs.join(' ')}").slow(${phrase.bars})`, dynInst, orbit);
}

/**
 * Fit the whole motif to a register as a unit. Moving just the first note
 * to the nearest octave used to turn the second note into a huge leap.
 * Weighted mini-notation preserves each note's gate and any trailing rest.
 */
function motifToBar(
  motif: Motif, root: NoteName, quality: ChordQuality, octave: number, previous: Pitch | null,
  resolve: boolean,
): { steps: string; last: Pitch | null } {
  const intervals = CHORD_INTERVALS[quality];
  const count = intervals.length;
  const offsets = motif.pitches.map(index =>
    intervals[((index % count) + count) % count] + 12 * Math.floor(index / count));
  const base = pitchFromName(root, octave);
  const min = pitchFromName('C', octave) - 5;
  const max = Math.min(pitchFromName('B', octave + 1), 95);
  const low = min - Math.min(...offsets);
  const high = max - Math.max(...offsets);
  const start = nearestOctave(noteIndex(root), previous === null ? base : previous - offsets[0], low, high);
  const tokens: string[] = [];
  let last: Pitch | null = null;
  let cursor = 0;
  for (const [i, offset] of offsets.entries()) {
    if (cursor >= 16) break;
    const steps = Math.min(16 - cursor, Math.max(1, Math.round(motif.rhythm[i] * 4)));
    const pitch = start + offset;
    last = resolve && (i === offsets.length - 1 || cursor + steps === 16)
      ? nearestOctave(noteIndex(root), last ?? pitch, min, max)
      : pitch;
    tokens.push(nameFromPitch(last) + (steps > 1 ? `@${steps}` : ''));
    cursor += steps;
  }
  if (cursor < 16) tokens.push(cursor === 15 ? '~' : `~@${16 - cursor}`);
  return { steps: tokens.join(' '), last };
}

function renderMelody(
  phrase: Phrase, scaleNotes: NoteName[], inst: Instrument, intensity: number, phraseEnv: number,
  role: 'lead' | 'arp', motif: Motif,
): string {
  const dyn = applyDynamics(inst, intensity, role === 'lead' ? phraseEnv : STABLE_PHRASE_ENV, role);
  const depth = inst.accent ?? DEFAULT_ACCENT[role] ?? 0;
  const notes: string[] = [];
  const gains: string[] = [];
  let anchor: Pitch | null = null;
  for (let bar = 0; bar < phrase.bars; bar++) {
    const resolve = role === 'lead' && bar === phrase.bars - 1 && phrase.cadence === 'closed';
    if (role === 'lead' && !phrase.motifSlots[bar] && !resolve) {
      notes.push('~');
      gains.push('~');
      continue;
    }
    const { root, quality } = chordAt(phrase, scaleNotes, bar);
    let cell = resolve && !phrase.motifSlots[bar] ? { pitches: [0], rhythm: [2], length: 2 } : motif;
    if (role === 'arp' && bar === phrase.bars - 1 && motif.pitches.length >= 4) {
      const turn = ((phrase.detail ?? 0) >>> 8) % 4;
      const pitches = [...motif.pitches];
      // Let the arp breathe before a cadence, or turn back on itself on
      // the last beat. Keep the original attack pattern in the first bars.
      if (turn === 1) pitches.splice(-2, 2, pitches.at(-1)!, pitches.at(-2)!);
      if (turn === 2 && phrase.cadence !== 'open') pitches.pop();
      if (turn === 3) pitches[pitches.length - 1] = 0;
      cell = { ...motif, pitches };
    }
    const { steps, last } = motifToBar(cell, root, quality, 4 + (inst.octaveOffset ?? 0), anchor, resolve);
    notes.push(`[${steps}]`);
    gains.push(`[${accentBar(steps, dyn.gain, depth)}]`);
    anchor = last ?? anchor;
  }
  return decorate(`note("${notes.join(' ')}").slow(${phrase.bars})`, dyn, ORBIT_SPACE,
    `"${gains.join(' ')}".slow(${phrase.bars})`);
}

function weighted(note: string, steps: number): string {
  return steps === 1 ? note : `${note}@${steps}`;
}

/** Each mood writes a few possible replies to the lead. The chosen phrase
 * determines the rhythm. A patch edit changes only the timbre. */
function renderColor(phrase: Phrase, scaleNotes: NoteName[], inst: Instrument, intensity: number): string {
  const dyn = applyDynamics(inst, intensity, STABLE_PHRASE_ENV, 'color');
  const low = pitchFromName('C', 4 + (inst.octaveOffset ?? 0)) - 3;
  const replies = inst.responses ?? [[[24, 4, 1], [56, 4, 1]]];
  const reply = replies[(phrase.detail ?? 0) % replies.length];
  const notes: string[] = [];
  const gains: string[] = [];
  let previous: Pitch | null = null;
  for (let bar = 0; bar < phrase.bars; bar++) {
    const { root, quality } = chordAt(phrase, scaleNotes, bar);
    const intervals = CHORD_INTERVALS[quality];
    const steps: string[] = [];
    let cursor = bar * 16;
    for (const [onset, length, tone] of reply) {
      if (Math.floor(onset / 16) !== bar) continue;
      if (cursor < onset) steps.push(weighted('~', onset - cursor));
      const pc = (noteIndex(root) + intervals[tone % intervals.length]) % 12;
      previous = nearestOctave(pc, previous, low, low + 18);
      steps.push(weighted(nameFromPitch(previous), length));
      cursor = onset + length;
    }
    const rest = (bar + 1) * 16 - cursor;
    if (rest > 0) steps.push(weighted('~', rest));
    notes.push(`[${steps.join(' ')}]`);
    gains.push(`[${accentBar(steps.join(' '), dyn.gain, 0.55)}]`);
  }
  return decorate(`note("${notes.join(' ')}").slow(${phrase.bars})`, dyn, ORBIT_SPACE,
    `"${gains.join(' ')}".slow(${phrase.bars})`);
}

/** Minor-key dominants raise the leading tone. Bend a scale note to a chord
 * tone right beside it when the chord has stepped outside the scale. */
export function inflect(pitch: Pitch, phrase: Phrase, scaleNotes: NoteName[], at: number): Pitch {
  const { root, quality } = chordAt(phrase, scaleNotes, Math.min(phrase.bars - 1, Math.floor(at / 16)));
  const chord = CHORD_INTERVALS[quality].map(interval => (noteIndex(root) + interval) % 12);
  const scale = scaleNotes.map(noteIndex);
  const outside = (delta: number) => {
    const pc = (((pitch + delta) % 12) + 12) % 12;
    return chord.includes(pc) && !scale.includes(pc);
  };
  if (chord.includes(pitch % 12)) return pitch;
  return outside(1) ? pitch + 1 : outside(-1) ? pitch - 1 : pitch;
}

/** The listener's melody. Write all four bars as one sequence so a note can
 * be held across a bar line, as it was sung. */
function renderTune(
  phrase: Phrase, tune: TuneNote[], key: { root: NoteName; scaleType: ScaleType }, inst: Instrument,
  intensity: number, phraseEnv: number, role: 'lead' | 'color', featured: boolean,
): string {
  if (!tune.length) return '';
  const scaleNotes = getScaleNotes(key.root, key.scaleType);
  const base = applyDynamics(inst, intensity, role === 'lead' ? phraseEnv : STABLE_PHRASE_ENV, role);
  // Detail voices are mixed as ornaments. Bring one forward for a whole tune.
  const dyn = role === 'color' && featured ? { ...base, gain: Math.min(0.2, base.gain * 1.7) } : base;
  const depth = inst.accent ?? DEFAULT_ACCENT.lead ?? 0;
  const octave = 4 + (inst.octaveOffset ?? 0);
  const notes: string[] = [];
  const gains: string[] = [];
  let cursor = 0;
  const rest = (until: number) => {
    if (until <= cursor) return;
    notes.push(weighted('~', until - cursor));
    gains.push(weighted('~', until - cursor));
  };
  for (const { at, len, step } of tune) {
    rest(at);
    let pitch = inflect(stepPitch(step, key.root, key.scaleType, octave), phrase, scaleNotes, at);
    while (pitch > 95) pitch -= 12;
    notes.push(weighted(nameFromPitch(pitch), len));
    gains.push(weighted((dyn.gain * (1 - depth * (1 - stepWeight(at)))).toFixed(3), len));
    cursor = at + len;
  }
  rest(phrase.bars * 16);
  return decorate(`note("${notes.join(' ')}").slow(${phrase.bars})`, dyn, ORBIT_SPACE,
    `"${gains.join(' ')}".slow(${phrase.bars})`);
}

/**
 * Default arp pattern when a mood enables an arp instrument but doesn't
 * supply its own buildArp(). 16 sixteenth-note steps cycling through
 * chord-tone indices 0-1-2-1 (root-third-fifth-third) — the canonical
 * "trance arp" cascade. Pitches auto-conform to whatever chord is sounding.
 */
const DEFAULT_ARP: Motif = (() => {
  const cycle = [0, 1, 2, 1];
  const pitches = Array(16).fill(0).map((_, i) => cycle[i % cycle.length]);
  return { pitches, rhythm: pitches.map(() => 0.25), length: 4 };
})();

/** Group each bar before concatenating it. A double-time fill still gets
 * one bar, and cannot steal time from the backbeat in the previous three. */
function decorateDrum(
  patterns: string[],
  inst: Instrument,
  orbit: number,
  depth: number,
): string {
  const steps = patterns.map(bar => `[${bar}]`).join(' ');
  const gains = patterns.map(bar => `[${accentBar(bar, inst.gain, depth)}]`).join(' ');
  const parts: string[] = [`sound("${steps}").slow(${patterns.length})`];
  if (inst.attack  !== undefined) parts.push(`.attack(${inst.attack})`);
  if (inst.decay   !== undefined) parts.push(`.decay(${inst.decay})`);
  if (inst.release !== undefined) parts.push(`.release(${inst.release})`);
  if (inst.lpf     !== undefined) parts.push(`.lpf(${Math.round(inst.lpf)})`);
  if (inst.room    !== undefined) parts.push(`.room(${inst.room.toFixed(3)})`, `.roomsize(3)`);
  if (inst.bank    !== undefined) parts.push(`.bank("${inst.bank}")`);
  if (inst.duck    !== undefined) parts.push(`.duckorbit(${ORBIT_SPACE})`, `.duckattack(0.12)`, `.duckdepth(${inst.duck})`);
  if (inst.nudge   !== undefined) parts.push(`.nudge(${inst.nudge})`);
  parts.push(`.gain("${gains}".slow(${patterns.length}))`);
  if (inst.pan     !== undefined) parts.push(`.pan(${inst.pan})`);
  parts.push(`.orbit(${orbit})`);
  return parts.join('\n  ');
}

/**
 * Render the pulse (drums) as bar-by-bar concatenated patterns. Most bars
 * use the baseline; the very last bar of the section's final phrase swaps
 * to the mood's fill (if defined). The whole multi-bar pattern is wrapped
 * with .slow(phrase.bars) so the fill lands on the correct cycle.
 */
function renderPulse(
  phrase: Phrase,
  pulse: PulsePattern,
  voicing: PulseVoicing,
  isLastPhraseInSection: boolean,
  intensity: number,
): { code: string } {
  const layers: string[] = [];
  const bars = phrase.bars;
  const voiceNames: (keyof PulseVoicing)[] = ['kick', 'snare', 'hat', 'perc'];

  for (const v of voiceNames) {
    const baseline = pulse.baseline[v];
    const fillStr = pulse.fill?.[v];
    const inst = voicing[v];
    if (!inst || (!baseline && !(isLastPhraseInSection && fillStr))) continue;

    // Drums use a fixed phrase envelope (0.5 = neutral) so within-section
    // phrase changes don't churn the drum string. Only the section's
    // intensity drives drum loudness/brightness.
    const dynInst = applyDynamics(inst, intensity, 0.5, 'pulse');

    const barStrs: string[] = [];
    for (let bar = 0; bar < bars; bar++) {
      const isFinalBar = bar === bars - 1;
      const useFill = isLastPhraseInSection && isFinalBar && pulse.fill !== undefined;
      const step = useFill ? (fillStr ?? baseline) : bar === 2 ? (pulse.answer?.[v] ?? baseline) : baseline;
      barStrs.push(step ?? '~');
    }

    const depth = inst.accent ?? (v === 'hat' ? 0.90 : v === 'kick' ? 0.22 : 0.55);
    layers.push(decorateDrum(barStrs, dynInst, ORBIT_DRUMS, depth));
    if (inst.layer) {
      const layer = inst.layer;
      const doubled = barStrs.map(bar => bar.split(' ').map(hit => hit === inst.sound ? layer.sound : '~').join(' '));
      layers.push(decorateDrum(doubled, { ...dynInst, ...layer, duck: undefined }, ORBIT_DRUMS, depth));
    }
  }

  if (layers.length === 0) return { code: '' };
  if (layers.length === 1) return { code: layers[0] };
  return {
    code: `stack(\n${layers.join(',\n')}\n)`,
  };
}

/** Performer-level context — what the engine tells the performer. */
export interface PerformerContext {
  sectionType: SectionType;
  sectionIntensity: number;
  phraseIdx: number;
  phrasesInSection: number;
  isLastPhraseInSection: boolean;
  /** Optional mood-specific arp motif; if undefined the performer uses DEFAULT_ARP */
  arpMotif?: Motif;
  /** Optional swing feel applied to the whole stack */
  swing?: Swing;
}

/**
 * Main entry: convert a Phrase into a single stack() Strudel pattern.
 *
 * The pattern loops once per phrase (4 bars). When the engine wants a new
 * phrase, it calls this again with the new Phrase and re-evaluates Strudel.
 */
export function renderPhrase(
  phrase: Phrase,
  keyRoot: NoteName,
  scaleType: ScaleType,
  voicing: Voicing,
  ctx: PerformerContext,
): string {
  const scaleNotes = getScaleNotes(keyRoot, scaleType);
  const phraseEnv = phraseEnvelope(ctx.phraseIdx, ctx.phrasesInSection, ctx.sectionType);
  const intensity = ctx.sectionIntensity;
  const layers: string[] = [];
  const add = (role: Role, pattern: string) => {
    if (pattern) layers.push(`${pattern}.tag('${role}')`);
  };
  if (voicing.bass) add('bass', renderBass(phrase, scaleNotes, voicing.bass, ORBIT_SPACE, intensity,
    phrase.pulse || voicing.bass.groove === 'hold' ? voicing.bass.groove : undefined));
  if (voicing.pad) add('pad', renderChord(phrase, scaleNotes, voicing.pad, ORBIT_SPACE, intensity, phraseEnv, 'pad'));
  if (voicing.chord) add('chord', renderChord(phrase, scaleNotes, voicing.chord, ORBIT_SPACE, intensity, phraseEnv));
  if (voicing.arp) add('arp', renderMelody(phrase, scaleNotes, voicing.arp, intensity, phraseEnv, 'arp', ctx.arpMotif ?? DEFAULT_ARP));
  if (phrase.tune) {
    const { lead, answer } = phrase.tune;
    const key = { root: keyRoot, scaleType };
    if (voicing.lead) add('lead', renderTune(phrase, lead, key, voicing.lead, intensity, phraseEnv, 'lead', true));
    if (voicing.color) add('color', renderTune(phrase, voicing.lead ? answer : [...lead, ...answer],
      key, voicing.color, intensity, phraseEnv, 'color', !voicing.lead));
  } else {
    if (voicing.lead) add('lead', renderMelody(phrase, scaleNotes, voicing.lead, intensity, phraseEnv, 'lead', phrase.motif));
    if (voicing.color) add('color', renderColor(phrase, scaleNotes, voicing.color, intensity));
  }
  if (voicing.pulse && phrase.pulse) {
    add('pulse', renderPulse(phrase, phrase.pulse, voicing.pulse, ctx.isLastPhraseInSection, intensity).code);
  }
  if (layers.length === 0) return 'silence';
  const body = layers.length === 1 ? layers[0] : `stack(\n${layers.join(',\n')}\n)`;
  return ctx.swing?.amount ? `${body}.swingBy(${ctx.swing.amount}, ${ctx.swing.slicesPerBar})` : body;
}
