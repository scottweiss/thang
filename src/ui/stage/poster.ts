import { fromTake, type Take } from '../../engine2/take';
import type { Role } from '../../engine2/types';
import { MOODS } from '../moods';
import { bandName, marquee } from '../names';
import { castFor, lineup, type RGB } from './cast';
import { footing, setLine } from './lettering';
import { places, plan, type Ground } from './places';
import { MANNERS, Player } from './player';
import { SHADOW, TILE, type Paint } from './renderer';
import { paintFor } from './stage';

const WIDTH = 1200, HEIGHT = 1500, EDGE = 60;
/** Pixels per unit of those. */
const SHARP = 1.5;
/** When to press the shutter, in seconds after the start of a note. The
 * drummer looks best just before. */
const MOMENT: Record<Role, number> = { chord: 0.17, pulse: -0.02, arp: 0.05, bass: 0.13, lead: 0.3, pad: 1.2, color: 0.05 };

const css = (color: RGB) => `rgb(${color.map(value => Math.round(value * 255)).join(' ')})`;

function sheet(width: number, height: number): CanvasRenderingContext2D {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas.getContext('2d')!;
}

/** Someone in the middle of the best note of the night, looking at you. */
function perform(player: Player, aside: number): void {
  const { role } = player;
  const world = { now: 0, asleep: false, stirred: false, listening: false };
  player.settle(world);
  // Notes that lead up to it make the last one a high one.
  const tune = role === 'chord' ? [[60, 1], [64, 1], [67, 1], [71, 1]]
    : role === 'arp' ? [[60, 0.3], [62, 0.84], [65, 0.92], [68, 1]] : [[60, 0.3], [68, 1]];
  for (const [midi, time] of tune) player.hear({ role, sound: 'sd', midi, time, duration: 2, live: false });
  const pointer = { x: aside * player.unit, y: -MANNERS[role].brow * player.unit };
  for (let now = 0.1; now < 1 + MOMENT[role]; now += 1 / 60) player.update({ ...world, now, pointer }, 1 / 60);
}

/** A line of letters with their sides, and with some shade where someone stands. */
function block({ letters, width, height }: Ground, depth: number, paint: Paint, feet: { x: number; y: number; reach: number }[]): HTMLCanvasElement {
  const block = sheet(width * SHARP, (height + depth) * SHARP);
  const paths = letters.map(letter => new Path2D(letter.path));
  const lay = (color: RGB, up: number) => {
    block.fillStyle = css(color);
    paths.forEach((path, i) => {
      block.setTransform(SHARP, 0, 0, SHARP, letters[i].x * SHARP, (depth - up) * SHARP);
      block.fill(path, 'evenodd');
    });
  };
  for (let up = depth; up > 0; up -= 1 / SHARP) lay(paint.top, up);
  block.globalCompositeOperation = 'source-atop';
  const dark = paint.top.map((value, i) => value * (paint.face[i] * 0.75 + 0.12)) as RGB;
  const shade = block.createRadialGradient(0, 0, 0, 0, 0, 1);
  [0.8, 0.72, 0].forEach((alpha, i) => shade.addColorStop([0, 0.55, 1][i], css(dark).replace(')', ` / ${alpha})`)));
  for (const foot of feet) {
    block.setTransform(foot.reach * SHARP, 0, 0, depth * 0.62 * SHARP, foot.x * SHARP, (depth + foot.y) * SHARP);
    block.fillStyle = shade;
    block.fillRect(-1, -1, 2, 2);
  }
  block.globalCompositeOperation = 'source-over';
  lay(paint.face, 0);
  return block.canvas;
}

/** A gig poster for a take. `shoot` takes the picture of one player. */
export async function poster(take: Take, shoot: (player: Player, paint: Paint, unit: number) => Promise<HTMLCanvasElement>): Promise<HTMLCanvasElement> {
  const { moodName, voicing, key, tempo } = fromTake(take).getPiece();
  const art = MOODS[moodName], paint = paintFor(moodName), { word } = take, { lines } = marquee(moodName, word);
  const cast = castFor(moodName, take.seed, voicing);
  const page = sheet(WIDTH * SHARP, HEIGHT * SHARP);
  const span = WIDTH - 2 * EDGE;
  page.scale(SHARP, SHARP);
  page.fillStyle = art.wall;
  page.fillRect(0, 0, WIDTH, HEIGHT);

  const font = (size: number) => page.font = `700 ${size}px 'Familjen Grotesk', sans-serif`;
  const name = bandName(take.seed);
  page.fillStyle = art.ink;
  font(100);
  font(Math.min(112, 100 * span / page.measureText(name).width));
  page.fillText(name, EDGE - 5, EDGE + 78);
  font(36);
  page.textAlign = 'right';
  const [note, sign] = key.root;
  const root = note + (sign === '#' ? ' sharp' : sign ? ' flat' : '');
  page.fillText(`${word ? `Endless ${art.name}` : 'Live and endless'} in ${root} ${key.scaleType}, ${tempo} BPM`, WIDTH - EDGE, HEIGHT - EDGE - 4);
  const print = (ground: Ground, y: number, depth: number, feet: Parameters<typeof block>[3] = []) =>
    page.drawImage(block(ground, depth, paint, feet), EDGE, y - depth, ground.width, ground.height + depth);
  print({ letters: setLine('thang', 168, 40), width: 168, height: 40 }, HEIGHT - EDGE - 40, 9);

  const top = EDGE + 110, room = (HEIGHT - EDGE - 96 - top) / 2;
  const { groups, tall, unit, depth } = plan(lineup(voicing), 2, span, room);
  const size = [(TILE.right - TILE.left) * unit, (TILE.top - TILE.bottom) * unit] as const;
  const rows: { ground: Ground; face: number; band: { player: Player; picture: HTMLCanvasElement }[] }[] = [];
  for (const [i, group] of groups.entries()) {
    const ground = { letters: setLine(lines[i], span, tall), width: span, height: tall };
    const face = top + (i + 1) * room - tall;
    const row: typeof rows[number] = { ground, face, band: [] };
    for (const [role, x] of places(group, ground, unit, EDGE / 2)) {
      const player = new Player(role, cast.get(role)!);
      player.clock = x;
      perform(player, (span / 2 - x) / span);
      player.x = EDGE + x;
      player.y = face - depth * 0.42 + footing(ground.letters, x, tall);
      row.band.push({ player, picture: await shoot(player, paint, unit * SHARP) });
    }
    rows.push(row);
  }

  const put = (picture: HTMLCanvasElement, { x, y, lift }: Player, away = 0) => page.drawImage(picture,
    x + (TILE.left + SHADOW.x * away) * unit, y - (TILE.top + lift - SHADOW.y * away) * unit, ...size);
  for (const { player, picture } of rows.flatMap(row => row.band)) {
    const shadow = sheet(picture.width, picture.height);
    shadow.drawImage(picture, 0, 0);
    shadow.globalCompositeOperation = 'source-in';
    shadow.fillStyle = css(paint.shadow);
    shadow.fillRect(0, 0, picture.width, picture.height);
    put(shadow.canvas, player, 1);
  }
  for (const { ground, face, band } of rows) {
    print(ground, face, depth, band.filter(({ player }) => player.air < 0.3)
      .map(({ player: { x, y, manner } }) => ({ x: x - EDGE, y: y - face, reach: manner.room * 0.42 * unit })));
    for (const { player, picture } of band) put(picture, player);
  }
  return page.canvas;
}
