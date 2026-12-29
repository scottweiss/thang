import type { Mood } from '../types';
import { ENGINE2_MOODS } from '../engine2/engine';

export interface MoodArt {
  name: string;
  accent: string;
  sky: string;
  haze: string;
  sun: string;
  glow: string;
  line: string;
  shadow: string;
}

function art(name: string, accent: string, sky: string, haze: string, sun: string, glow: string, line: string, shadow: string): MoodArt {
  return { name, accent, sky, haze, sun, glow, line, shadow };
}

export const MOODS: Record<Mood, MoodArt> = {
  downtempo: art('Downtempo', '#ff8556', '#1d1929', '#bf4839', '#fff1bd', '#ff6633', '#ffa25f', '#af67b4'),
  plantasia: art('Plantasia', '#a6dc6d', '#0e2626', '#3f9569', '#ffefab', '#f0ae4a', '#c7e95d', '#3dd3a1'),
  trance:    art('Trance', '#af91ff', '#1a1539', '#6f49bc', '#fff0ff', '#fe6fe5', '#e591ff', '#698bff'),
  ambient:   art('Ambient', '#80c8ff', '#0d2039', '#315f9b', '#fbf8e9', '#a4e5fd', '#81daff', '#8895eb'),
  lofi:      art('Lo-fi', '#eeb768', '#2a1926', '#a9505f', '#fff4d6', '#ffa265', '#ffce82', '#da8298'),
  disco:     art('Disco', '#f28bc4', '#311632', '#bb3761', '#fff4bb', '#ff9b48', '#ff99a2', '#e364dc'),
  avril:     art('Waltz', '#ffc5a3', '#2c202b', '#91504b', '#faf6dc', '#f7a276', '#ffe2b0', '#e79085'),
  blockhead: art('Blockhead', '#ed916f', '#221b24', '#b4482a', '#ffe0b5', '#fe803b', '#f97450', '#dc9855'),
  flim:      art('Music Box', '#92d7cf', '#102b36', '#408592', '#fffde2', '#9deec2', '#91f7e7', '#8498d5'),
  xtal:      art('Dream Dub', '#93abff', '#151933', '#4b59a1', '#fff2ff', '#e7a2fb', '#84afff', '#d58afa'),
  syro:      art('Acid Breaks', '#d1dc69', '#1c271e', '#708d3f', '#fffed2', '#d7f564', '#edf969', '#48bea2'),
  dnb:       art('Drum & Bass', '#db90ff', '#201536', '#a5448b', '#ffe9dd', '#ff608d', '#ff8ae2', '#938aff'),
};

export const SHORTCUTS = '1234567890qw';
export const moodKey = (mood: Mood) => SHORTCUTS[ENGINE2_MOODS.indexOf(mood)]?.toUpperCase();

function repeat(n: number, draw: (i: number) => string): string {
  return Array.from({ length: n }, (_, i) => draw(i)).join('');
}

function rosette(n: number, rx: number, ry: number, offset = 0): string {
  return repeat(n, i => `<ellipse cx="0" cy="${offset}" rx="${rx}" ry="${ry}" transform="rotate(${i * (offset ? 360 : 180) / n})"/>`);
}

/** A family of pen-plotter marks, one per instrument pad. */
export function moodMark(mood: Mood): string {
  let paths: string;
  switch (mood) {
    case 'downtempo':
      paths = repeat(7, i => `<path d="M-25 ${4 * i - 8} C-14 ${4 * i - 29} -7 ${4 * i + 7} 3 ${4 * i - 11} S16 ${4 * i - 25} 25 ${4 * i - 17}"/>`);
      break;
    case 'trance':
      paths = rosette(12, 10, 24);
      break;
    case 'ambient':
      paths = repeat(8, i => `<ellipse cx="0" cy="${12 - 3.7 * i}" rx="${25 - Math.abs(3 - i) * 1.4}" ry="8.7"/>`);
      break;
    case 'lofi':
      paths = repeat(7, i => `<path d="M${-23 + i * 3.35} 16 V1 a${23 - i * 3.35} ${23 - i * 3.35} 0 0 1 ${46 - i * 6.7} 0 V16"/>`);
      break;
    case 'disco':
      paths = `<g transform="rotate(-25)"><circle r="22"/>${repeat(3, i => `<ellipse rx="${(i + 1) * 6.6}" ry="22"/>`)}${repeat(5, i => `<path d="M${-Math.sqrt(484 - (i - 2) ** 2 * 64)} ${(i - 2) * 8} h${2 * Math.sqrt(484 - (i - 2) ** 2 * 64)}"/>`)}</g>`;
      break;
    case 'plantasia':
      paths = `<path d="M0 23V-5 M0 17 Q-17 17 -22 -1 Q-5 0 0 17 M0 9 Q16 12 23 -9 Q6 -9 0 9 M0 -4 Q-13 -12 -2 -26 Q10 -15 0 -4"/>` +
        repeat(3, i => `<path d="M-22 -1 Q${-7 - i * 4} ${2 + i * 5} 0 17 M23 -9 Q${9 + i * 4} ${-5 + i * 4} 0 9 M-2 -26 Q${-6 + i * 6} -15 0 -4"/>`);
      break;
    case 'avril':
      paths = repeat(10, i => `<ellipse cx="0" cy="-12" rx="5.7" ry="12.2" transform="rotate(${i * 36})"/>`);
      break;
    case 'blockhead':
      paths = repeat(6, i => `<path d="M0 ${-23 + 4.55 * i} l21 11 -21 11 -21 -11 Z"/>`);
      break;
    case 'flim':
      paths = repeat(5, i => `<path transform="translate(-5 3) scale(${1 - 0.16 * i})" d="M0 -22 Q1 -2 20 0 Q2 2 0 22 Q-2 1 -20 0 Q-2 -2 0 -22Z"/>`) +
        '<path d="M15 -24 Q15 -14 24 -14 Q15 -13 15 -4 Q14 -13 6 -14 Q14 -14 15 -24Z" fill="currentColor"/>';
      break;
    case 'xtal':
      paths = repeat(7, i => `<rect x="-16" y="-16" width="32" height="32" rx="2" transform="rotate(${45 + i * 8}) scale(${1 - i * 0.115})"/>`);
      break;
    case 'syro':
      paths = repeat(9, i => `<ellipse cx="${(i - 4) * 3.25}" cy="0" rx="10" ry="22" transform="rotate(${32 * Math.sin(i * 0.7)})"/>`);
      break;
    case 'dnb':
      paths = repeat(15, i => {
        const h = 3 + 16 * (0.5 + 0.5 * Math.sin(0.85 * i - 1.25)) + (i % 2) * 4;
        return `<path stroke-width="2" d="M${-24.5 + 3.5 * i} ${-h} v${2 * h}"/>`;
      });
      break;
  }
  return `<svg class="mood-mark" viewBox="-29 -29 58 58" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;
}
