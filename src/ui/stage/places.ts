import type { Role } from '../../engine2/types';
import { footing, type Letter } from './lettering';
import { MANNERS } from './player';

const { max, min, abs, ceil, floor } = Math;
const clamp = (x: number, low: number, high: number) => max(low, min(high, x));

/** A line of letters to stand on. */
export interface Ground {
  letters: Letter[];
  width: number;
  height: number;
}

export interface Plan {
  /** Who stands on which line. */
  groups: Role[][];
  /** Height and depth of the letters. */
  tall: number;
  depth: number;
  /** Pixels per head. */
  unit: number;
}

const wide = (group: Role[]) => group.reduce((sum, role) => sum + MANNERS[role].room, 0);
const high = (group: Role[]) => max(...group.map(role => MANNERS[role].height));

/** The largest band for `count` lines of letters, each `span` wide and with `room` to stand up. */
export function plan(roles: Role[], count: number, span: number, room: number): Plan {
  const groups = split(roles, count);
  const least = clamp(room * 0.36, 34, span / 3.2);
  const unit = min(230, ...groups.map((group, i) => min(span / wide(group),
    // Heads on the lower line may reach in front of the letters above.
    (room - least + (i ? least * 0.35 : 0)) / (high(group) + 0.2))));
  // A long line-up leaves room above. Taller letters can have it.
  const tall = clamp(room - unit * (max(...groups.map(high)) + 0.6), least, min(room * 0.52, span / 2.4));
  return { groups, tall, unit, depth: clamp(unit * 0.2, 7, 44) };
}

/** On two lines if that makes the band larger. A bit less height does not bring
 * them back on one. */
export function rows(roles: Role[], span: number, room: number, now = 1): number {
  const gain = now > 1 ? 0.95 : 1.08;
  return span < 900 && plan(roles, 2, span, room / 2).unit > plan(roles, 1, span, room).unit * gain ? 2 : 1;
}

/** Two lines of about the same width. */
function split(roles: Role[], count: number): Role[][] {
  if (count < 2) return [roles];
  const cuts = roles.map((_, i) => [roles.slice(0, i), roles.slice(i)]).slice(1);
  return cuts.reduce((best, cut) => max(...cut.map(wide)) < max(...best.map(wide)) ? cut : best);
}

/** Possible places from one end of a line to the other. */
const STEPS = 300;

/** Where along the line everyone stands, with `margin` pixels to lean out at
 * either end. Of all the possible line-ups, this is the one with the least
 * trouble. */
export function places(group: Role[], ground: Ground, unit: number, margin: number): Map<Role, number> {
  const total = wide(group);
  const step = max(1, ground.width) / STEPS;
  const lean = floor(margin / step);
  // For each step: the best line-up so far that ends there or further left.
  let lines = Array.from({ length: STEPS + 2 * lean + 1 }, () => ({ trouble: 0, stands: [] as number[] }));
  let before = 0, elbow = 0;
  for (const role of group) {
    const { room } = MANNERS[role];
    const half = room * unit / 2;
    const wish = (before + room / 2) / total * ground.width;
    let best = { trouble: Infinity, stands: [] as number[] };
    lines = lines.map((_, i) => {
      const x = (i - lean) * step;
      if (x + half * 0.9 > ground.width + margin) return best;
      const doubt = abs(x - wish) / unit + doubts(ground, x, room * unit);
      // Elbows may touch. If there is no other way, they squeeze up.
      for (const [squeeze, price] of [[0.9, 0], [0.76, 3]]) {
        const others = lines[i - ceil((elbow + half) * squeeze / step)];
        const trouble = others ? others.trouble + doubt + price : Infinity;
        if (trouble < best.trouble) best = { trouble, stands: [...others.stands, x] };
      }
      return best;
    });
    before += room;
    elbow = half;
  }
  const { stands } = lines[lines.length - 1];
  return new Map(group.map((role, i) => [role, stands[i] ?? 0]));
}

/** From the ankle to the outer edge of a foot. */
const FOOT = [0.08, 0.135, 0.19, 0.245, 0.3];

/** What speaks against a place, as so many heads out of the way. There should
 * be something solid under both feet, or at least under the middle. And next
 * to the gap between two words, those who wait behind the letters would show
 * their feet. */
function doubts({ letters, height }: Ground, at: number, room: number): number {
  const top = (x: number) => footing(letters, x, height);
  const ground = top(at);
  // A toe over the edge is no trouble. A whole foot is.
  const hangs = (side: number) => (FOOT.filter(part => top(at + side * part * room) !== ground).length / FOOT.length) ** 2;
  const half = room * 0.42;
  let bare = 0;
  letters.slice(1).forEach(({ x }, i) => {
    const end = letters[i].x + letters[i].width;
    // Letters of one word are only a slit apart.
    if (x - end > height * 0.06) bare += max(0, min(x, at + half) - max(end, at - half));
  });
  return bare / half * 4 + (ground < height ? 7 * (hangs(-1) + hangs(1)) : 20);
}
