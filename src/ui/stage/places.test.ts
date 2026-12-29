import { expect, it } from 'vitest';
import { ENGINE2_MOODS, Engine2 } from '../../engine2/engine';
import { wordOf } from '../../engine2/take';
import { marquee } from '../names';
import { lineup } from './cast';
import { footing, setLine } from './lettering';
import { places, plan, rows } from './places';
import { MANNERS } from './player';

/** Everybody on their letters, in windows of every size. */
function* gigs(mood: typeof ENGINE2_MOODS[number], rooms: number[], word?: string) {
  const roles = lineup(new Engine2(mood, 12).getPiece().voicing);
  const { line, lines } = marquee(mood, word);
  for (const room of rooms) {
    for (let span = 296; span < 2500; span += 97) {
      const count = rows(roles, span, room), margin = span * 0.024;
      const { groups, tall, unit } = plan(roles, count, span, room / count);
      for (const [i, group] of groups.entries()) {
        const letters = setLine(count > 1 ? lines[i] : line, span, tall);
        yield { span, margin, tall, unit, letters, group, line: [...places(group, { letters, width: span, height: tall }, unit, margin)] };
      }
    }
  }
}

it.each(ENGINE2_MOODS)('finds everyone in %s something to stand on and to hide behind', mood => {
  for (const { span, margin, tall, unit, letters, group, line } of gigs(mood, [290, 420, 620])) {
    expect(line.map(([role]) => role)).toEqual(group);
    let edge = -margin;
    for (const [role, x] of line) {
      const where = `${role} at ${Math.round(x)} of ${span}`, room = MANNERS[role].room * unit;
      expect(footing(letters, x, tall), where).toBeLessThan(tall);
      expect(x - room * 0.45, where).toBeGreaterThan(edge - 0.01);
      edge = x + room * 0.45;
      // In the gap between two words, most of someone who waits would show.
      const bare = letters.slice(1).reduce((sum, letter, k) => {
        const end = letters[k].x + letters[k].width;
        return letter.x - end < tall * 0.06 ? sum : sum + Math.max(0, Math.min(letter.x, x + room * 0.42) - Math.max(end, x - room * 0.42));
      }, 0);
      expect(bare / room, where).toBeLessThan(0.25);
    }
    expect(edge).toBeLessThan(span + margin + 0.01);
  }
});

it.each(['I <3 U', 'Olga K', 'Zoe <3 Tom'])('leaves hardly a foot in the air on "%s"', text => {
  let hanging = 0;
  for (const mood of ENGINE2_MOODS) {
    for (const { tall, unit, letters, line } of gigs(mood, [290, 420, 620], wordOf(text))) {
      for (const [role, x] of line) {
        for (const side of [-1, 1]) {
          const foot = [0.08, 0.135, 0.19, 0.245, 0.3].map(part => footing(letters, x + side * part * MANNERS[role].room * unit, tall));
          if (!foot.includes(footing(letters, x, tall))) hanging++;
        }
      }
    }
  }
  // In a few small windows, the I is narrower than who stands on it.
  expect(hanging).toBeLessThan(4);
});

it.each(['A + B', '!?', 'I', 'Ann <3 Bo', 'MMMMMMMMMMMMMMMM', '- - -', "L'L.L", 'A B'])('leaves nobody without ground on "%s"', text => {
  for (const mood of ENGINE2_MOODS) {
    for (const { span, tall, letters, line } of gigs(mood, [560], wordOf(text))) {
      for (const [role, x] of line) expect(footing(letters, x, tall), `${role} of ${mood} at ${Math.round(x)} of ${span}`).toBeLessThan(tall);
    }
  }
});
