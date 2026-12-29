import type { Role } from '../engine2/types';
import type { Mood } from '../types';
import { ENGINE2_MOODS } from '../engine2/engine';

/** Each mood is a room painted in one color, with its name standing in it. */
export interface MoodArt {
  name: string;
  /** The name on two lines, for a stage that is taller than it is wide. */
  lines: [string, string];
  /** Who stands on the button: the part, and which one of its kind. */
  star: [Role, number];
  wall: string;
  /** Text and controls on the wall. */
  ink: string;
  /** The front of the letters, the part that has been played, and the top
   * that the band stands on. */
  face: string;
  done: string;
  top: string;
  /** Text on the front of a letter. */
  on: string;
  /** Inside a mouth. */
  gum: string;
  /** Clay for the band. */
  clay: string[];
}

export const MOODS: Record<Mood, MoodArt> = {
  downtempo: { name: 'Downtempo', lines: ['Down', 'tempo'], star: ['bass', 2],
    wall: '#f7a8b8', ink: '#3b0714', face: '#d7263d', done: '#9e0b2b', top: '#ff7f6e', on: '#ffffff', gum: '#3a0d1c',
    clay: ['#2f4bd8', '#f2b32a', '#1f6b4a', '#fff1dc', '#6b2a5b', '#ff7a2f', '#8cc8f0'] },
  plantasia: { name: 'Plantasia', lines: ['Plan', 'tasia'], star: ['arp', 10],
    wall: '#cde37a', ink: '#10301b', face: '#1f6b3f', done: '#0b4527', top: '#5fb85a', on: '#f6ffd8', gum: '#3d0a10',
    clay: ['#e8452c', '#ff9a2e', '#7a4fb0', '#f6a3c4', '#1c8c8c', '#fffbea', '#3a4fa8'] },
  trance: { name: 'Trance', lines: ['Tra', 'nce'], star: ['lead', 2],
    wall: '#3b1fd1', ink: '#ffffff', face: '#ff4fd0', done: '#ff86df', top: '#ffa9ef', on: '#2a0626', gum: '#31082b',
    clay: ['#e8ff3a', '#ff7a2f', '#3ff0e0', '#ffffff', '#ff3355', '#b79bff', '#12d97a'] },
  ambient: { name: 'Ambient', lines: ['Amb', 'ient'], star: ['pad', 5],
    wall: '#cfe3ea', ink: '#17323f', face: '#7ba9bd', done: '#3c7c97', top: '#ffffff', on: '#0f2a35', gum: '#4a1c26',
    clay: ['#f0a384', '#5f7f95', '#fffdf7', '#a79fe0', '#eec75c', '#5fb3a0', '#e07a6a'] },
  lofi: { name: 'Lo-fi', lines: ['Lo-', 'fi'], star: ['chord', 9],
    wall: '#e6a63a', ink: '#2f0d16', face: '#7a2438', done: '#4a0c20', top: '#c25154', on: '#fff1dc', gum: '#2a0c14',
    clay: ['#2b7a78', '#fff1dc', '#d4472b', '#6c8ebf', '#f7c6cf', '#5f6b2c', '#4a2f5e'] },
  disco: { name: 'Disco', lines: ['Dis', 'co'], star: ['pulse', 5],
    wall: '#ff8f66', ink: '#3a0a00', face: '#ffdf45', done: '#fff0a0', top: '#fff7bd', on: '#3a0a00', gum: '#3a0718',
    clay: ['#3a2bd8', '#ff9bd2', '#b0124b', '#ffffff', '#19c3b2', '#8a1fd1', '#ffc21a'] },
  avril: { name: 'Waltz', lines: ['Wal', 'tz'], star: ['chord', 1],
    wall: '#7a1730', ink: '#ffeae1', face: '#f5c4b6', done: '#ee8a74', top: '#fff0e9', on: '#5c0f22', gum: '#2c0712',
    clay: ['#e8b23a', '#5e9c95', '#fff6ec', '#f08a7a', '#2f5fa8', '#c2a0d8', '#d94a3a'] },
  blockhead: { name: 'Blockhead', lines: ['Block', 'head'], star: ['pulse', 11],
    wall: '#cbc5b9', ink: '#1b1a1f', face: '#1e1d22', done: '#c2381a', top: '#6a6772', on: '#f4f0e6', gum: '#2a0a08',
    clay: ['#ff5a1f', '#ffc21a', '#5da9e0', '#b8321e', '#ffffff', '#3e8e4e', '#e85a9b'] },
  flim: { name: 'Music Box', lines: ['Music', 'Box'], star: ['color', 4],
    wall: '#0e5c58', ink: '#fffdf2', face: '#ffe09a', done: '#f4b740', top: '#fff9e2', on: '#0b3a37', gum: '#2b0a18',
    clay: ['#ff7a66', '#f4b4c6', '#2f3f9e', '#d89b2e', '#a9e3cf', '#fffaf0', '#b0413e'] },
  xtal: { name: 'Dream Dub', lines: ['Dream', 'Dub'], star: ['pad', 6],
    wall: '#1c1b45', ink: '#e9e7ff', face: '#7c74ff', done: '#a39dff', top: '#c0bbff', on: '#0f0c2c', gum: '#23062a',
    clay: ['#58e0d8', '#ff8fc7', '#ffe66b', '#a04dff', '#ff8a5b', '#f4f1ff', '#3d6bff'] },
  syro: { name: 'Acid Breaks', lines: ['Acid', 'Breaks'], star: ['color', 8],
    wall: '#ddf22b', ink: '#1a1d00', face: '#161616', done: '#5b21c9', top: '#6b6e3c', on: '#ddf22b', gum: '#2c0610',
    clay: ['#ff2e2e', '#2447ff', '#ff7bd5', '#ffffff', '#ff8a1f', '#9699a6', '#7a2be0'] },
  dnb: { name: 'Drum & Bass', lines: ['Drum &', 'Bass'], star: ['bass', 9],
    wall: '#141114', ink: '#fff4ee', face: '#ff2a1a', done: '#ff6a55', top: '#ff9580', on: '#1a0506', gum: '#33060a',
    clay: ['#ffffff', '#ffd400', '#2d5bff', '#ff9bd2', '#19c37d', '#b9bdc7', '#ff8a1f'] },
};

/** The colors of a room, for a page or for a small part of one. */
export function scheme(mood: Mood): string {
  const { wall, ink, face, done, top, on } = MOODS[mood];
  const [r, g, b] = [1, 3, 5].map(i => parseInt(wall.slice(i, i + 2), 16));
  // Slabs are a lighter shade of the wall. On a dark one, less is enough, and
  // what is set into a slab gets darker, not lighter, to stay readable.
  const dark = 0.3 * r + 0.59 * g + 0.11 * b < 110;
  return Object.entries({ wall, ink, page: wall, print: ink, face, done, top, on, light: dark ? '20%' : '38%', deep: dark ? '#000' : ink })
    .map(([name, value]) => `--${name}:${value}`).join(';');
}

export const SHORTCUTS = '1234567890qw';
export const moodKey = (mood: Mood) => SHORTCUTS[ENGINE2_MOODS.indexOf(mood)]?.toUpperCase();
