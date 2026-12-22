/** From a wobbly voice to notes in a key and on a beat. */
import type { NoteName, ScaleType } from '../types';
import { HIGH_STEP, HOOK_STEPS, LOW_STEP, normalizeHook, type Hook } from '../engine2/hook';
import { getScaleNotes, noteIndex } from '../theory/scales';
import type { Frame } from './pitch';

export interface SungNote {
  start: number;
  end: number;
  midi: number;
}

const HOP = 0.01;
/** A typical timing error for someone humming without a click, in seconds. */
const SLIP = 0.018;
const ROOTS: NoteName[] = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];

/** Quiet frames and breath never count as pitch, whatever they correlate to. */
export function voicedFloor(frames: readonly Frame[]): number {
  const levels = frames.filter(f => f.clarity > 0.8).map(f => f.level).sort((a, b) => a - b);
  const loud = levels[Math.floor(levels.length * 0.9)] ?? -30;
  return Math.max(-58, loud - 26);
}

/** People hum in tune with themselves, not with A440. */
function tuning(frames: readonly Frame[]): number {
  let x = 0;
  let y = 0;
  frames.forEach((frame, i) => {
    // Steady frames say more about the intended pitch than scoops do.
    const before = frames[i - 3];
    const after = frames[i + 3];
    if (!before || !after || Math.abs(before.midi - after.midi) > 0.35 || frame.clarity < 0.85) return;
    x += Math.cos(frame.midi * 2 * Math.PI);
    y += Math.sin(frame.midi * 2 * Math.PI);
  });
  return Math.atan2(y, x) / (2 * Math.PI);
}

/** Find the cheapest path through semitones and silence. Changing state has
 * a price, so vibrato and slides stay part of the note they decorate. */
export function segment(frames: readonly Frame[]): SungNote[] {
  const floor = voicedFloor(frames);
  const voiced = frames.map(f => f.clarity > 0.72 && f.level > floor);
  const sung = frames.filter((_, i) => voiced[i]);
  if (sung.length < 8) return [];
  const offset = tuning(sung);
  const pitches = sung.map(f => f.midi).sort((a, b) => a - b);
  // Ignore the odd octave error at either edge.
  const low = Math.floor(pitches[Math.floor(pitches.length * 0.01)]) - 1;
  const high = Math.ceil(pitches[Math.floor(pitches.length * 0.99)]) + 1;
  const count = high - low + 2;
  const REST = count - 1;
  const CHANGE = 9;
  const back: Uint8Array[] = [];
  let cost = new Float64Array(count);
  frames.forEach((frame, i) => {
    const from = new Uint8Array(count);
    const next = new Float64Array(count);
    let cheapest = 0;
    for (let s = 1; s < count; s++) if (cost[s] < cost[cheapest]) cheapest = s;
    for (let s = 0; s < count; s++) {
      const moved = cost[cheapest] + CHANGE;
      from[s] = cost[s] <= moved ? s : cheapest;
      const miss = (frame.midi - offset - low - s) / 0.55;
      next[s] = Math.min(cost[s], moved) + (s === REST ? voiced[i] ? 3 : 0
        : voiced[i] ? Math.min(6, miss * miss) * frame.clarity : 1.1);
    }
    back.push(from);
    cost = next;
  });
  let state = cost.indexOf(Math.min(...cost));
  const path = new Uint8Array(frames.length);
  for (let i = frames.length - 1; i >= 0; i--) {
    path[i] = state;
    state = back[i][state];
  }

  const notes: SungNote[] = [];
  for (let i = 0; i < path.length;) {
    let j = i + 1;
    while (j < path.length && path[j] === path[i]) j++;
    if (path[i] !== REST) {
      for (const [a, b] of rearticulate(frames, i, j)) {
        notes.push({ start: frames[a].time, end: frames[b - 1].time + HOP, midi: low + path[i] });
      }
    }
    i = j;
  }
  return tidy(notes);
}

/** "da da da" on one pitch is three notes. Look for a dip in the level with
 * a clear rise on both sides. */
function rearticulate(frames: readonly Frame[], begin: number, end: number): [number, number][] {
  const smooth = (i: number) => (frames[Math.max(begin, i - 1)].level + frames[i].level + frames[Math.min(end - 1, i + 1)].level) / 3;
  const levels = Array.from({ length: end - begin }, (_, i) => smooth(begin + i));
  const cuts: number[] = [];
  for (let i = 5; i < levels.length - 5; i++) {
    const level = levels[i];
    if (level > levels[i - 1] || level >= levels[i + 1]) continue;
    const left = Math.max(...levels.slice(Math.max(0, i - 16), i));
    const right = Math.max(...levels.slice(i + 1, i + 17));
    if (Math.min(left, right) - level < 4.5) continue;
    const last = cuts[cuts.length - 1];
    if (last !== undefined && i - last < 8) {
      if (level < levels[last]) cuts[cuts.length - 1] = i;
    } else cuts.push(i);
  }
  const edges = [0, ...cuts, levels.length];
  return edges.slice(1).map((edge, i) => [begin + edges[i], begin + edge]);
}

/** A very short note is a scoop into the next one, or the tail of the last.
 * So is a slightly longer one on the way between its two neighbors. */
function tidy(notes: SungNote[]): SungNote[] {
  const result: SungNote[] = [];
  let scoop: number | undefined;
  notes.forEach((note, i) => {
    const previous = result[result.length - 1];
    const next = notes[i + 1];
    const length = note.end - note.start;
    const leads = next && next.start - note.end < 0.03;
    const follows = previous && note.start - previous.end < 0.03;
    const direction = leads ? Math.sign(next.midi - note.midi) : 0;
    const between = !follows || direction === Math.sign(note.midi - previous.midi);
    const slide = leads && between && next.end - next.start > length
      && length < (Math.abs(next.midi - note.midi) === 1 ? 0.13 : 0.1);
    if (length < 0.07 || slide) {
      if (leads) scoop ??= note.start;
      else if (follows) previous.end = note.end;
      return;
    }
    result.push({ ...note, start: scoop ?? note.start });
    scoop = undefined;
  });
  return result;
}

/** Notes on a strong part of the bar, for deciding where the bar begins. */
const metric = (at: number) => at % 16 === 0 ? 1 : at % 8 === 0 ? 0.7 : at % 4 === 0 ? 0.5 : at % 2 === 0 ? 0.2 : 0;

/** Search every pulse a person might have had in mind. The best one puts
 * onsets on simple positions, long notes on strong ones, and fits the whole
 * tune into two bars. Its speed is only a way to read the rhythm: the piece
 * keeps its own tempo. */
export function quantize(notes: readonly SungNote[]): { at: number; len: number; midi: number }[] {
  if (!notes.length) return [];
  const origin = notes[0].start;
  const onsets = notes.map(n => n.start - origin);
  const lengths = notes.map((n, i) => (notes[i + 1]?.start ?? n.end) - n.start);
  const total = lengths.reduce((a, b) => a + b, 0);
  let best: number[] = [];
  let bestCost = Infinity;
  let bestGrid = 0.14;
  for (let grid = 0.065; grid < 0.5; grid *= 1.01) {
    // Average the drift out before judging it. No single note is the anchor.
    let phase = 0;
    for (let i = 0; i < 3; i++) {
      phase += onsets.reduce((sum, t) => sum + Math.round(t / grid + phase) - (t / grid + phase), 0) / onsets.length;
    }
    const places = onsets.map(t => Math.round(t / grid + phase));
    const base = places[0];
    if (places.some((at, i) => i && at <= places[i - 1])) continue;
    if (places[places.length - 1] - base >= HOOK_STEPS) continue;
    // Timing slips by some milliseconds, whatever the tempo. A finer grid
    // has a line near everything, so its good fit has to count for less.
    const slips = onsets.reduce((sum, t, i) => sum + Math.min(4, ((t / grid + phase - places[i]) * grid / SLIP) ** 2 / 2), 0);
    const fit = slips / onsets.length - Math.log(grid / 0.14);
    const speed = Math.log2(grid / 0.14);
    for (let pickup = 0; pickup < 16; pickup += 2) {
      const at = places.map(p => p - base + pickup);
      if (at[at.length - 1] >= HOOK_STEPS) break;
      const simple = at.reduce((sum, p) => sum + (p % 4 === 0 ? 0 : p % 2 === 0 ? 0.35 : 1), 0) / at.length;
      const stress = at.reduce((sum, p, i) => sum + metric(p) * lengths[i], 0) / total;
      const cost = fit + simple + speed * speed * 0.9 + (pickup ? 0.3 : 0) - stress * 2.4;
      if (cost < bestCost) {
        bestCost = cost;
        best = at;
        bestGrid = grid;
      }
    }
  }
  return notes.slice(0, best.length).map((note, i) => {
    const gap = (best[i + 1] ?? HOOK_STEPS) - best[i];
    const held = Math.max(1, Math.round((note.end - note.start) / bestGrid));
    // Small breaths between notes are breath, not rests.
    return { at: best[i], len: gap - held <= 1 ? gap : Math.min(gap, held), midi: note.midi };
  });
}

/** Fit the tune into the piece's own mode. Any diatonic melody has a home in
 * every mode, so humming a major tune over a minor mood finds its relative. */
export function findKey(notes: readonly { len: number; midi: number }[], scaleType: ScaleType, current: NoteName): NoteName {
  const intervals = getScaleNotes('C', scaleType).map(noteIndex);
  const total = notes.reduce((sum, n) => sum + n.len, 0);
  let best = current;
  let bestScore = -Infinity;
  for (const root of ROOTS) {
    const degree = (midi: number) => intervals.indexOf((((midi - noteIndex(root)) % 12) + 12) % 12);
    let score = noteIndex(root) === noteIndex(current) ? 0.02 : 0;
    for (const { midi, len } of notes) {
      const step = degree(midi);
      score += len / total * (step < 0 ? -4 : step === 0 ? 0.16 : step === 4 ? 0.1 : step === 2 ? 0.08 : 0);
    }
    const last = degree(notes[notes.length - 1].midi);
    score += last === 0 ? 0.16 : last === 2 || last === 4 ? 0.06 : 0;
    const first = degree(notes[0].midi);
    score += first === 0 ? 0.14 : first === 4 ? 0.06 : first === 2 ? 0.04 : 0;
    if (score > bestScore) {
      bestScore = score;
      best = root;
    }
  }
  return best;
}

/** Spell sung pitches as steps, in the octave that keeps the most of them. */
export function toHook(notes: readonly { at: number; len: number; midi: number }[], scaleType: ScaleType, root: NoteName): Hook {
  const intervals = getScaleNotes('C', scaleType).map(noteIndex);
  const steps = notes.map(({ midi }) => {
    const height = midi - noteIndex(root);
    const octave = Math.floor(height / 12);
    const within = height - octave * 12;
    let nearest = 0;
    let distance = Infinity;
    for (let i = 0; i <= intervals.length; i++) {
      const pitch = i === intervals.length ? 12 : intervals[i];
      if (Math.abs(pitch - within) < distance) {
        distance = Math.abs(pitch - within);
        nearest = i;
      }
    }
    return octave * intervals.length + nearest;
  });
  const size = intervals.length;
  const cost = (shift: number) => steps.reduce((sum, step) => {
    const s = step + shift * size;
    return sum + 20 * Math.max(0, LOW_STEP - s, s - HIGH_STEP) + Math.abs(s - 3) * 0.1;
  }, 0);
  let octave = 0;
  for (let shift = -12; shift <= 2; shift++) if (cost(shift) < cost(octave)) octave = shift;
  return normalizeHook(notes.map((note, i) => {
    let step = steps[i] + octave * size;
    while (step > HIGH_STEP) step -= size;
    while (step < LOW_STEP) step += size;
    return { at: note.at, len: note.len, step };
  }));
}

/** The whole path from analysis frames to something the band can play. */
export function transcribe(frames: readonly Frame[], scaleType: ScaleType, current: NoteName): { hook: Hook; root: NoteName } | null {
  const placed = quantize(segment(frames).slice(0, HOOK_STEPS));
  if (placed.length < 2) return null;
  const root = findKey(placed, scaleType, current);
  return { hook: toHook(placed, scaleType, root), root };
}
