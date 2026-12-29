import type { DrumKit, Patches } from '../engine2/patches';
import { DRUM_KITS, PATCHES } from '../engine2/patches';
import { variationSeed } from '../engine2/random';
import type { Instrument, Role, Voicing } from '../engine2/types';
import type { Mood, NoteName } from '../types';
import { MOODS } from './moods';

export const noteName = (note: NoteName) => note.replace('#', '♯').replace('b', '♭');

export const PARTS: Record<Role, string> = {
  bass: 'Bass', chord: 'Chords', lead: 'Lead', pad: 'Pad', pulse: 'Drums', arp: 'Arpeggio', color: 'Details',
};
const SOUNDS: Record<string, string> = {
  gm_acoustic_bass: 'Upright bass', gm_epiano1: 'Electric piano', gm_epiano2: 'Reed piano',
  gm_slap_bass_1: 'Slap bass', gm_electric_guitar_jazz: 'Jazz guitar', gm_clavinet: 'Clavinet',
  gm_string_ensemble_1: 'Strings', gm_string_ensemble_2: 'String section', gm_voice_oohs: 'Choir',
  gm_alto_sax: 'Alto sax', gm_piano: 'Grand piano', gm_music_box: 'Music box',
  gm_orchestral_harp: 'Harp', gm_fretless_bass: 'Fretless bass', gm_brass_section: 'Brass',
  gm_muted_trumpet: 'Muted trumpet', gm_drawbar_organ: 'Organ', gm_electric_bass_finger: 'Electric bass',
  gm_electric_guitar_clean: 'Clean guitar', gm_electric_guitar_muted: 'Muted guitar',
  gm_acoustic_guitar_nylon: 'Nylon guitar', gm_choir_aahs: 'Choir', gm_synth_strings_1: 'Synth strings',
};

export function voiceName(voice: Instrument): string {
  const sound = voice.sound;
  if (sound === 'supersaw') return voice.spread === 0 ? 'Reese bass' : voice.unison === 5 ? 'Wide saw' : 'Warm pad';
  if (sound === 'sine') return voice.fmIndex ? voice.fmH === 3.5 ? 'FM glass' : 'FM synth' : voice.vib ? 'Soft sine' : 'Sub bass';
  if (sound === 'sawtooth') return voice.lpenv === 4 ? 'Plucked synth' : voice.lpq ? 'Acid synth' : 'Sawtooth';
  const name = sound.replace(/^gm_/, '').replaceAll('_', ' ');
  return SOUNDS[sound] ?? name[0].toUpperCase() + name.slice(1);
}

/** What a part plays at the moment. */
export function soundOf(role: Role, original: Voicing, patches: Patches): string {
  if (role === 'pulse') return DRUM_KITS[patches.pulse ?? original.pulse?.kick?.bank as DrumKit];
  const patch = patches[role];
  const voice = original[role];
  return patch ? PATCHES[patch].name : voice ? voiceName(voice) : PARTS[role];
}

const MANNERS = ['Soft', 'Damp', 'Velvet', 'Crooked', 'Sleepy', 'Electric', 'Polite', 'Wobbly', 'Golden', 'Hollow', 'Salty',
  'Loose', 'Tender', 'Rusty', 'Lunar', 'Quiet', 'Plastic', 'Midnight', 'Lazy', 'Tiny', 'Grand', 'Secret', 'Humming',
  'Floating', 'Paper', 'Cosmic', 'Borrowed', 'Honest', 'Crispy', 'Gentle', 'Upside-Down', 'Part-Time'];
const THINGS = ['Buttons', 'Cousins', 'Radiators', 'Pebbles', 'Spoons', 'Owls', 'Lanterns', 'Turnips', 'Engines', 'Moths',
  'Dumplings', 'Planets', 'Elbows', 'Biscuits', 'Weathermen', 'Knuckles', 'Pigeons', 'Teacups', 'Satellites', 'Mittens',
  'Potatoes', 'Ghosts', 'Magnets', 'Umbrellas', 'Walruses', 'Puddles', 'Tambourines', 'Neighbors', 'Thimbles', 'Mountains',
  'Snails', 'Astronauts'];
const LEADERS = ['Moss', 'Gus', 'Dot', 'Olga', 'Pip', 'Bruno', 'Mabel', 'Otto', 'Juno', 'Clive', 'Wanda', 'Ziggy', 'Bea', 'Hank',
  'Nina', 'Lou'];
const HOMES = ['Tuesday', 'Nowhere', 'Room Nine', 'the North', 'Harbor Street', 'Neptune', 'the Attic', 'Next Door'];

/** The same take is always played by the same band, and a band has a name. */
export function bandName(seed: number): string {
  const pick = <T>(list: readonly T[], salt: number) => list[variationSeed(seed, salt) % list.length];
  const things = pick(THINGS, 703);
  const kind = variationSeed(seed, 700) % 10;
  if (kind < 6) return `The ${pick(MANNERS, 701)} ${things}`;
  if (kind < 9) return `${pick(LEADERS, 702)} & the ${things}`;
  return `${things} of ${pick(HOMES, 704)}`;
}

/** What the letters say, on one line and on two. */
export function marquee(mood: Mood, word?: string): { line: string; lines: [string, string] } {
  if (!word) return { line: MOODS[mood].name, lines: MOODS[mood].lines };
  // A short name is chanted. Its letters would be as wide as doors otherwise.
  const line = word.length < 4 ? `${word} ${word}` : word;
  if (word.length < 2) return { line, lines: [line, line] };
  const middle = word.length / 2;
  const gaps = Array.from(word.matchAll(/[ -]/g), ({ index }) => index + 1);
  const good = gaps.filter(at => at > 2 && word.length - at > 1);
  // So is one like Henry V, where a letter would have a line to itself.
  if (word.length < 6 || word.length < 10 && gaps.length && !good.length) return { line, lines: [word, word] };
  const [cut = Math.ceil(middle)] = good.sort((a, b) => Math.abs(a - middle) - Math.abs(b - middle));
  return { line, lines: [word.slice(0, cut).trim(), word.slice(cut)] };
}
