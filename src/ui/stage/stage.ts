import { gainFor, type Mix } from '../../engine2/mix';
import type { Transport } from '../../engine2/runtime';
import type { Role, Voicing } from '../../engine2/types';
import { heardSeconds, nowCycle, nowSeconds, onNote } from '../../strudel/bridge';
import type { NoteEvent } from '../../strudel/rack';
import { fromTake, type Take } from '../../engine2/take';
import type { Mood } from '../../types';
import { MOODS } from '../moods';
import { marquee } from '../names';
import { castFor, linear, lineup, screen, type Look, type RGB } from './cast';
import { engrave, footing, setLine } from './lettering';
import { Pace } from './pace';
import { places, plan, rows, type Ground } from './places';
import { MANNERS, Player, Spring, type World } from './player';
import { poster } from './poster';
import { Renderer, SHARPEST, TILE, type Paint } from './renderer';

const { max, min, abs, exp, round } = Math;
const clamp = (x: number, low: number, high: number) => max(low, min(high, x));

/** A section of the arrangement. */
export interface Part {
  /** Its first bar on the clock of the music. */
  at: number;
  /** Who plays in it. */
  roles: ReadonlySet<Role>;
  /** Everything leads up to this one. */
  peak: boolean;
}

/** What the band is doing. */
export interface Scene {
  mood: Mood;
  seed: number;
  /** What the letters say, if it is not the name of the mood. */
  word?: string;
  voicing: Voicing;
  mix: Mix;
  part: Part;
  /** The part after that, as soon as it is certain. */
  next?: Part;
  /** Seconds in a bar. */
  bar: number;
  status: Transport;
  /** How much of the pass is over, 0 to 1. */
  progress: number;
}

export interface Direction {
  /** Send someone away, or call them back. */
  toggle(role: Role): void;
  solo(role: Role): void;
  /** Percent, as in the mixer. */
  level(role: Role, percent: number): void;
  /** The letters are keys. `late` is how many milliseconds ago it was meant. */
  press(key: number, late: number): void;
  release(key: number): void;
  /** What to call someone. */
  title(role: Role): { name: string; sound: string };
  /** For those who hear the page instead of seeing it. */
  say(text: string): void;
}

/** One line of letters. */
interface Shelf extends Ground {
  keys: Spring[];
  /** Seconds until a letter comes up. */
  delay: number[];
  /** The first letter is this key. */
  first: number;
  left: number;
  depth: number;
  tall: Spring;
  baseline: Spring;
  /** Where the springs are going. */
  to: { tall: number; baseline: number };
}

/** A finger or a mouse button on one of the letters. */
interface Finger {
  /** Below zero between two letters. */
  key: number;
  /** Where and when it came down. */
  x: number;
  y: number;
  at: number;
  /** Set for as long as this may turn into a swipe. */
  doubt?: ReturnType<typeof setTimeout>;
}

/** Milliseconds until a finger that stays put is no longer about to scroll,
 * and pixels that it may slip and still mean a tap. */
const SWIPE = 110, SLIP = 8;
/** Clay pixels for the whole band, per square head. A phone has small heads
 * and can afford them sharp. A wall of a screen can not. */
const CLAY = 180_000;
/** After a minute of sleep nobody is watching, and the picture stops. */
const DEEP_SLEEP = 60_000;
/** A plain z. The one from the alphabet turns into an n when it is small. */
const SNORE = engrave([{ path: 'M0 0H15V5L7.5 11H15V16H0V11L7.5 5H0z', x: 0 }], 15, 16, 4).repeat(2);

export function paintFor(mood: Mood): Paint {
  const { wall, face, top, gum, done } = MOODS[mood];
  // A shadow on colored paper is a deeper shade of the paper, not a gray one.
  const shadow = screen(wall).map(value => value * (0.7 + 0.2 * value)) as RGB;
  return { wall: linear(wall), floor: linear(top), gum: linear(gum), face: screen(face), done: screen(done), top: screen(top), shadow };
}

/** The band on the letters of its own name. */
export class Stage {
  private renderer?: Renderer;
  private players: Player[] = [];
  private shelves: Shelf[] = [];
  private buttons = new Map<Role, HTMLButtonElement>();
  private paint!: Paint;
  private scene?: Scene;
  private unit = new Spring(0, 130, 22);
  private calm = matchMedia('(prefers-reduced-motion: reduce)');
  private pointer?: { x: number; y: number; at: number };
  private star?: { player: Player; since: number };
  private stirred = false;
  /** When someone last did anything here. */
  private stirredAt = 0;
  private hovered = -1;
  private fingers = new Map<number, Finger>();
  private frame = 0;
  private last = 0;
  /** The audio clock at the last look, and for how long it has stood still. */
  private heard = 0;
  private hush = 0;
  private pace = new Pace();
  /** Clay pixels per CSS pixel, if the machine keeps up. */
  private detail = 1;
  private width = 0;
  private height = 0;
  private cast: HTMLElement;
  /** Pixels per head once everything has settled. */
  private target = 100;
  private groups: Role[][] = [];
  /** The first letters stand. The band comes on after that. */
  private risen = false;
  private open = false;
  private since = 0;
  /** The stage has another size since the last frame. */
  private resized = false;
  /** It is not scrolled out of the window. */
  private seen = true;
  /** A picture was developed since the last frame. */
  private busy = false;
  private nod?: ReturnType<typeof setTimeout>;
  /** Everyone sleeps and nothing moves much. */
  private restful = false;
  /** The lights of the peak are on. */
  private lit = false;
  /** What the microphone hears. */
  voice?: World['voice'];
  private snoring = false;
  /** The last picture on order. */
  private darkroom: Promise<unknown> = Promise.resolve();
  private canvas = document.createElement('canvas');

  constructor(private host: HTMLElement, private direction: Direction) {
    const { canvas } = this;
    canvas.setAttribute('aria-hidden', 'true');
    this.cast = document.createElement('div');
    this.cast.className = 'cast';
    this.cast.setAttribute('role', 'group');
    this.cast.setAttribute('aria-label', 'The band');
    host.prepend(canvas, this.cast);
    try {
      this.renderer = new Renderer(canvas, () => this.layout(true));
    } catch {
      this.simplify();
    }
    // Another size empties the canvas. That has to wait for the next frame, or
    // the page would be painted without the letters first.
    new ResizeObserver(() => {
      if (!this.renderer) return this.layout();
      this.resized ||= host.clientWidth !== this.width || host.clientHeight !== this.height;
      this.invalidate();
    }).observe(host);
    new IntersectionObserver(entries => {
      this.seen = entries[entries.length - 1].isIntersecting;
      this.invalidate();
    }).observe(host);
    // A browser that has had enough does not give the context back.
    let patience: ReturnType<typeof setTimeout> | undefined;
    const wait = () => {
      clearTimeout(patience);
      patience = setTimeout(() => { if (this.renderer?.lost && !document.hidden) this.simplify(); }, 5000);
    };
    canvas.addEventListener('webglcontextlost', wait);
    document.addEventListener('visibilitychange', wait);
    this.calm.addEventListener('change', () => this.pose());
    onNote(note => this.hear(note));
    this.listen();
  }

  /** No clay here. Large letters with name tags have to do. */
  private simplify(): void {
    this.renderer = undefined;
    this.canvas.remove();
    this.host.classList.add('plain');
    this.layout(true);
  }

  /** Nothing moves by itself, for people who asked for that. */
  private get still(): boolean {
    return this.calm.matches;
  }

  private get asleep(): boolean {
    return !['loading', 'playing', 'listening'].includes(this.scene!.status);
  }

  /** On the letters, or waiting behind them. Before the first note the whole
   * band can be seen, and nobody wants to miss someone who hums. */
  private up(role: Role): boolean {
    const { part, status, progress } = this.scene!;
    return part.roles.has(role) || status === 'listening' || !progress && this.asleep;
  }

  private light(lit: boolean): void {
    if (lit !== this.lit) this.host.classList.toggle('lit', this.lit = lit);
  }

  update(scene: Scene): void {
    const old = this.scene;
    this.scene = scene;
    this.stirredAt = performance.now();
    this.restful = false;
    const mood = old?.mood !== scene.mood;
    if (mood) {
      this.paint = paintFor(scene.mood);
      this.players = [];
    }
    if (mood || old.seed !== scene.seed) this.recast(mood, Boolean(old));
    else if (old.voicing !== scene.voicing) this.dress();
    if (mood) this.layout(true);
    else if (old.word !== scene.word) this.layout(false, true);
    const turn = old?.status !== scene.status;
    if (turn && (scene.status === 'ready' || scene.status === 'listening')) {
      for (const player of this.players) player.forget();
    }
    for (const player of this.players) {
      if (player.leaving) continue;
      const { role, active, muted, silenced, level } = player;
      const { solo } = scene.mix;
      if (turn && scene.status === 'loading') player.greet();
      player.active = this.up(role);
      player.muted = scene.mix.muted.includes(role) && solo !== role;
      player.silenced = !gainFor(scene.mix, role);
      player.level = (scene.mix.levels[role] ?? 100) / 100;
      if (turn || active !== player.active || muted !== player.muted || silenced !== player.silenced || level !== player.level) player.posed = false;
      const button = this.buttons.get(role)!;
      const on = String(gainFor(scene.mix, role) > 0);
      if (button.getAttribute('aria-pressed') !== on) button.setAttribute('aria-pressed', on);
      button.classList.toggle('up', player.active);
    }
    if (this.still && (mood || old.seed !== scene.seed || old.status !== scene.status || old.mix !== scene.mix
      || old.voicing !== scene.voicing || old.part.roles !== scene.part.roles || abs(old.progress - scene.progress) > 0.004)) this.invalidate();
    else if (!this.still && !this.frame) this.invalidate();
    if (this.still && abs((old?.progress ?? 0) - scene.progress) <= 0.004 && old) scene.progress = old.progress;
    // Otherwise they come on with the beat, see below.
    if (this.still || !this.renderer) this.light(scene.status === 'playing' && scene.part.peak);
  }

  /** Someone is about to press play. Sleepers open an eye. */
  stir(stirred: boolean): void {
    // The pointer may stay on the button for hours.
    clearTimeout(this.nod);
    if (stirred) this.nod = setTimeout(() => this.stir(false), 5000);
    this.stirred = stirred;
    this.restful = false;
    this.host.classList.toggle('stirred', stirred);
    this.pose();
  }

  /** With reduced motion, everyone takes up a new pose for the next picture. */
  private pose(): void {
    for (const player of this.players) player.posed = false;
    this.invalidate();
  }

  /** Another take, another band. */
  private recast(mood: boolean, change: boolean): void {
    const { scene } = this;
    if (!scene) return;
    const cast = castFor(scene.mood, scene.seed, scene.voicing);
    // Without the clay nobody would see them off.
    if (!this.renderer) this.players = [];
    this.players.forEach((player, i) => { if (!player.leaving) player.leave(i * 0.035); });
    const roles = lineup(scene.voicing);
    roles.forEach((role, i) => {
      const player = new Player(role, cast.get(role)!);
      player.active = this.up(role);
      // They climb on from behind, as soon as there is something to stand on.
      player.enter((!change ? 0.05 : mood ? 0.55 : 0.3) + i * 0.07);
      this.players.push(player);
    });
    this.star = undefined;
    const held = this.cast.contains(document.activeElement) ? (document.activeElement as HTMLElement).dataset.role : undefined;
    this.cast.replaceChildren(...roles.map((role, i) => {
      const button = document.createElement('button');
      button.className = 'thang';
      button.dataset.role = role;
      const { name } = this.direction.title(role);
      button.setAttribute('aria-label', name);
      button.innerHTML = `<span>${name}</span><i style="--turn:${i}">${SNORE}</i>`;
      this.buttons.set(role, button);
      return button;
    }));
    // Whoever has the same job now takes over the focus.
    if (held) (this.cast.querySelector<HTMLElement>(`[data-role=${held}]`) ?? this.cast.querySelector('button'))!.focus({ preventScroll: true });
    this.place(!change || mood);
  }

  /** Same player, other instrument. */
  private dress(): void {
    const { scene } = this;
    if (!scene) return;
    const cast = castFor(scene.mood, scene.seed, scene.voicing);
    for (const player of this.players) if (!player.leaving) player.look = cast.get(player.role) ?? player.look;
  }

  private hear(note: NoteEvent): void {
    this.players.find(player => player.role === note.role && !player.leaving)?.hear(note);
  }

  /** Letters as wide as the page, and a band as large as the room allows. */
  private layout(fresh = false, other = false): void {
    const { scene, renderer, host } = this;
    if (!scene || !host.clientWidth) return;
    const style = getComputedStyle(host);
    const width = host.clientWidth, height = host.clientHeight;
    const left = parseFloat(style.paddingLeft), head = parseFloat(style.paddingTop);
    const span = width - left - parseFloat(style.paddingRight);
    const snap = fresh || width !== this.width || !this.shelves.length;
    this.width = width;
    this.height = height;
    // The canvas is empty now, however deep everyone sleeps.
    this.stirredAt = performance.now();
    renderer?.resize(width, max(height, innerHeight));

    const roles = lineup(scene.voicing);
    // A notice takes a strip of the stage, but sends nobody to another line.
    const count = rows(roles, span, height - head + (parseFloat(style.getPropertyValue('--notice')) || 0), snap ? 1 : this.shelves.length);
    const room = (height - head) / count;
    const { groups, unit, depth, ...best } = plan(roles, count, span, room);
    // Without the clay, name tags are all that stands on the letters.
    const tall = renderer ? best.tall : room - 50;
    const { line, lines: both } = marquee(scene.mood, scene.word);
    const lines = groups.length > 1 ? both : [line];
    if (snap) this.unit.value = unit;
    this.target = unit;
    this.detail = min(2, devicePixelRatio, Math.sqrt(CLAY / max(1, roles.length)) / unit);

    let first = 0;
    const old = this.shelves;
    this.shelves = lines.map((text, i) => {
      const letters = setLine(text, span, tall);
      const baseline = height - (groups.length - 1 - i) * room;
      const before = old.length === lines.length ? old[i] : undefined;
      const shelf: Shelf = {
        letters, first, left, width: span, height: tall, depth,
        keys: letters.map((_, k) => before?.keys[k] && !fresh ? before.keys[k] : new Spring(fresh ? tall + depth : 0, 420, 21)),
        // With another mood, they wait for the wall behind them.
        delay: letters.map((_, k) => fresh ? (old.length ? 0.16 : 0) + 0.045 * (first + k) : before?.delay[k] ?? 0),
        tall: new Spring(snap || !before ? tall : before.tall.value, 150, 21),
        baseline: new Spring(snap || !before ? baseline : before.baseline.value, 150, 21),
        to: { tall, baseline },
      };
      first += letters.length;
      // Another word goes through the letters like a wave.
      if (other) shelf.keys.forEach((key, k) => {
        key.velocity += unit * 5;
        shelf.delay[k] = 0.035 * (shelf.first + k);
      });
      renderer?.bake(i, letters, span, tall, depth);
      return shelf;
    });
    if (!renderer) {
      host.querySelectorAll('.sign').forEach(old => old.remove());
      this.shelves.forEach(({ letters, to }) => {
        host.insertAdjacentHTML('beforeend', engrave(letters, span, tall, round(depth)));
        (host.lastElementChild as SVGElement).style.cssText = `left:${left}px;top:${to.baseline - tall - round(depth)}px`;
      });
    }
    this.groups = groups;
    this.place(snap);
    this.invalidate();
  }

  /** Give everyone a place on the letters. */
  private place(snap: boolean): void {
    const { shelves, target: unit } = this;
    if (!shelves.length) return;
    this.groups.forEach((group, row) => {
      const shelf = shelves[row];
      for (const [role, x] of places(group, shelf, unit, shelf.left)) {
        const { room, height, nap } = MANNERS[role];
        const sink = footing(shelf.letters, x, shelf.height);
        for (const player of this.players) {
          if (player.role !== role) continue;
          player.row = row;
          player.slot = x;
          if (snap || !player.placed) {
            player.x = shelf.left + x;
            player.sink = sink / shelf.height;
          }
          player.placed = true;
        }
        const button = this.buttons.get(role);
        if (!button) continue;
        // Without the clay there is only a name tag to click on.
        const wide = min(room * unit, shelf.width / group.length), high = this.renderer ? height * unit : 44;
        button.style.cssText = `width:${round(wide)}px;height:${round(high)}px;transform:translate(${round(shelf.left + x - wide / 2)}px,${
          round(shelf.to.baseline - shelf.height - shelf.depth * 0.4 + sink - high)}px);--mouth:${
          round((nap + 0.42) * unit)}px;--size:${clamp(unit / 100, 0.45, 1.3).toFixed(2)}`;
      }
    });
  }

  private invalidate(): void {
    // The pictures on the buttons need the clay, even with the stage out of sight.
    if (!this.frame && this.renderer && (this.seen || !this.renderer.complete)) this.frame = requestAnimationFrame(this.draw);
  }

  private draw = (time: number): void => {
    this.frame = 0;
    try {
      this.show(time);
    } catch (error) {
      console.error(error);
      this.simplify();
    }
  };

  private show(time: number): void {
    const { renderer, scene } = this;
    if (!renderer || renderer.lost || !scene) return;
    const { asleep } = this;
    const { status, part, next, bar } = scene;
    const elapsed = time - this.last;
    // Another display can have sharper pixels at the same size.
    const resized = this.resized || renderer.dpr !== min(SHARPEST, devicePixelRatio);
    if (!resized && this.restful && time - this.stirredAt > DEEP_SLEEP) return;
    const waiting = !renderer.complete;
    if (!this.still || waiting) this.invalidate();
    // Half of the frames will do on a screen that shows 120 a second, and
    // twenty for a band that only breathes.
    if (!renderer.legible || !this.still && this.open && elapsed < (this.restful ? 47 : 9.5)) return;
    if (resized) {
      this.resized = false;
      this.layout();
    }
    this.last = time;
    this.since ||= time;
    if (!this.still && !asleep && !waiting && !this.busy) this.pace.tick(elapsed);
    this.busy = false;
    renderer.detail = this.detail * (this.still ? 1 : this.pace.share);
    const dt = min(0.05, elapsed / 1000);

    const now = heardSeconds();
    this.hush = now === this.heard ? this.hush + dt : 0;
    this.heard = now;
    // Bars as they come out of the speakers
    const playing = status === 'playing', at = nowCycle() - (nowSeconds() - now) / bar;
    // After a jump, the old part goes on until the next beat.
    const coming = at < part.at ? part : next;
    if (!this.still) this.light(playing && (part.peak && at >= part.at || Boolean(next?.peak) && at >= next!.at));
    const world: World = {
      now,
      // A pause can come in the middle of a note, and that must not go on.
      silent: this.hush > 0.1,
      beat: playing ? at * 4 : undefined,
      next: playing && coming ? { ...coming, in: (coming.at - at) * bar } : undefined,
      asleep,
      stirred: this.stirred,
      listening: status === 'listening',
      voice: this.voice,
      pointer: this.pointer && time - this.pointer.at < 3500 ? this.pointer : undefined,
      star: this.soloist(time),
    };
    this.unit.to(this.target, dt);
    if (this.still) this.unit.value = this.target;
    for (const player of this.players) {
      player.unit = this.unit.value;
      if (!this.open || !renderer.can(player.role)) continue;
      const alone = scene.mix.solo;
      const shade = alone && alone !== player.role && !player.leaving ? 0.5 : 0;
      if (this.still) {
        if (!player.posed) player.settle(world);
        player.shade = shade;
      } else {
        player.update(world, dt);
        player.shade += (shade - player.shade) * (1 - exp(-dt / 0.15));
      }
    }
    this.players = this.players.filter(player => !player.gone);

    let moving = false;
    const played = clamp(scene.progress, 0, 1) * this.shelves.length;
    const down = new Set([...this.fingers.values()].map(finger => finger.key));
    const lines = this.shelves.map((shelf, i) => {
      const { letters, keys, delay, height, depth, first, left } = shelf;
      const crew = this.players.filter(player => player.row === i);
      for (const player of crew) {
        if (player.thud && !this.still) {
          const key = letters.findIndex(l => player.x - left <= l.x + l.width + 2);
          if (key >= 0) keys[key].velocity += player.thud * this.unit.value * 1.35;
        }
        player.thud = 0;
      }
      const drop = letters.map((_, k) => {
        const key = first + k;
        if (this.still) return 0;
        delay[k] -= dt;
        const rest = down.has(key) ? this.unit.value * 0.13 : this.hovered === key ? -this.unit.value * 0.035 : 0;
        if (delay[k] > 0 || abs(keys[k].value - rest) > 1 || abs(keys[k].velocity) > 5) moving = true;
        if (delay[k] > 0) return keys[k].value;
        return keys[k].value > height ? keys[k].to(rest, dt) : clamp(keys[k].to(rest, dt), -depth * 1.5, max(depth * 1.6, keys[k].value - 1));
      });
      const settle = this.still ? 1 : dt;
      const tall = this.still ? shelf.to.tall : shelf.tall.to(shelf.to.tall, settle);
      const baseline = this.still ? shelf.to.baseline : shelf.baseline.to(shelf.to.baseline, settle);
      const stretch = tall / height;
      // Straight across, even if there is a gap between two letters on the way.
      const way = this.still ? 1 : 1 - exp(-dt / 0.12);
      for (const player of crew) {
        player.x += (left + player.slot - player.x) * way;
        player.sink += (footing(letters, player.slot, height) / height - player.sink) * way;
        const x = player.x - left;
        const key = letters.findIndex(l => x <= l.x + l.width + 2);
        player.give = drop[key] ?? 0;
        // Behind a hyphen there is not much to hide behind. In cartoons it is enough.
        player.floor = baseline - (height - (letters[key]?.hem ?? height)) * stretch;
        player.y = baseline - (height + depth) * stretch + (player.sink * height + depth * 0.58) * stretch;
      }
      return { shelf, crew, row: { letters, height, depth, left, baseline, tall, drop, played: left + shelf.width * clamp(played - i, 0, 1) } };
    });

    const everyone = this.open ? this.players.filter(player => renderer.can(player.role)) : [];
    renderer.model(everyone, this.paint);
    renderer.begin();
    renderer.shadows(everyone, this.paint);
    lines.forEach(({ crew, row }, i) => {
      const front = crew.filter(player => player.front);
      renderer.players(crew.filter(player => !player.front));
      renderer.row(i, row, front, this.paint);
      renderer.players(front);
    });

    // First the letters rise, then the page holds its breath while the driver
    // gets the clay ready, and then the band climbs on.
    this.risen ||= !moving || time - this.since > 1200;
    if (waiting && (this.still || this.risen)) renderer.prepare();
    if (!this.open && (!waiting || time - this.since > 4000)) {
      this.open = true;
      this.invalidate();
    }
    const deepest = this.open ? min(1, ...this.players.map(player => player.slumber)) : 0;
    this.restful = asleep && !this.still && !waiting && !moving && !this.stirred && deepest > 0.97;
    const snoring = asleep && (this.still ? !waiting : deepest > 0.6);
    if (snoring !== this.snoring) this.host.classList.toggle('snoring', this.snoring = snoring);
    if (snoring) this.cast.style.setProperty('--night', `${(time / 1000).toFixed(2)}s`);
  }

  /** Pictures are developed one per frame, so that the show can go on. They
   * wait for the clay, at the start and after the graphics were lost. */
  private develop<T>(work: () => T, wanted = () => true): Promise<T> {
    const done = this.darkroom.then(async () => {
      do {
        if (!this.renderer || !wanted()) throw new Error('Nobody is looking any more');
        await new Promise(requestAnimationFrame);
      } while (!this.renderer?.complete);
      this.busy = true;
      return work();
    });
    this.darkroom = done.catch(() => {});
    return done;
  }

  /** One player asleep and awake, for the button of a mood. */
  sketch(mood: Mood): Promise<HTMLCanvasElement[]> {
    const [role, seed] = MOODS[mood].star;
    const cast = [...castFor(mood, seed, { [role]: { sound: '', gain: 1 } })];
    return Promise.all([false, true].map(awake => this.develop(() => this.picture(mood, cast, 104, 84, awake))));
  }

  /** The whole band of a take, for the library. */
  photograph(take: Take, wanted: () => boolean): Promise<HTMLCanvasElement> {
    return this.develop(() => {
      const { moodName, voicing } = fromTake(take).getPiece();
      return this.picture(moodName, [...castFor(moodName, take.seed, voicing)], 512, 100, true);
    }, wanted);
  }

  /** Something to hang on a wall. There is none without the clay. */
  poster(take: Take): Promise<HTMLCanvasElement> | undefined {
    return this.renderer && poster(take, (player, paint, unit) => this.develop(() => this.renderer!.portrait(player, paint, unit)));
  }

  private picture(mood: Mood, cast: [Role, Look][], width: number, height: number, awake: boolean): HTMLCanvasElement {
    const sharp = 2;
    const canvas = document.createElement('canvas');
    canvas.width = width * sharp;
    canvas.height = height * sharp;
    const context = canvas.getContext('2d')!;
    const wide = cast.reduce((sum, [role]) => sum + MANNERS[role].room, 0);
    const unit = min((width - 4) / wide, height / (max(...cast.map(([role]) => MANNERS[role].tall)) + 0.25));
    let at = (width - wide * unit) / 2;
    cast.forEach(([role, look], i) => {
      const player = new Player(role, look);
      player.clock = i * 7;
      player.settle({ now: 0, asleep: !awake, stirred: false, listening: false });
      const picture = this.renderer!.portrait(player, paintFor(mood), unit * sharp);
      const room = MANNERS[role].room * unit;
      context.drawImage(picture, round((at + room / 2 + TILE.left * unit) * sharp), canvas.height - picture.height);
      at += room;
    });
    return canvas;
  }

  /** Everyone looks at whoever carries the tune. */
  private soloist(time: number): Player | undefined {
    const { players, scene, star } = this;
    const solo = scene?.mix.solo;
    if (solo) return players.find(player => player.role === solo);
    if (star && players.includes(star.player) && time - star.since < 1600) return star.player;
    const player = (['lead', 'color', 'arp', 'chord'] as Role[]).map(role =>
      players.find(p => p.role === role && p.active && p.sounding && !p.muted)).find(Boolean);
    this.star = player && { player, since: time };
    return player;
  }

  /** Which letter is at a point of the stage. */
  private keyAt(x: number, y: number): number {
    for (const { letters, left, first, height, depth, to } of this.shelves) {
      if (y > to.baseline || y < to.baseline - height - depth) continue;
      // Nobody aims for the slit between two letters.
      const at = x - left, slit = 1 + height * 0.02;
      const i = letters.findIndex(l => at >= l.x - slit && at <= l.x + l.width + slit);
      if (i >= 0) return first + i;
    }
    return -1;
  }

  private listen(): void {
    const { host, cast, direction } = this;
    const local = (event: PointerEvent) => {
      const box = host.getBoundingClientRect();
      return { x: event.clientX - box.left, y: event.clientY - box.top };
    };
    for (const type of ['pointermove', 'pointerdown', 'keydown', 'focus']) addEventListener(type, () => {
      this.stirredAt = performance.now();
      if (!this.still || this.renderer?.dpr !== min(SHARPEST, devicePixelRatio)) this.invalidate();
    }, { passive: true });
    addEventListener('pointermove', event => {
      const { x, y } = local(event);
      this.pointer = y < this.height + 300 ? { x, y, at: performance.now() } : undefined;
    }, { passive: true });

    // The name is an instrument.
    const { fingers } = this;
    const press = (finger: Finger) => {
      clearTimeout(finger.doubt);
      const late = finger.doubt ? performance.now() - finger.at : 0;
      finger.doubt = undefined;
      if (finger.key >= 0) direction.press(finger.key, late);
    };
    const wait = (finger: Finger) => {
      clearTimeout(finger.doubt);
      finger.doubt = setTimeout(press, SWIPE, finger);
    };
    // Another finger may hold the same letter.
    const release = (key: number) => {
      if (key >= 0 && ![...fingers.values()].some(finger => finger.key === key && !finger.doubt)) direction.release(key);
    };
    const lift = (id: number, meant: boolean) => {
      const finger = fingers.get(id);
      if (!finger) return;
      fingers.delete(id);
      // A tap was quicker than the doubt about it.
      if (finger.doubt && meant) press(finger);
      clearTimeout(finger.doubt);
      if (!finger.doubt) release(finger.key);
    };
    // Between two letters there is nothing to hear, but the run goes on.
    const slide = (finger: Finger | undefined, key: number) => {
      if (!finger || finger.key === key) return;
      const from = finger.key;
      finger.key = key;
      if (finger.doubt) return;
      release(from);
      press(finger);
    };
    const touch = (event: PointerEvent) => {
      const { x, y } = local(event);
      const key = (event.target as Element).closest('button, a, input') ? -1 : this.keyAt(x, y);
      this.hovered = event.pointerType === 'mouse' ? key : -1;
      host.classList.toggle('playable', key >= 0);
      const finger = fingers.get(event.pointerId);
      if (finger?.doubt) {
        const along = abs(y - finger.y), across = abs(x - finger.x);
        // On its way up or down the page.
        if (along > max(SLIP, across)) return lift(event.pointerId, false);
        // On its way across the letters, and this is the first of them.
        if (across > SLIP) press(finger);
        // Maybe setting out for the page. Wait until it rests, but not forever: fingers tremble.
        else if (along > SLIP / 2 && performance.now() - finger.at < SWIPE * 2) wait(finger);
      }
      if (event.type === 'pointerdown') {
        if (key < 0 || event.button) return;
        const fresh: Finger = { key, x, y, at: performance.now() };
        fingers.set(event.pointerId, fresh);
        if (event.pointerType === 'touch') wait(fresh);
        else press(fresh);
      } else slide(finger, key);
    };
    host.addEventListener('pointerdown', touch);
    host.addEventListener('pointermove', touch);
    host.addEventListener('pointerleave', event => {
      this.hovered = -1;
      slide(fingers.get(event.pointerId), -1);
    });
    addEventListener('pointerup', event => lift(event.pointerId, true));
    addEventListener('pointercancel', event => lift(event.pointerId, false));
    // A menu or another window swallows the end of a press.
    const silence = () => { for (const id of [...fingers.keys()]) lift(id, false); };
    addEventListener('blur', silence);
    host.addEventListener('contextmenu', event => {
      if ((event as PointerEvent).pointerType === 'touch') event.preventDefault();
      else silence();
    });

    // A click sends a player away or calls it back. Dragging makes it louder.
    let drag: { role: Role; y: number; level: number; moved: boolean; button: HTMLElement } | undefined;
    const tell = (button: HTMLElement) => {
      const role = button.dataset.role as Role;
      const { name, sound } = direction.title(role);
      const { mix } = this.scene!;
      const tag = button.firstElementChild as HTMLElement;
      tag.textContent = drag?.moved ? `${name} ${mix.levels[role] ?? 100}%`
        : `${name} · ${mix.solo === role ? 'solo' : gainFor(mix, role) ? sound : mix.solo ? 'silent' : 'muted'}`;
      // Nobody at the edge may lose half of it.
      tag.style.marginLeft = '';
      const { left, right } = tag.getBoundingClientRect();
      tag.style.marginLeft = `${round(max(6 - left, 0) + min(host.clientWidth - 6 - right, 0))}px`;
    };
    const buttonOf = (event: Event) => (event.target as Element).closest<HTMLButtonElement>('.thang');
    for (const type of ['pointerover', 'focusin']) cast.addEventListener(type, event => {
      const button = buttonOf(event);
      if (button) tell(button);
    });
    for (const type of ['pointerout', 'focusout']) cast.addEventListener(type, event => {
      const button = buttonOf(event);
      if (!button || button.matches(':hover, :focus')) return;
      const tag = button.firstElementChild as HTMLElement;
      tag.textContent = direction.title(button.dataset.role as Role).name;
      tag.style.marginLeft = '';
    });
    cast.addEventListener('pointerdown', event => {
      const button = buttonOf(event);
      if (!button || event.button || event.pointerType === 'touch') return;
      const role = button.dataset.role as Role;
      drag = { role, y: event.clientY, level: this.scene?.mix.levels[role] ?? 100, moved: false, button };
      button.setPointerCapture(event.pointerId);
    });
    cast.addEventListener('pointermove', event => {
      if (!drag) return;
      // The end of the drag got lost, in a menu for example.
      if (!event.buttons) return drop();
      const by = drag.y - event.clientY;
      if (abs(by) > 5) drag.moved = true;
      if (!drag.moved) return;
      direction.level(drag.role, round(clamp(drag.level + by / this.target * 70, 0, 150)));
      tell(drag.button);
    });
    let dragged = false;
    const drop = () => {
      dragged = Boolean(drag?.moved);
      const button = drag?.button;
      drag = undefined;
      if (button) tell(button);
    };
    cast.addEventListener('pointerup', drop);
    cast.addEventListener('pointercancel', drop);
    let soloed: Role | undefined;
    cast.addEventListener('click', event => {
      const button = buttonOf(event);
      if (event.detail < 2) soloed = this.scene?.mix.solo;
      if (button && !dragged) direction.toggle(button.dataset.role as Role);
      if (button) tell(button);
      dragged = false;
    });
    cast.addEventListener('dblclick', event => {
      const button = buttonOf(event);
      if (!button) return;
      const role = button.dataset.role as Role;
      // The two clicks it is made of have already ended a solo.
      if (role !== soloed) direction.solo(role);
      tell(button);
    });
    cast.addEventListener('keydown', event => {
      const button = buttonOf(event);
      if (!button || event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
      event.preventDefault();
      const role = button.dataset.role as Role;
      direction.level(role, clamp((this.scene?.mix.levels[role] ?? 100) + (event.key === 'ArrowUp' ? 5 : -5), 0, 150));
      const text = `${direction.title(role).name} ${this.scene?.mix.levels[role] ?? 100}%`;
      button.firstElementChild!.textContent = text;
      direction.say(text);
    });
  }
}
