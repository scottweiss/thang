import type { ChordQuality, Mood, NoteName, ScaleType } from '../types';
import { getScaleNotes, noteIndex } from '../theory/scales';
import type { Progression } from './mood-composer';
import type { CadenceType, Phrase } from './types';

const MINOR = new Set<ScaleType>(['minor', 'aeolian', 'dorian', 'phrygian', 'locrian', 'minor_pentatonic']);

/**
 * The composer templates can be drawn in several different modes. Keep
 * the extensions and derive the chord underneath them from the actual key.
 * Retain the blues harmony of disco, Syro's deliberate altered chords,
 * suspensions and the raised leading tone of a minor-key dominant.
 */
export function harmonize(
  progression: Progression, scale: ScaleType, mood: Mood, cadence: CadenceType, tonic?: ChordQuality,
): Progression {
  const notes = getScaleNotes('C', scale).map(noteIndex);
  const minor = MINOR.has(scale);
  function qualityFor(degree: number, color: ChordQuality): ChordQuality {
    if (mood === 'disco' || mood === 'syro' || notes.length !== 7) return color;
    if (color === 'sus2' || color === 'sus4') return color;
    if (degree === 4 && minor && (color === 'maj' || color === 'dom7')) return color;
    const interval = (offset: number) => (notes[(degree + offset) % notes.length] - notes[degree] + 12) % 12;
    const seventh = color.endsWith('7') || color === 'min9';
    if (interval(4) === 6) return seventh ? 'min7b5' : 'dim';
    if (interval(2) === 3) {
      if (color === 'min9' && interval(1) === 2) return 'min9';
      return seventh ? 'min7' : 'min';
    }
    if (color === 'add9') return 'add9';
    if (seventh) return interval(6) === 10 ? 'dom7' : 'maj7';
    return 'maj';
  }

  const degrees = progression.degrees.map(degree => {
    // A Lydian IV template would sustain a diminished chord on the raised
    // fourth. Put that note in a major II chord, where it can shimmer above
    // the bass. Keep Ambient's long Dorian holds consonant as well.
    if (scale === 'lydian' && degree === 3) return 1;
    if (scale === 'dorian' && degree === 5 && mood === 'ambient') return 3;
    return degree;
  });
  const qualities = degrees.map((degree, i) => {
    const color = progression.qualities[i];
    if (scale === 'lydian' && degree === 1 && color === 'sus2') return 'add9';
    return qualityFor(degree, color);
  });
  const end = degrees.length - 1;
  const target = cadence === 'closed' ? 0 : cadence === 'half' ? 4 : undefined;
  if (target !== undefined && end > 0 && degrees[end - 1] === target && degrees[end] !== target) {
    // Keep the approach to the cadence even if the target is already the
    // penultimate chord. This turns i → iv into iv → i, and avoids V → V.
    degrees[end - 1] = degrees[end];
    qualities[end - 1] = qualities[end];
  }
  if (cadence === 'closed') {
    degrees[end] = 0;
    qualities[end] = qualityFor(0, tonic ?? (minor ? 'min' : 'maj'));
  } else if (cadence === 'half') {
    degrees[end] = 4;
    qualities[end] = minor ? 'maj' : 'dom7';
  }
  return { degrees, qualities, barsPerChord: progression.barsPerChord };
}

/** Playback and the harmony readout must agree even across multi-bar holds. */
export function chordAt(phrase: Phrase, notes: NoteName[], bar: number) {
  const index = Math.floor(bar / phrase.barsPerChord) % phrase.chordDegrees.length;
  const degree = phrase.chordDegrees[index];
  return { degree, quality: phrase.chordQualities[index], root: notes[degree % notes.length] };
}

const SUFFIX: Record<ChordQuality, string> = {
  maj: '', min: 'm', maj7: 'maj7', min7: 'm7', dom7: '7', min7b5: 'ø7',
  sus2: 'sus2', sus4: 'sus4', dim: '°', aug: '+', add9: 'add9', min9: 'm9',
};

/** Spell scale degrees by letter. C minor's third is E♭, even though
 * Strudel and the internal chromatic scale use D# for that pitch class. */
function chordName(root: NoteName, quality: ChordQuality, tonic: NoteName, degree: number): string {
  const letters = 'CDEFGAB';
  const letter = letters[(letters.indexOf(tonic[0]) + degree) % 7] as NoteName;
  const delta = (noteIndex(root) - noteIndex(letter) + 12) % 12;
  const note = delta === 0 ? letter : delta === 1 ? letter + '♯' : delta === 11 ? letter + '♭' : root.replace('#', '♯');
  return note + SUFFIX[quality];
}

export function phraseChords(phrase: Phrase, key: { root: NoteName; scaleType: ScaleType }): string[] {
  const notes = getScaleNotes(key.root, key.scaleType);
  return Array.from({ length: phrase.bars }, (_, bar) => {
    const { root, quality, degree } = chordAt(phrase, notes, bar);
    return chordName(root, quality, key.root, degree);
  });
}
