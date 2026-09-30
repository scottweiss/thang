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

import type { NoteName, ScaleType, ChordQuality } from '../types';
import { getScaleNotes, noteIndex, noteFromIndex } from '../theory/scales';
import type {
  Phrase, Voicing, Instrument, Motif, PulseVoicing, PulsePattern,
  SectionType, Role, Swing,
} from './types';
import { CHORD_INTERVALS } from './chord-intervals';
import {
  smoothVoicing, nearestOctave, pitchFromName, nameFromPitch,
  type Pitch,
} from './voice-leading';
import { applyDynamics, phraseEnvelope } from './dynamics';
import { accentBar, DEFAULT_ACCENT } from './accent';

/** Shared effects orbits: one reverb/delay for all pitched voices, dry-ish drums. */
export const ORBIT_SPACE = 1;
export const ORBIT_DRUMS = 2;

/** Clamp to GM soundfont safe range (2-6) */
function clampOctave(n: number): number {
  return Math.max(2, Math.min(6, n));
}

/** Decorate a note/silence pattern with instrument params. */
function decorate(pattern: string, inst: Instrument, orbit: number, gainPattern?: string): string {
  const parts: string[] = [pattern];
  parts.push(`.sound("${inst.sound}")`);
  if (inst.attack  !== undefined) parts.push(`.attack(${inst.attack})`);
  if (inst.decay   !== undefined) parts.push(`.decay(${inst.decay})`);
  if (inst.sustain !== undefined) parts.push(`.sustain(${inst.sustain})`);
  if (inst.release !== undefined) parts.push(`.release(${inst.release})`);
  if (inst.fmIndex !== undefined) parts.push(`.fm(${inst.fmIndex})`);
  if (inst.fmH     !== undefined) parts.push(`.fmh(${inst.fmH})`);
  if (inst.fmEnv   !== undefined) parts.push(`.fmenv(${inst.fmEnv})`);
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
  _phraseEnv: number,
): string {
  const dynInst = applyDynamics(inst, intensity, STABLE_PHRASE_ENV, 'bass');
  const baseOct = 4 + (inst.octaveOffset ?? 0);
  const noteNames: string[] = [];
  for (let bar = 0; bar < phrase.bars; bar++) {
    const chordIdx = Math.floor(bar / phrase.barsPerChord);
    const degree = phrase.chordDegrees[chordIdx % phrase.chordDegrees.length];
    const rootNote = scaleNotes[degree % scaleNotes.length];
    const rootIdx = noteIndex(scaleNotes[0]);
    const noteIdx = noteIndex(rootNote);
    const octBump = noteIdx < rootIdx ? 1 : 0;
    noteNames.push(`${rootNote}${clampOctave(baseOct + octBump)}`);
  }
  return decorate(`note("${noteNames.join(' ')}").slow(${phrase.bars})`, dynInst, orbit);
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
  const low: Pitch  = pitchFromName(scaleNotes[0], baseOct);
  const high: Pitch = low + 24;

  const chordStrs: string[] = [];
  let prevVoicing: Pitch[] | null = null;
  for (let bar = 0; bar < phrase.bars; bar++) {
    const chordIdx = Math.floor(bar / phrase.barsPerChord);
    const degree = phrase.chordDegrees[chordIdx % phrase.chordDegrees.length];
    const quality = phrase.chordQualities[chordIdx % phrase.chordQualities.length];
    const rootNote = scaleNotes[degree % scaleNotes.length];
    const rootPc = noteIndex(rootNote);

    const voicing = smoothVoicing(prevVoicing, rootPc, quality, low, high, inst.voiceLeading ?? 'free');
    prevVoicing = voicing;

    const noteNames = voicing.map(p =>
      `${noteFromIndex(((p % 12) + 12) % 12)}${clampOctave(Math.floor(p / 12) - 1)}`,
    );
    chordStrs.push(noteNames.length > 1 ? `[${noteNames.join(',')}]` : noteNames[0]);
  }
  return decorate(`note("${chordStrs.join(' ')}").slow(${phrase.bars})`, dynInst, orbit);
}

/**
 * Convert one bar's worth of motif into a 16-step pattern. Pitch indices
 * are chord-tone indices (0=root, 1=3rd, 2=5th, 3=7th, ...). The first
 * note of each bar can be octave-anchored to the previous bar's last note
 * via `anchorPitch`; subsequent within-bar notes follow the motif's
 * natural chord-tone-index octave wrap.
 *
 * Returns the step pattern AND the absolute MIDI pitch of the last note
 * placed (so the next bar can anchor to it). Returns null lastPitch if
 * no notes were placed.
 */
function motifToBar(
  motif: Motif,
  chordRoot: NoteName,
  chordQuality: ChordQuality,
  baseOctave: number,
  anchorPitch: Pitch | null,
): { stepStr: string; lastPitch: Pitch | null } {
  const steps = Array(16).fill('~');
  const intervals = CHORD_INTERVALS[chordQuality];
  const chordSize = intervals.length;
  const chordRootPc = noteIndex(chordRoot);
  let stepCursor = 0;
  let lastPitch: Pitch | null = null;

  for (let i = 0; i < motif.pitches.length; i++) {
    const pitch = motif.pitches[i];
    const beatDur = motif.rhythm[i];
    const stepCount = Math.max(1, Math.round(beatDur * 4));
    if (stepCursor >= 16) break;

    const octShift = Math.floor(pitch / chordSize);
    const idx = ((pitch % chordSize) + chordSize) % chordSize;
    const interval = intervals[idx];
    const pc = ((chordRootPc + interval) % 12 + 12) % 12;

    let abs: Pitch;
    if (i === 0 && anchorPitch !== null) {
      // Anchor first motif note to previous bar's last pitch — pick the
      // octave of `pc` nearest to `anchorPitch`. Search a 1-octave window.
      abs = nearestOctave(pc, anchorPitch, anchorPitch - 6, anchorPitch + 6);
    } else {
      // Natural placement: chord-tone-index octave-wrap from base octave.
      const naturalAbs = (baseOctave + 1) * 12 + chordRootPc + interval + octShift * 12;
      abs = naturalAbs;
    }

    const oct = clampOctave(Math.floor(abs / 12) - 1);
    const noteName = noteFromIndex(((abs % 12) + 12) % 12);
    steps[stepCursor] = `${noteName}${oct}`;
    lastPitch = (oct + 1) * 12 + ((abs % 12) + 12) % 12;
    stepCursor += stepCount;
  }
  return { stepStr: steps.join(' '), lastPitch };
}

/** Render the lead: motif statements at the phrase's motifSlots bars */
function renderLead(
  phrase: Phrase,
  scaleNotes: NoteName[],
  inst: Instrument,
  orbit: number,
  intensity: number,
  phraseEnv: number,
): string {
  const dynInst = applyDynamics(inst, intensity, phraseEnv, 'lead');
  const baseOct = 4 + (inst.octaveOffset ?? 0);
  const restBar = Array(16).fill('~').join(' ');
  const accentDepth = inst.accent ?? DEFAULT_ACCENT.lead ?? 0;
  const bars: string[] = [];
  const gainBars: string[] = [];
  let anchorPitch: Pitch | null = null;
  for (let bar = 0; bar < phrase.bars; bar++) {
    if (phrase.motifSlots[bar]) {
      const chordIdx = Math.floor(bar / phrase.barsPerChord);
      const degree = phrase.chordDegrees[chordIdx % phrase.chordDegrees.length];
      const quality = phrase.chordQualities[chordIdx % phrase.chordQualities.length];
      const chordRoot = scaleNotes[degree % scaleNotes.length];
      const { stepStr, lastPitch } = motifToBar(
        phrase.motif, chordRoot, quality, baseOct, anchorPitch,
      );
      bars.push(`[${stepStr}]`);
      gainBars.push(`[${accentBar(stepStr, dynInst.gain, accentDepth)}]`);
      if (lastPitch !== null) anchorPitch = lastPitch;
    } else {
      bars.push(`[${restBar}]`);
      gainBars.push(`[${restBar}]`);
    }
  }
  return decorate(
    `note("${bars.join(' ')}").slow(${phrase.bars})`,
    dynInst, orbit,
    `"${gainBars.join(' ')}".slow(${phrase.bars})`,
  );
}

/** Render the color voice: a sparse sprinkle of high chord tones. */
function renderColor(
  phrase: Phrase,
  scaleNotes: NoteName[],
  inst: Instrument,
  orbit: number,
  intensity: number,
  _phraseEnv: number,
): string {
  const dynInst = applyDynamics(inst, intensity, STABLE_PHRASE_ENV, 'color');
  const baseOct = 4 + (inst.octaveOffset ?? 0);
  const rootIdx = noteIndex(scaleNotes[0]);
  const bars: string[] = [];
  for (let bar = 0; bar < phrase.bars; bar++) {
    if (bar % 2 === 1) {
      const chordIdx = Math.floor(bar / phrase.barsPerChord);
      const degree = phrase.chordDegrees[chordIdx % phrase.chordDegrees.length];
      const thirdDegree = (degree + 2) % scaleNotes.length;
      const noteName = scaleNotes[thirdDegree];
      const noteIdx = noteIndex(noteName);
      const octBump = noteIdx < rootIdx ? 1 : 0;
      const note = `${noteName}${clampOctave(baseOct + octBump)}`;
      const steps = Array(16).fill('~');
      steps[8] = note;
      bars.push(`[${steps.join(' ')}]`);
    } else {
      bars.push(`[${Array(16).fill('~').join(' ')}]`);
    }
  }
  return decorate(`note("${bars.join(' ')}").slow(${phrase.bars})`, dynInst, orbit);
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

/**
 * Render a continuous arpeggio voice. Loops a 1-bar arp motif across each
 * bar of the phrase, each bar conformed to that bar's chord. Octave is
 * anchored across bars so the arp flows instead of jumping.
 */
function renderArp(
  phrase: Phrase,
  scaleNotes: NoteName[],
  inst: Instrument,
  orbit: number,
  intensity: number,
  arpMotif: Motif,
): string {
  const dynInst = applyDynamics(inst, intensity, STABLE_PHRASE_ENV, 'arp');
  const baseOct = 4 + (inst.octaveOffset ?? 0);
  const accentDepth = inst.accent ?? DEFAULT_ACCENT.arp ?? 0;
  const bars: string[] = [];
  const gainBars: string[] = [];
  let anchorPitch: Pitch | null = null;
  for (let bar = 0; bar < phrase.bars; bar++) {
    const chordIdx = Math.floor(bar / phrase.barsPerChord);
    const degree = phrase.chordDegrees[chordIdx % phrase.chordDegrees.length];
    const quality = phrase.chordQualities[chordIdx % phrase.chordQualities.length];
    const chordRoot = scaleNotes[degree % scaleNotes.length];
    const { stepStr, lastPitch } = motifToBar(arpMotif, chordRoot, quality, baseOct, anchorPitch);
    bars.push(`[${stepStr}]`);
    gainBars.push(`[${accentBar(stepStr, dynInst.gain, accentDepth)}]`);
    if (lastPitch !== null) anchorPitch = lastPitch;
  }
  return decorate(
    `note("${bars.join(' ')}").slow(${phrase.bars})`,
    dynInst, orbit,
    `"${gainBars.join(' ')}".slow(${phrase.bars})`,
  );
}

/** Decorate a drum sample pattern. Adds .slow(slowBars) when > 1. */
function decorateDrum(
  stepPattern: string,
  inst: Instrument,
  orbit: number,
  slowBars: number,
): string {
  const parts: string[] = [`sound("${stepPattern}")`];
  if (slowBars > 1) parts.push(`.slow(${slowBars})`);
  if (inst.attack  !== undefined) parts.push(`.attack(${inst.attack})`);
  if (inst.decay   !== undefined) parts.push(`.decay(${inst.decay})`);
  if (inst.release !== undefined) parts.push(`.release(${inst.release})`);
  if (inst.lpf     !== undefined) parts.push(`.lpf(${Math.round(inst.lpf)})`);
  if (inst.room    !== undefined) parts.push(`.room(${inst.room.toFixed(3)})`, `.roomsize(3)`);
  if (inst.bank    !== undefined) parts.push(`.bank("${inst.bank}")`);
  if (inst.duck    !== undefined) parts.push(`.duckorbit(${ORBIT_SPACE})`, `.duckattack(0.12)`, `.duckdepth(${inst.duck})`);
  if (inst.nudge   !== undefined) parts.push(`.nudge(${inst.nudge})`);
  parts.push(`.gain(${inst.gain.toFixed(3)})`);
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
  phraseEnv: number,
): { code: string } {
  const layers: string[] = [];
  const bars = phrase.bars;
  const voiceNames: (keyof PulseVoicing)[] = ['kick', 'snare', 'hat', 'perc'];

  for (const v of voiceNames) {
    const baseline = pulse.baseline[v];
    const fillStr = pulse.fill?.[v];
    const inst = voicing[v];
    if (!baseline || !inst) continue;

    // Drums use a fixed phrase envelope (0.5 = neutral) so within-section
    // phrase changes don't churn the drum string. Only the section's
    // intensity drives drum loudness/brightness.
    const dynInst = applyDynamics(inst, intensity, 0.5, 'pulse');

    const barStrs: string[] = [];
    for (let bar = 0; bar < bars; bar++) {
      const isFinalBar = bar === bars - 1;
      const useFill = isLastPhraseInSection && isFinalBar && pulse.fill !== undefined;
      barStrs.push(useFill ? (fillStr ?? baseline) : baseline);
    }

    const fullPattern = barStrs.join(' ');
    layers.push(decorateDrum(fullPattern, dynInst, ORBIT_DRUMS, bars));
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
  if (voicing.bass)  { layers.push(renderBass( phrase, scaleNotes, voicing.bass,  ORBIT_SPACE, intensity, phraseEnv)); }
  if (voicing.pad)   { layers.push(renderChord(phrase, scaleNotes, voicing.pad,   ORBIT_SPACE, intensity, phraseEnv, 'pad')); }
  if (voicing.chord) { layers.push(renderChord(phrase, scaleNotes, voicing.chord, ORBIT_SPACE, intensity, phraseEnv)); }
  if (voicing.arp)   { layers.push(renderArp(  phrase, scaleNotes, voicing.arp,   ORBIT_SPACE, intensity, ctx.arpMotif ?? DEFAULT_ARP)); }
  if (voicing.lead)  { layers.push(renderLead( phrase, scaleNotes, voicing.lead,  ORBIT_SPACE, intensity, phraseEnv)); }
  if (voicing.color) { layers.push(renderColor(phrase, scaleNotes, voicing.color, ORBIT_SPACE, intensity, phraseEnv)); }
  if (voicing.pulse && phrase.pulse) {
    const { code } = renderPulse(
      phrase, phrase.pulse, voicing.pulse,
      ctx.isLastPhraseInSection, intensity, phraseEnv,
    );
    if (code) layers.push(code);
  }
  if (layers.length === 0) return 'silence';
  const body = layers.length === 1 ? layers[0] : `stack(\n${layers.join(',\n')}\n)`;
  return ctx.swing ? `${body}.swingBy(${ctx.swing.amount}, ${ctx.swing.slicesPerBar})` : body;
}
