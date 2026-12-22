/**
 * A hook is two bars of melody that belong to the listener. The composers
 * keep their band, groove and form, and write everything else around it.
 *
 * Pitches are diatonic steps from the tonic (0 = tonic, 7 = the octave in a
 * seven-note scale), so one tune survives any key, mode and mood.
 */
import type { NoteName, ScaleType } from '../types';
import { getScaleNotes, noteIndex } from '../theory/scales';
import { CHORD_INTERVALS } from './chord-intervals';
import { harmonize, chordAt } from './harmony';
import type { MoodComposer, Progression } from './mood-composer';
import { variationSeed } from './random';
import type { CadenceType, Phrase, SectionType, Tune, TuneNote, Development } from './types';

/** Two bars of sixteenths. */
export const HOOK_STEPS = 32;
export const LOW_STEP = -3;
export const HIGH_STEP = 10;
const PHRASE_STEPS = 64;

export type Hook = TuneNote[];

/** One voice, in order, inside the two bars. A later note cuts an earlier one. */
export function normalizeHook(notes: readonly TuneNote[]): Hook {
  const byOnset = new Map<number, TuneNote>();
  for (const { at, len, step } of notes) {
    if (![at, len, step].every(Number.isInteger) || at < 0 || at >= HOOK_STEPS || len < 1) continue;
    byOnset.set(at, { at, len, step: Math.max(LOW_STEP, Math.min(HIGH_STEP, step)) });
  }
  const sorted = [...byOnset.values()].sort((a, b) => a.at - b.at);
  return sorted.map((note, i) => ({ ...note, len: Math.min(note.len, (sorted[i + 1]?.at ?? HOOK_STEPS) - note.at) }));
}

/** Three base-36 digits per note: onset, length, and step above the lowest. */
export function encodeHook(hook: Hook): string {
  return hook.map(({ at, len, step }) => [at, len, step - LOW_STEP].map(n => n.toString(36)).join('')).join('');
}

/** Reject anything the encoder could not have written. */
export function decodeHook(text: string): Hook | null {
  if (!/^(?:[0-9a-w]{3}){1,32}$/.test(text)) return null;
  const notes = Array.from(text.matchAll(/.../g), ([triple]) => {
    const [at, len, step] = Array.from(triple, digit => parseInt(digit, 36));
    return { at, len, step: step + LOW_STEP };
  });
  const hook = normalizeHook(notes);
  return encodeHook(hook) === text ? hook : null;
}

const mod = (n: number, m: number) => ((n % m) + m) % m;

/** Small stable random stream for arranging decisions. It never touches the
 * composer's own stream, so the drums and patches of a take stay put. */
function stream(seed: number) {
  let index = 0;
  return (): number => variationSeed(seed, ++index) / 4294967296;
}

const shift = (notes: readonly TuneNote[], steps: number, at = 0): TuneNote[] =>
  notes.map(n => ({ ...n, at: n.at + at, step: n.step + steps }));

/** The opening gesture: the first bar, or the first few notes of a slow tune. */
function headOf(hook: Hook): TuneNote[] {
  const first = hook[0].at;
  const base = first - first % 16;
  const head = hook.filter(n => n.at < base + 16);
  return head.map(n => ({ ...n, at: n.at - base, len: Math.min(n.len, base + 16 - n.at) }));
}

/** The last thing the tune says, moved to the start of a bar. */
function tailOf(hook: Hook): TuneNote[] {
  const notes = hook.slice(-Math.min(4, Math.ceil(hook.length / 2)));
  const base = notes[0].at - notes[0].at % 4;
  return notes.map(n => ({ ...n, at: n.at - base })).filter(n => n.at < 16)
    .map(n => ({ ...n, len: Math.min(n.len, 16 - n.at) }));
}

function write(kind: Development, hook: Hook, direction: number): { lead: TuneNote[]; answer: TuneNote[] } {
  const head = headOf(hook);
  const again = shift(hook, 0, HOOK_STEPS);
  switch (kind) {
    case 'statement':
    case 'return':
      return { lead: [...hook, ...again], answer: [] };
    case 'sequence':
      return { lead: [...hook, ...shift(hook, direction, HOOK_STEPS)], answer: [] };
    case 'mirror': {
      const axis = hook[0].step;
      return { lead: [...hook.map(n => ({ ...n, step: 2 * axis - n.step })), ...again], answer: [] };
    }
    case 'echo':
      // The other voice picks up the end of the line while the first one rests.
      return { lead: [...hook], answer: [...shift(tailOf(hook), 0, HOOK_STEPS), ...shift(tailOf(hook), direction, 48)] };
    case 'fragments': {
      const last = head[head.length - 1];
      return {
        lead: [...head, ...shift(head, direction, 16), ...shift(head, 2 * direction, 32),
          { at: 48, len: 12, step: last.step + direction }],
        answer: [],
      };
    }
    case 'halftime':
      return { lead: hook.map(n => ({ at: n.at * 2, len: n.len * 2, step: n.step })), answer: [] };
    case 'hint': {
      // Leave most of the phrase open. The rest of the tune arrives at Peak.
      const few = head.slice(0, 4).map(n => ({ at: n.at * 2, len: n.len * 2, step: n.step }));
      return { lead: shift(few, 0, HOOK_STEPS), answer: [] };
    }
    case 'climb': {
      // Halve the distance between entries, and rise, on the way to Peak.
      const cell = head.filter(n => n.at < 8).slice(0, 3).map(n => ({ ...n, len: Math.min(n.len, 8 - n.at) }));
      const short = cell.length ? cell : [{ ...head[0], at: 0, len: 4 }];
      return {
        lead: [...head, ...shift(head, 1, 16), ...[0, 1, 2, 3].flatMap(i => shift(short, i + 1, 32 + i * 8))],
        answer: [],
      };
    }
  }
}

const VARIATIONS: Development[] = ['statement', 'sequence', 'mirror', 'echo', 'fragments', 'halftime'];

/** Where a tune sits in the form decides how much of it is given away.
 * Every section still has a plain statement or a clear quotation. */
function development(section: SectionType, index: number, total: number, seed: number, previous?: Development): Development {
  const last = index === total - 1;
  const choose = (kinds: Development[]) => {
    const fresh = kinds.filter(kind => kind !== previous);
    return fresh[Math.floor(stream(seed)() * fresh.length)];
  };
  switch (section) {
    case 'intro': return 'hint';
    case 'build': return last ? 'climb' : choose(['hint', 'echo']);
    case 'breakdown': return index === 0 ? 'halftime' : choose(['echo', 'halftime', 'hint']);
    case 'peak':
      if (index === 0) return 'statement';
      return last ? 'return' : choose(['sequence', 'mirror', 'echo', 'fragments']);
    case 'groove':
      if (index === 0) return choose(['statement', 'echo']);
      return last ? 'return' : choose(['sequence', 'mirror', 'fragments', 'halftime', 'echo']);
  }
}

interface Harmony { degrees: number[]; qualities: Phrase['chordQualities']; barsPerChord: number }

export function chordPitches(degree: number, quality: Phrase['chordQualities'][number], scale: number[]): number[] {
  return CHORD_INTERVALS[quality].map(interval => (scale[mod(degree, scale.length)] + interval) % 12);
}

/** How well a set of chords carries a melody, from about -1 to 1. Long and
 * accented notes matter most. A held note a semitone above a chord tone is
 * the one real clash; passing notes only need to pass. */
export function melodyFit(notes: readonly TuneNote[], harmony: Harmony, scale: number[]): number {
  let score = 0;
  let total = 0;
  for (const { at, len, step } of notes) {
    const pitch = scale[mod(step, scale.length)];
    for (let bar = Math.floor(at / 16); bar <= Math.floor((at + len - 1) / 16); bar++) {
      const begin = Math.max(at, bar * 16);
      const overlap = Math.min(at + len, bar * 16 + 16) - begin;
      const struck = begin === at;
      const weight = overlap * (struck && at % 16 === 0 ? 1.7 : struck && at % 4 === 0 ? 1.35 : 1);
      const index = Math.floor(bar / harmony.barsPerChord) % harmony.degrees.length;
      const chord = chordPitches(harmony.degrees[index], harmony.qualities[index], scale);
      const tone = chord.indexOf(pitch);
      const passing = len <= 2 && at % 4 !== 0;
      const value = tone >= 0 ? [1, 1, 0.85, 0.7, 0.6][tone]
        : chord.includes((pitch + 11) % 12) ? (passing ? -0.3 : -1)
        : passing ? 0 : -0.35;
      score += weight * value;
      total += weight;
    }
  }
  return total ? score / total : 0;
}

/** Ask the mood for many of its own progressions, and for hybrids of them,
 * then keep one that carries the tune. The idiom stays the mood's. */
function reharmonize(
  composer: MoodComposer, scaleType: ScaleType, cadence: CadenceType, notes: TuneNote[], seed: number, previous?: Phrase,
): Harmony & { cadence: CadenceType } {
  const scale = getScaleNotes('C', scaleType).map(noteIndex);
  const random = stream(seed);
  const templates = new Map<string, Progression>();
  for (let i = 0; i < 32; i++) {
    const progression = composer.buildProgression(scaleType);
    templates.set(progression.degrees.join() + progression.qualities.join(), progression);
  }
  const candidates: { progression: Progression; idiom: number }[] = [];
  for (const a of templates.values()) {
    candidates.push({ progression: a, idiom: 0.08 });
    for (const b of templates.values()) {
      if (a === b || a.barsPerChord !== b.barsPerChord || a.degrees.length !== b.degrees.length) continue;
      const half = a.degrees.length >> 1;
      if (!half) continue;
      candidates.push({ idiom: 0, progression: {
        barsPerChord: a.barsPerChord,
        degrees: [...a.degrees.slice(0, half), ...b.degrees.slice(half)],
        qualities: [...a.qualities.slice(0, half), ...b.qualities.slice(half)],
      } });
    }
  }
  const before = previous && previous.chordDegrees.join() + previous.chordQualities.join();
  let best: (Harmony & { cadence: CadenceType }) | undefined;
  let bestScore = -Infinity;
  for (const { progression, idiom } of candidates) {
    // The mood wants a certain ending. Give it up only when the tune refuses.
    for (const ending of cadence === 'open' ? ['open'] as const : [cadence, 'open'] as const) {
      const harmony = harmonize(progression, scaleType, composer.name, ending, composer.tonicQuality?.());
      const still = new Set(harmony.degrees).size === 1 && progression.degrees.length > 1;
      const score = melodyFit(notes, harmony, scale) + idiom + random() * 0.1
        - (ending === cadence ? 0 : 0.22)
        - (still ? 0.2 : 0)
        - (harmony.degrees.join() + harmony.qualities.join() === before ? 0.18 : 0);
      if (score > bestScore) {
        bestScore = score;
        best = { ...harmony, cadence: ending };
      }
    }
  }
  return best!;
}

/** Move a note to the closest chord tone, or to the tonic for a full close. */
function settle(step: number, degree: number, quality: Phrase['chordQualities'][number], scale: number[], home: boolean): number {
  const chord = home ? [scale[0]] : chordPitches(degree, quality, scale);
  for (let distance = 0; distance < scale.length; distance++) {
    for (const candidate of [step - distance, step + distance]) {
      if (chord.includes(scale[mod(candidate, scale.length)])) return candidate;
    }
  }
  return step;
}

export interface Setting {
  composer: MoodComposer;
  scaleType: ScaleType;
  section: SectionType;
  index: number;
  total: number;
  cadence: CadenceType;
  seed: number;
  previous?: Phrase;
  /** The listener asked for something else here, whatever the form expects. */
  vary?: boolean;
}

/** Decide how one phrase treats the hook, and which chords it stands on. */
export function setHook(hook: Hook, setting: Setting): Pick<Phrase, 'chordDegrees' | 'chordQualities' | 'barsPerChord' | 'cadence' | 'tune'> {
  const { composer, scaleType, section, index, total, cadence, seed, previous, vary } = setting;
  const kind = vary ? VARIATIONS[variationSeed(seed, 101) % VARIATIONS.length]
    : development(section, index, total, variationSeed(seed, 101), previous?.tune?.kind);
  const pick = stream(variationSeed(seed, 102))();
  const direction = pick < 0.4 ? 1 : pick < 0.7 ? -1 : pick < 0.88 ? 2 : -2;
  // The phrase bends some notes to its chords. Never the listener's copy.
  const { lead, answer } = write(kind, hook.map(n => ({ ...n })), kind === 'climb' ? 1 : direction);
  const harmony = reharmonize(composer, scaleType, cadence, lead, variationSeed(seed, 103), previous);
  const phrase: Phrase = {
    bars: 4, barsPerChord: harmony.barsPerChord, chordDegrees: harmony.degrees, chordQualities: harmony.qualities,
    cadence: harmony.cadence, motif: { pitches: [], rhythm: [], length: 0 }, motifSlots: [],
  };
  const names = getScaleNotes('C' as NoteName, scaleType);
  const scale = names.map(noteIndex);
  const land = (notes: TuneNote[], resolve: boolean) => notes.forEach((note, i) => {
    const end = i === notes.length - 1;
    // Leave the listener's own notes alone until the phrase has to close.
    const quoted = kind === 'statement' || kind === 'return' || (kind === 'mirror' && note.at >= HOOK_STEPS)
      || ((kind === 'sequence' || kind === 'echo') && note.at < HOOK_STEPS);
    if (!end && (quoted || note.len < 6)) return;
    const { degree, quality } = chordAt(phrase, names, Math.min(3, Math.floor(note.at / 16)));
    note.step = settle(note.step, degree, quality, scale, end && resolve);
  });
  // A half-time line or a hint can stop before the cadence. Only a line that
  // reaches the last bar may claim the final chord.
  land(lead, harmony.cadence === 'closed' && lead.some(n => n.at + n.len > 48));
  land(answer, false);
  const tune: Tune = { kind, lead: fold(lead), answer: fold(answer) };
  return { chordDegrees: harmony.degrees, chordQualities: harmony.qualities, barsPerChord: harmony.barsPerChord, cadence: harmony.cadence, tune };
}

/** Sequences and mirrors can leave the register. Bring back whole octaves. */
function fold(notes: TuneNote[]): TuneNote[] {
  return notes.filter(n => n.at < PHRASE_STEPS).map(note => {
    let { step } = note;
    while (step > HIGH_STEP + 2) step -= 7;
    while (step < LOW_STEP - 2) step += 7;
    return { ...note, step, len: Math.min(note.len, PHRASE_STEPS - note.at) };
  });
}

/** Absolute pitch of a step. The register depends only on the key and the
 * instrument, so the tune never jumps an octave between two phrases. */
export function stepPitch(step: number, root: NoteName, scaleType: ScaleType, octave: number): number {
  const scale = getScaleNotes('C', scaleType).map(noteIndex);
  const base = (octave + 1) * 12;
  // Put the tonic between G below the octave and F# in it.
  const tonic = noteIndex(root) >= 7 ? base + noteIndex(root) - 12 : base + noteIndex(root);
  return tonic + Math.floor(step / scale.length) * 12 + scale[mod(step, scale.length)];
}

/** A singable two-bar starting point: mostly steps, a leap or two, a held
 * ending on a stable note, and one rhythm that comes back in bar two. */
export function inventHook(seed: number): Hook {
  const random = stream(seed);
  const pick = <T>(values: readonly T[]) => values[Math.floor(random() * values.length)];
  const cells: readonly (readonly [number, number][])[] = [
    [[0, 4], [4, 2], [6, 2], [8, 6]],
    [[0, 3], [3, 3], [6, 2], [8, 4], [12, 2]],
    [[2, 2], [4, 2], [6, 4], [10, 2], [12, 4]],
    [[0, 6], [6, 2], [8, 3], [11, 3]],
    [[0, 2], [2, 2], [4, 4], [10, 2], [12, 4]],
    [[0, 2], [3, 2], [6, 2], [8, 6]],
  ];
  const cell = pick(cells);
  const endings: readonly (readonly [number, number][])[] = [
    [[0, 4], [4, 4], [8, 7]], [[0, 3], [3, 3], [6, 8]], [[0, 2], [2, 2], [4, 9]],
  ];
  const ending = random() < 0.45 ? cell : pick(endings);
  let step = pick([0, 2, 4, 4, 7]);
  let direction = step > 3 ? -1 : 1;
  const notes: TuneNote[] = [];
  for (const [offset, rhythm] of [[0, cell], [16, ending]] as const) {
    for (const [at, len] of rhythm) {
      notes.push({ at: at + offset, len, step });
      if (random() < 0.3) direction = -direction;
      const move = random() < 0.68 ? 1 : random() < 0.75 ? 2 : 4;
      if (step + direction * move > 9 || step + direction * move < -2) direction = -direction;
      step += direction * move;
      // Recover from a leap by turning back, as most sung melodies do.
      if (move > 2) direction = -direction;
    }
  }
  const last = notes[notes.length - 1];
  last.step = [0, 2, 4, 7].reduce((a, b) => Math.abs(b - last.step) < Math.abs(a - last.step) ? b : a);
  return normalizeHook(notes);
}
