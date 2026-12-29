import { describe, expect, it } from 'vitest';
import { ENGINE2_MOODS } from '../engine2/engine';
import { MOODS, scheme } from './moods';
import { setLine } from './stage/lettering';

type Color = [number, number, number];
const parse = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255) as Color;
const linear = (color: Color) => color.map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4) as Color;
const luminance = (color: Color) => {
  const [r, g, b] = linear(color);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
function contrast(a: Color, b: Color): number {
  const [dark, light] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (light + 0.05) / (dark + 0.05);
}
function oklab(color: Color): Color {
  const [r, g, b] = linear(color);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
/** As color-mix(in oklab) does it. */
function blend(a: Color, share: number, b: Color): Color {
  const from = oklab(b);
  const [l, p, q] = oklab(a).map((v, i) => v * share + from[i] * (1 - share));
  const [x, y, z] = [[0.3963377774, 0.2158037573], [-0.1055613458, -0.0638541728], [-0.0894841775, -1.291485548]]
    .map(([u, v]) => (l + u * p + v * q) ** 3);
  return [4.0767416621 * x - 3.3077115913 * y + 0.2309699292 * z, -1.2684380046 * x + 2.6097574011 * y - 0.3413193965 * z,
    -0.0041960863 * x - 0.7034186147 * y + 1.707614701 * z]
    .map(v => v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055) as Color;
}
const distance = (a: string, b: string) => {
  const [x, y] = [oklab(parse(a)), oklab(parse(b))];
  return Math.hypot(...x.map((v, i) => v - y[i]));
};

describe('mood palettes', () => {
  it.each(ENGINE2_MOODS)('%s is readable everywhere', mood => {
    const { wall, ink, face, on } = MOODS[mood];
    expect(contrast(parse(ink), parse(wall))).toBeGreaterThan(7);
    expect(contrast(parse(on), parse(face))).toBeGreaterThan(4.9);
    const { '--light': light, '--deep': deep } = Object.fromEntries(scheme(mood).split(';').map(entry => entry.split(':')));
    const slab = blend([1, 1, 1], parseInt(light) / 100, parse(wall));
    expect(contrast(parse(ink), slab)).toBeGreaterThan(4.6);
    expect(contrast(parse(ink), blend(parse(deep === '#000' ? '#000000' : deep), 0.11, slab))).toBeGreaterThan(4.6);
  });

  it.each(ENGINE2_MOODS)('the part of %s that has been played stands out', mood => {
    const { wall, face, done } = MOODS[mood];
    expect(distance(done, face)).toBeGreaterThan(0.07);
    expect(distance(done, wall)).toBeGreaterThan(0.2);
  });

  it.each(ENGINE2_MOODS)('nobody in %s disappears into the wall or a neighbor', mood => {
    const { wall, clay } = MOODS[mood];
    for (const color of clay) expect(distance(color, wall)).toBeGreaterThan(0.095);
    clay.forEach((color, i) => clay.slice(i + 1).forEach(other => expect(distance(color, other)).toBeGreaterThan(0.08)));
  });

  it.each(ENGINE2_MOODS)('the alphabet can spell %s, on one line or two', mood => {
    const { name, lines } = MOODS[mood];
    for (const line of [name, ...lines]) expect(setLine(line, 900, 200)).toHaveLength(line.replaceAll(' ', '').length);
    expect(lines.join('').replaceAll(' ', '')).toBe(name.replaceAll(' ', ''));
  });
});
