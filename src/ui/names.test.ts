import { describe, expect, it } from 'vitest';
import { wordOf } from '../engine2/take';
import { MOODS } from './moods';
import { bandName, marquee } from './names';
import { setLine } from './stage/lettering';

describe('what the big letters say', () => {
  it('is the name of the mood, unless someone has another idea', () => {
    expect(marquee('flim')).toEqual({ line: 'Music Box', lines: MOODS.flim.lines });
    expect(marquee('flim', 'Christopher').line).toBe('Christopher');
  });

  it.each([
    // Too short to be cut in half, so it is said twice
    ['Jo', 'Jo Jo', ['Jo', 'Jo']], ['Pia', 'Pia Pia', ['Pia', 'Pia']], ['Olga', 'Olga', ['Olga', 'Olga']], ['40!', '40! 40!', ['40!', '40!']],
    ['Anna Maria', 'Anna Maria', ['Anna', 'Maria']], ['Happy Birthday', 'Happy Birthday', ['Happy', 'Birthday']],
    ['Marie-Luise', 'Marie-Luise', ['Marie-', 'Luise']], ['Christopher', 'Christopher', ['Christ', 'opher']],
    // Nobody gets a line to himself, and nobody is cut in two for it
    ['I Love You', 'I Love You', ['I Love', 'You']], ['Olga K', 'Olga K', ['Olga K', 'Olga K']], ['I Love U', 'I Love U', ['I Love U', 'I Love U']],
    ['X', 'X X', ['X X', 'X X']], ['Christopher K', 'Christopher K', ['Christo', 'pher K']],
  ])('sets %s on one line or two', (word, line, lines) => {
    expect(marquee('disco', word)).toEqual({ line, lines });
  });

  it('never leaves a line empty', () => {
    for (const word of ['A', '♥', 'A B', 'I ♥ You', 'Abcde F', 'A Bcdefgh', '1 2 3 4 5 6', 'Mum ♥ Dad', "Rock 'N' Roll"]) {
      const { line, lines } = marquee('disco', word);
      for (const text of [line, ...lines]) expect(setLine(text, 400, 100).length, `${word}: ${text}`).toBeGreaterThan(0);
    }
  });

  it('can be spelled, whatever a link asks for', () => {
    for (let code = 33; code < 0x250; code++) {
      const word = wordOf('x' + String.fromCharCode(code) + 'x')!;
      expect(setLine(word, 400, 100).map(({ char }) => char).join(''), word).toBe(word.replaceAll(' ', '').toUpperCase());
    }
    expect(setLine('♥', 400, 100)).toHaveLength(1);
  });
});

it('gives bands different names, and always the same one', () => {
  const names = Array.from({ length: 300 }, (_, seed) => bandName(seed));
  expect(new Set(names).size).toBeGreaterThan(250);
  expect(names[42]).toBe(bandName(42));
});
