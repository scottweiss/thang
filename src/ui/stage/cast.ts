import type { Role, Voicing } from '../../engine2/types';
import { variationSeed } from '../../engine2/random';
import type { Mood } from '../../types';
import { MOODS } from '../moods';

export type RGB = [number, number, number];

/** What makes one player different from the next of its kind. */
export interface Look {
  skin: RGB;
  trim: RGB;
  /** Four proportions, 0 to 1. */
  form: [number, number, number, number];
  eyes: number;
  topper: number;
  pattern: number;
  finish: number;
}

/** From left to right. Tall and low ones take turns. */
export const LINEUP: Role[] = ['chord', 'pulse', 'arp', 'bass', 'lead', 'pad', 'color'];

export function lineup(voicing: Voicing): Role[] {
  return LINEUP.filter(role => voicing[role]);
}

/** Shader light is linear, screen colors are not. */
export function linear(hex: string): RGB {
  return [1, 3, 5].map(i => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2) as RGB;
}

/** Flat colors go out as they are. */
export function screen(hex: string): RGB {
  return [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255) as RGB;
}

const CLAY = 0, ENAMEL = 1, METAL = 2, JELLY = 3;

/** A player looks a little like its instrument sounds. */
function finishOf(voicing: Voicing, role: Role): number {
  if (role === 'pulse') return voicing.pulse?.kick?.bank === 'RolandTR808' ? ENAMEL : CLAY;
  const sound = voicing[role]?.sound ?? '';
  if (/sax|trumpet|brass|celesta|music_box|vibraphone|glockenspiel/.test(sound)) return METAL;
  if (/epiano|organ|clavinet|electric|slap|saw/.test(sound)) return ENAMEL;
  if (/sine|fm|triangle/.test(sound)) return JELLY;
  return CLAY;
}

/** The same take always brings the same band. */
export function castFor(mood: Mood, seed: number, voicing: Voicing, clay = MOODS[mood].clay): Map<Role, Look> {
  const roll = (salt: number) => variationSeed(seed, salt) / 2 ** 32;
  const start = Math.floor(roll(401) * clay.length);
  // Every step is a different way round the palette, and none repeats a color.
  const step = [1, 2, 3, 4, 5, 6][Math.floor(roll(402) * 6)];
  const cast = new Map<Role, Look>();
  LINEUP.forEach((role, i) => {
    if (!voicing[role]) return;
    const own = 500 + i * 20;
    const skin = (start + i * step) % clay.length;
    const eyes = roll(own + 1);
    const marks = roll(own + 3);
    cast.set(role, {
      skin: linear(clay[skin]),
      trim: linear(clay[(skin + 1 + Math.floor(roll(own + 2) * 3)) % clay.length]),
      form: [roll(own + 5), roll(own + 6), roll(own + 7), roll(own + 8)],
      eyes: eyes < 0.24 ? 1 : eyes < 0.9 ? 2 : 3,
      topper: Math.floor(roll(own + 4) * 6),
      pattern: marks < 0.46 ? 0 : 1 + Math.floor((marks - 0.46) / 0.54 * 3),
      finish: finishOf(voicing, role),
    });
  });
  return cast;
}
