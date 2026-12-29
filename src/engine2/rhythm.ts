import type { Mood } from '../types';
import { variationSeed } from './random';
import type { Instrument, Phrase, SectionType } from './types';

type Groove = Instrument['groove'];

export interface Rhythm {
  mood?: Mood;
  barsPerChord: number;
  kick: boolean;
  cells: number[];
}

/** Keep the opening bar of the rhythm recognisable for the whole take. */
export function rhythmIndex(seed: number): number {
  return variationSeed(seed, 73) % 3;
}

/** Bass and comping answer each other as a pair. Keep the main figure in
 * half the bars, alternating which reply comes back and when it enters.
 * The fourth cell in each set leaves space at the end of Peak. */
export function rhythmFor(
  seed: number, phrase: Phrase,
  { mood, sectionType, phraseIdx, isLastPhraseInSection }: {
    mood?: Mood; sectionType: SectionType; phraseIdx: number; isLastPhraseInSection: boolean;
  },
): Rhythm {
  const home = rhythmIndex(seed);
  const answer = (home + 1 + phraseIdx % 2) % 3;
  const other = (home + 2 - phraseIdx % 2) % 3;
  const peak = sectionType === 'peak';
  const turn = variationSeed(phrase.detail ?? seed, 17);
  const last = peak && isLastPhraseInSection ? 3 : turn % 2 ? answer : other;
  const delayReply = (peak && phraseIdx % 2) || (sectionType === 'groove' && (turn & 2));
  const cells = delayReply ? [home, home, answer, last] : [home, answer, home, last];
  // A single sustained harmony can occupy all four bars. Its only gesture
  // is the order in which the voices enter, so vary that between phrases.
  if (phrase.barsPerChord === phrase.bars && phraseIdx % 2) cells[0] = answer;
  return { mood, barsPerChord: phrase.barsPerChord, kick: !!phrase.pulse?.baseline.kick, cells };
}

/** Group each bar separately. A sixteenth-note reply takes exactly as much
 * time as the eighth-note figure before it. */
function line(cell: number, figures: [string, string, string, string]): string {
  return `[${figures[cell]}]`;
}

/** r, f and o are the root, fifth and octave after register selection. */
export function bassBar(
  rhythm: Rhythm, groove: Groove, bar: number, r: string, f: string, o: string, approach = r,
): string {
  const cell = rhythm.cells[bar];
  switch (groove) {
    case 'hold':
      return bar % rhythm.barsPerChord === 0 ? r : '';
    case 'offbeat':
      return line(cell, [
        `~ ${r} ~ ${r} ~ ${r} ~ ${bar % 2 ? f : r}`,
        `~@2 ${r}@2 ~ ${r} ${r}@2 ~@2 ${r}@2 ~@2 ${f} ${r}`,
        `~@2 ${r} ${f} ~@2 ${r}@2 ~@2 ${r}@2 ~@3 ${r}`,
        `~ ${r} ~ ${r} ~ ${r} ~@2`,
      ]);
    case 'octaves':
      return line(cell, [
        `${r} ${o} ~ ${r} ${f} ${o} ${r} ~`, `${r} ~ ${o} ${f} ~ ${r} ${o} ~`,
        `${r} ${o} ${f} ~ ${r} ~ ${o} ${f}`, `${r} ${o} ~ ${f} ${r}@2 ~@2`,
      ]);
    case 'oompah':
      return line(cell, [
        `${r}@3 ~ ${bar % 2 ? o : f}@3 ~`, `${r}@2 ${f} ~ ${o}@3 ~`,
        `${r}@2 ~ ${r} ${f}@3 ~`, `${r}@3 ~ ${f}@2 ~@2`,
      ]);
    case 'waltz':
      return line(cell, [`${r} ${f} ${r} ${f}`, `${r}@2 ${f} ${o}`, `${r} ${o} ${f}@2`, `${r} ${f} ${r}@2`]);
    case 'dub':
      return line(cell, [
        `${r}@3 ~ ~ ${o} ${r}@2`, `~@2 ${r} ${r} ~ ${f}@2 ~`,
        `${r}@2 ~ ${f} ${r}@3 ~`, `${r}@4 ~ ${f} ~@2`,
      ]);
    case 'broken':
      // Acid skips across the beat. The faster breaks get long, low notes
      // locked to the kick instead. Keep the chopped sample part on eighths.
      if (rhythm.mood === 'syro') return line(cell, [
        `${r}@3 ${o} ~@2 ${f}@2 ~ ${r}@3 ~ ${o} ${r}@2`,
        `${r}@2 ~ ${f} ${r}@3 ~@2 ${o}@2 ~ ${r}@3 ~`,
        `${r}@4 ~ ${r} ${o}@2 ~@3 ${f} ~ ${r}@3`,
        `${r}@3 ~ ${o} ~@2 ${r} ${r}@4 ~@4`,
      ]);
      if (rhythm.mood === 'dnb') return line(cell, [
        `${r}@4 ~ ${r}@2 ${f}`, `${r}@2 ~ ${f} ~ ${r}@3`,
        `${r}@5 ${f} ~ ${r}`, `${r}@4 ~ ${r}@2 ~`,
      ]);
      return line(cell, [
        `${r}@3 ~ ${f} ${r}@2 ~`, `${r}@2 ~ ${r} ${f}@3 ~`,
        `${r} ~ ${f} ${r}@3 ~ ${f}`, `${r}@3 ~ ${r}@2 ~@2`,
      ]);
    case 'walk':
      return line(cell, [
        `${r}@3 ~ ${f}@2 ${r} ~`, `${r}@2 ${f} ${approach}`,
        `${r}@2 ~ ${f} ${r}@3 ${approach}`, `${r}@2 ${f} ~`,
      ]);
    case 'pickup':
      return line(cell, [
        `${r}@5 ~ ${f} ${r}`, `${r}@3 ~ ${r}@3 ~`,
        `${r}@4 ~ ${o} ${r}@2`, `${r}@6 ~@2`,
      ]);
    default:
      return r;
  }
}

/** One attack per voice over the full harmonic span. The upper voices can
 * bloom after the lowest, or the middle voices can enter between the outer
 * ones. No note retriggers on a bar line inside the hold. */
function swell(cell: number, notes: string[]): string {
  return `[${notes.map((note, i) => {
    if (cell === 1 && i > 0) return `[~ ${note}@7]`;
    if (cell === 2 && i > 0 && i < notes.length - 1) return `[~ ${note}@3]`;
    return note;
  }).join(',')}]`;
}

export function chordBar(
  rhythm: Rhythm, groove: Groove, bar: number, notes: string[], swing: number,
): string {
  const cell = rhythm.cells[bar];
  const chord = `[${notes.join(',')}]`;
  const [low, mid, high] = notes;
  switch (groove) {
    case 'hold':
      if (bar % rhythm.barsPerChord) return '';
      return swell(rhythm.cells[bar / rhythm.barsPerChord], notes);
    case 'stabs':
      return line(cell, [
        `~ ${chord} ~ ~ ~ ${chord} ${chord} ~`, `~ ${chord} ~ ${chord} ~ ~ ~ ${chord}`,
        `~@3 ${chord} ~@2 ${chord}@2 ~@2 ${chord}@2 ~@4`, `~ ${chord} ~@2 ~ ${chord} ~@2`,
      ]);
    case 'roll':
      return line(cell, [
        `${low} ${mid} ${high}@2 ${low} ${high} ${mid}@2`,
        `${low} ~ ${high} ${mid} ~ ${low} ${mid} ${high}`,
        `${low}@3 ${high}@2 ${mid} ~@2 [${low},${high}]@3 ${mid} ~ ${high}@3`,
        `${low} ${mid} ${high}@2 [${low},${high}]@2 ~@2`,
      ]);
    case 'chop':
      if (rhythm.mood === 'syro') return line(cell, [
        `~@2 ${chord}@3 ~@2 ${chord}@2 ~@2 ${chord}@2 ~@3`,
        `~ ${chord}@3 ~@4 ${chord} ~@2 ${chord}@3 ~@2`,
        `${chord}@3 ~@3 ${chord}@3 ~@7`, `${chord}@2 ~@4 ${chord}@3 ~@7`,
      ]);
      return line(cell, [
        `${chord}@3 ~ ~ ${chord}@2 ~`, `${chord}@2 ~ ${chord} ~ ~ ${chord} ~`,
        `~ ${chord} ${chord}@2 ~ ${chord}@2 ~`, `${chord}@3 ~ ${chord}@2 ~@2`,
      ]);
    case 'oompah':
      return line(cell, [
        `~ ${chord} ~ ${chord} ~ ${chord} ~ ${chord}`, `~ ${chord} ~ ${chord} ~ ${chord} ${chord} ~`,
        `~ ${chord} ~@3 ${chord} ~ ${chord}`, `~ ${chord} ~ ${chord} ~ ${chord} ~@2`,
      ]);
    case 'waltz': {
      // The third beat falls in the half that swing delays. Write it early
      // by that much, so the waltz keeps three even beats at any setting.
      const third = Math.max(300, Math.round(400 - 300 * swing));
      const pair = `~@200 ${chord}@${third - 200} ${chord}@${600 - third}`;
      const held = `~@200 ${chord}@400`;
      const lift = `~@${third} ${chord}@${600 - third}`;
      return line(cell, [
        `${pair} ${pair} ${pair} ${pair}`, `${held} ${pair} ${lift} ${pair}`,
        `${pair} ${lift} ${pair} ${held}`, `${pair} ${held} ${held} ~@600`,
      ]);
    }
    case 'gate': {
      if (!rhythm.kick) return chord;
      const mask = ['1101101101101101', '1011101010111010', '1110011011100110', '1101101011000000'][cell];
      return `[${Array.from(mask, on => on === '1' ? chord : '~').join(' ')}]`;
    }
    case 'skank':
      return line(cell, [
        `~@2 ${chord} ~ ~@2 ${chord} ~`, `~@2 ${chord} ~ ~@2 ${chord} ${chord}`,
        `~ ${chord} ~@3 ${chord} ~@2`, `~@2 ${chord} ~@5`,
      ]);
    case 'lazy':
      return line(cell, [
        `${chord}@5 ~ ~ ${chord}`, `${chord}@3 ${chord}@4 ~`,
        `${chord}@2 ~ ~ ${chord}@3 ~`, `${chord}@6 ~@2`,
      ]);
    default:
      return swell(cell, notes);
  }
}
