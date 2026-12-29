import type { Role } from '../../engine2/types';
import type { NoteEvent } from '../../strudel/rack';
import type { Look } from './cast';

const { max, min, sin, exp, abs, sqrt, floor, random, PI } = Math;
const clamp = (x: number, low: number, high: number) => max(low, min(high, x));
/** The share of the way to go in `dt`, whatever the frame rate. */
const glide = (dt: number, seconds: number) => 1 - exp(-dt / seconds);

export class Spring {
  velocity = 0;
  constructor(public value: number, private stiffness: number, private damping: number) {}

  to(target: number, dt: number): number {
    for (let left = dt; left > 1e-4; left -= 1 / 120) {
      const h = min(left, 1 / 120);
      this.velocity += ((target - this.value) * this.stiffness - this.velocity * this.damping) * h;
      this.value += this.velocity * h;
    }
    return this.value;
  }
}

interface Manner {
  /** Width on the letters, in heads. */
  room: number;
  /** The height of the eyes above the feet, and what is left of that in its sleep. */
  brow: number;
  nap: number;
  /** The highest it gets on stage, and at rest with a hat on. */
  height: number;
  tall: number;
  /** Seconds for the shock of a note to die away. */
  ring: number;
  /** How far it crouches before a note, how hard it lets go, how high it hops. */
  crouch: number;
  release: number;
  hop: number;
  /** How hard it lands on the letter below. */
  weight: number;
  /** A resting lid, from 0 (open) to 1. */
  lid: number;
  /** How far a held note lifts it off its feet. */
  float?: number;
}

export const MANNERS: Record<Role, Manner> = {
  chord: { room: 2.2, brow: 1.05, nap: 0.78, height: 2.1, tall: 1.95, ring: 0.2, crouch: 0.5, release: 2.6, hop: 0, weight: 0.35, lid: 0.16 },
  pulse: { room: 2.25, brow: 1.2, nap: 1, height: 2.3, tall: 2.3, ring: 0.085, crouch: 0.16, release: 2.2, hop: 0, weight: 0.5, lid: 0.12 },
  arp: { room: 1.45, brow: 1.65, nap: 0.75, height: 2.35, tall: 2.35, ring: 0.13, crouch: 0.08, release: 0.8, hop: 0, weight: 0.12, lid: 0.1 },
  bass: { room: 2.05, brow: 0.86, nap: 0.76, height: 1.75, tall: 2.15, ring: 0.18, crouch: 0.55, release: 6.2, hop: 0.02, weight: 0.8, lid: 0.26 },
  lead: { room: 1.6, brow: 1.42, nap: 0.75, height: 2.6, tall: 2.25, ring: 0.2, crouch: 0.42, release: 4.4, hop: 0, weight: 0.3, lid: 0.12 },
  pad: { room: 2.35, brow: 0.5, nap: 0.42, height: 1.95, tall: 2, ring: 0.6, crouch: 0.12, release: 1.2, hop: 0, weight: 0.12, lid: 0.48, float: 0.28 },
  color: { room: 1.75, brow: 0.78, nap: 0.28, height: 1.9, tall: 1.5, ring: 0.34, crouch: 0.7, release: 5, hop: 0.55, weight: 0.3, lid: 0.08 },
};

const DRUMS: [RegExp, number][] = [[/^bd/, 0], [/^(sd|cp|rim|sn)/, 1], [/^(hh|oh|ch|cr|rd)/, 2]];
const GRAVITY = 26;

class Voice {
  hit = 0;
  hold = 0;
  pitch = 0;
  onset = -9;
  /** What it sings, or sang. */
  note?: NoteEvent;
  /** Notes that are on their way to this voice. */
  next = Infinity;
}

/** What the player can see and hear around it. */
export interface World {
  /** Seconds on the clock of what is audible. */
  now: number;
  /** That clock stands still, and nothing sounds. */
  silent?: boolean;
  /** Position in quarter notes while the band plays. */
  beat?: number;
  asleep: boolean;
  /** Half awake: something is about to happen. */
  stirred: boolean;
  /** Someone hums. Everybody listens. */
  listening: boolean;
  /** How loud, 0 to 1, and how high, -1 to 1. */
  voice?: { level: number; pitch: number };
  /** What the music is heading for: seconds to its first beat, who plays
   * there, and whether it is the peak. */
  next?: { in: number; roles: ReadonlySet<Role>; peak: boolean };
  /** Screen position worth looking at. */
  pointer?: { x: number; y: number };
  star?: Player;
}

/** One member of the band: notes go in, a pose comes out. */
export class Player {
  /** Screen position of the feet and pixels per head. The stage sets these. */
  x = 0;
  y = 0;
  unit = 100;
  row = 0;
  /** Its place on the shelf, and how far down the letters that is, 0 to 1. */
  slot = 0;
  sink = 0;
  placed = false;
  /** Bounce of the letter underneath, in pixels. */
  give = 0;
  /** Behind the letters, nothing shows below this. */
  floor = 0;
  readonly manner: Manner;
  readonly voices: Voice[];
  readonly pose = new Float32Array(4);
  readonly mind = new Float32Array(4);
  readonly notes = new Float32Array(24);
  yaw = 0;
  /** Height above the letters in heads. Below zero it stands behind them. */
  lift = 0;
  front = true;
  scale = 1;
  dim = 0;
  /** Out of the light while someone else has a solo. */
  shade = 0;
  clock = random() * 60;
  /** Where the renderer put the picture. */
  tile?: { x: number; y: number; w: number; h: number };
  /** How hard it came down since the last look, for the letter below. */
  thud = 0;

  muted = false;
  level = 1;
  /** In this part of the arrangement. */
  active = true;
  /** The mixer keeps it from being heard: mute, the solo of someone else, or no level. */
  silenced = false;
  leaving = false;
  gone = false;
  /** It holds the pose for a still picture. */
  posed = false;

  private queue: NoteEvent[] = [];
  private squash = new Spring(0, 270, 17);
  private lean = new Spring(0, 60, 9);
  private turn = new Spring(0, 70, 13);
  private size = new Spring(1, 180, 15);
  private pitch = new Spring(0, 210, 21);
  private sleep = 1;
  private open = 0;
  private center?: number;
  private recent: number[] = [];
  private bead = 0;
  private gaze = { x: 0, y: 0, toX: 0, toY: 0, until: 0 };
  private blink = 1 + random() * 4;
  private speed = 0;
  /** Seconds it stays up after someone played it by hand. */
  private called = 0;
  /** Seconds until it nods off, once there is nothing left to do. */
  private drowsy = 0;
  private airborne = false;
  private arriving = false;
  /** On its way to a part that is about to begin. */
  private due = false;
  /** Seconds it stays up without a part, to be seen. */
  private bow = 0;
  private wait = 0;

  constructor(readonly role: Role, public look: Look) {
    this.manner = MANNERS[role];
    this.voices = Array.from({ length: { chord: 4, pulse: 4, arp: 6 }[role as string] ?? 1 }, () => new Voice());
  }

  /** Come on from behind the letters. */
  enter(delay: number): void {
    this.lift = -this.manner.height - 0.7;
    this.front = false;
    this.wait = delay;
    this.arriving = true;
    this.bow = 1.5;
    this.sleep = 0;
  }

  /** The music starts. Whoever has no part yet looks around before it goes. */
  greet(): void {
    if (this.front && !this.airborne) this.bow = 0.5 + random() * 0.5;
  }

  leave(delay: number): void {
    // Still under the letters, where nobody has seen it: no jump to wait for.
    if (this.arriving && !this.airborne) this.gone = true;
    this.posed = false;
    this.leaving = true;
    this.wait = delay;
  }

  hear(note: NoteEvent): void {
    let i = this.queue.length;
    while (i > 0 && this.queue[i - 1].time > note.time) i--;
    this.queue.splice(i, 0, note);
    if (this.queue.length > 200) this.queue.shift();
  }

  /** The music was cut off or replaced. */
  forget(after = -Infinity): void {
    this.queue = this.queue.filter(note => note.time <= after);
  }

  /** How deep it sleeps, 0 to 1. */
  get slumber(): number {
    return this.arriving || this.leaving ? 0 : this.sleep;
  }

  get sounding(): boolean {
    return this.voices.some(voice => voice.hold > 0.4);
  }

  /** How far its feet are off the letters. */
  get air(): number {
    return max(0, this.lift) + (this.manner.float ?? 0) * clamp((this.pose[2] - 0.4) / 0.6, 0, 1);
  }

  /** Behind the letters for as long as it has nothing to play, just high enough to see. */
  private get station(): number {
    const { brow, nap, height } = this.manner;
    if (this.leaving) return -height - 0.7;
    return this.active || this.muted || this.due || this.called || this.bow ? 0 : 0.06 - brow - (nap - brow) * this.sleep;
  }

  private voiceFor(note: NoteEvent): Voice {
    const { voices } = this;
    if (voices.length === 1) return voices[0];
    if (this.role === 'pulse') return voices[DRUMS.find(([name]) => name.test(note.sound))?.[1] ?? 3];
    const { recent } = this;
    if (this.role === 'chord') {
      // Notes struck together go to the heads in order, low to high.
      const chord = [note, ...this.queue.filter(n => abs(n.time - note.time) < 0.03)].map(n => n.midi).sort((a, b) => a - b);
      const held = voices.filter(v => abs(v.onset - note.time) < 0.03).length;
      const count = chord.length + held;
      if (count > 1) return voices[min(3, Math.round(held * 3 / (count - 1)))];
    }
    const low = min(note.midi, ...recent), high = max(note.midi, ...recent);
    const last = voices.length - 1;
    // A narrow figure would keep two beads busy. Let it climb instead.
    if (this.role === 'arp' && high - low < 5) return voices[this.bead = (this.bead + 1) % voices.length];
    return voices[clamp(Math.round((note.midi - low) / max(1, high - low) * last), 0, last)];
  }

  private strike(note: NoteEvent): void {
    const { manner } = this;
    const voice = this.voiceFor(note);
    const { midi } = note;
    // A key held down goes on below the notes of the score.
    if (note.live || voice.note?.duration !== Infinity) {
      voice.onset = note.time;
      voice.note = note;
    }
    // Called back in the middle of a long note, it will sing the rest.
    if (this.silenced && !note.live) return;
    if (this.role !== 'pulse') {
      this.center = this.center === undefined ? midi : this.center + (midi - this.center) * 0.06;
      this.recent.push(midi);
      if (this.recent.length > 14) this.recent.shift();
      voice.pitch = clamp((midi - this.center) / 8.5, -1, 1);
    }
    voice.hit = 1;
    if (note.live) this.called = 2;
    // A run of quick notes should shimmer, not shake the body apart.
    this.squash.velocity -= manner.release * (this.role === 'pulse' && voice !== this.voices[0] ? 0.3 : 1);
    this.thud += manner.weight * (this.role !== 'pulse' ? 1 : [2, 1, 0.25, 0.4][this.voices.indexOf(voice)]);
    // A quick note can come before it is down again.
    if (manner.hop && !this.speed && this.front) this.speed = sqrt(2 * GRAVITY * manner.hop * (0.75 + 0.35 * voice.pitch));
  }

  update(world: World, dt: number): void {
    const { manner, voices, queue, gaze } = this;
    const { now } = world;
    this.clock += dt;
    // The letters are keys. Whoever sings for them gets up for it.
    if (!this.sounding) this.called = max(0, this.called - dt);
    if (!this.arriving) this.bow = max(0, this.bow - dt);
    // Nobody falls asleep on command, and no two at the same moment.
    this.drowsy = world.asleep ? this.drowsy - dt : random() * 0.7;
    const awake = !world.asleep || this.leaving || this.arriving || this.called > 0 || this.drowsy > 0;
    this.sleep += ((awake ? 0 : world.stirred ? 0.72 : 1) - this.sleep) * glide(dt, awake ? 0.09 : world.stirred ? 0.12 : 0.7);

    while (queue.length && queue[0].time <= now) {
      const note = queue.shift()!;
      // After a pause in drawing, only the newest notes are worth playing, and
      // those that still sound. A note without a length was called off.
      const late = now - note.time;
      if (late > 0.25 && late > note.duration * 0.9) continue;
      // Someone asleep has nothing left to play, unless it is played by hand.
      if (note.live || note.duration && !world.asleep) this.strike(note);
    }

    let hold = 0;
    let shock = 0;
    // A pause can come in the middle of a note or of the swing before it.
    const rest = world.silent || world.asleep || this.silenced;
    for (const voice of voices) voice.next = Infinity;
    if (this.role === 'pulse') {
      for (const note of queue) {
        const voice = this.voiceFor(note);
        voice.next = min(voice.next, note.time);
      }
    } else if (queue.length) voices[0].next = queue[0].time;
    voices.forEach((voice, i) => {
      voice.hit *= exp(-dt / manner.ring);
      // The length of a note played by hand is not known before it ends.
      const heard = !world.silent && (!this.silenced || voice.note?.live);
      const on = heard && now >= voice.onset && now < voice.onset + max(0.07, (voice.note?.duration ?? 0) * 0.92);
      const slow = this.role === 'pad';
      voice.hold += ((on ? 1 : 0) - voice.hold) * glide(dt, slow ? on ? 0.5 : 0.8 : on ? 0.025 : 0.09);
      hold = max(hold, voice.hold);
      shock = max(shock, voice.hit);
      const age = now - voice.onset;
      const rise = rest ? 0 : clamp(1 - (voice.next - now) / 0.13, 0, 1);
      this.notes[i * 4] = voice.hit;
      this.notes[i * 4 + 1] = this.role === 'pulse' ? rise * rise * (3 - 2 * rise) : voice.hold;
      this.notes[i * 4 + 2] = voice.pitch;
      this.notes[i * 4 + 3] = clamp(age, 0, 9);
    });

    // Wind up for the note that is already on its way.
    const lead = voices[0].next - now;
    const gap = clamp((voices[0].next - voices[0].onset - 0.1) / 0.3, 0.15, 1);
    const wind = rest ? 0 : this.role === 'pulse' ? this.notes[1] : clamp(1 - lead / 0.14, 0, 1);
    const pulse = world.beat === undefined ? 0 : exp(-5 * (world.beat - floor(world.beat)));
    // Two rhythms. One that changed its pace would race through every breath so far.
    let crouch = this.sleep * (0.17 + 0.05 * sin(this.clock * 1.75)) + (1 - this.sleep) * 0.014 * sin(this.clock * 1.25)
      + manner.crouch * wind * wind * gap - hold * 0.06 + pulse * (hold > 0.3 ? 0.03 : 0.1) + this.leap(world.next) * 0.4;
    // They rise and fall with whoever hums to them.
    const hum = world.listening ? world.voice : undefined;
    if (hum) crouch -= (this.role === 'lead' ? 0.1 : 0.26) * hum.level;

    this.move(dt);
    if (this.wait > 0 || this.airborne) crouch += this.airborne ? -0.18 : 0;
    this.squash.velocity = clamp(this.squash.velocity, -9, 9);
    const squash = clamp(this.squash.to(crouch, dt), -0.4, 0.95);

    const tone = hum && this.role === 'lead' ? hum.pitch : voices[0].pitch;
    const pitch = this.pitch.to(voices.length === 1 ? tone * (1 - this.sleep) - this.sleep * 0.8 : 0, dt);
    this.open += ((this.role === 'arp' ? shock : hold) - this.open) * glide(dt, 0.02);
    const sway = world.beat === undefined ? 0 : sin(world.beat * PI / 2) * 0.22;
    const lean = this.lean.to(sway * (this.role === 'lead' || this.role === 'arp' ? 1 : 0.4) + this.sleep * 0.12, dt);

    // Look at the pointer, then at whoever has the tune, or about.
    this.blink -= dt;
    if (this.blink < -0.15) this.blink = 1.4 + random() * 4.5;
    const eyeY = this.y - this.unit * (this.lift + manner.brow);
    const seen = world.pointer ?? (world.star && world.star !== this
      ? { x: world.star.x, y: world.star.y - world.star.unit * world.star.manner.height * 0.8 } : undefined);
    if (world.listening) {
      gaze.toX = 0;
      gaze.toY = 0.05;
    } else if (seen) {
      const far = this.unit * 3.2;
      gaze.toX = clamp((seen.x - this.x) / far, -0.95, 0.95);
      gaze.toY = clamp((eyeY - seen.y) / far, -0.6, 0.7);
    } else if (this.clock > gaze.until) {
      gaze.until = this.clock + 0.7 + random() * 2.6;
      const still = random() < 0.45;
      gaze.toX = still ? 0 : random() * 1.3 - 0.65;
      gaze.toY = still ? 0 : random() * 0.5 - 0.2;
    }
    gaze.x += (gaze.toX - gaze.x) * glide(dt, 0.06);
    gaze.y += (gaze.toY - gaze.y) * glide(dt, 0.06);
    const bored = !this.active && !this.leaving ? 0.2 : 0;
    const lid = world.listening ? 0 : max(this.blink < 0 ? 1 : 0, manner.lid + bored - (this.airborne ? 0.2 : 0));

    // A muted player turns its back on you.
    const away = this.muted && !world.listening;
    this.yaw = this.turn.to(away ? PI : gaze.x * 0.4 * (1 - this.sleep), dt);
    this.scale = this.size.to(this.level <= 1 ? 0.5 + 0.5 * this.level : 1 + 0.4 * (this.level - 1), dt);
    this.dim += ((away ? 0.45 : 0) - this.dim) * glide(dt, 0.15);

    this.pose[0] = squash;
    this.pose[1] = clamp(pitch, -1.15, 1.15);
    this.pose[2] = clamp(this.open, 0, 1);
    this.pose[3] = clamp(lean, -1, 1);
    this.mind[0] = gaze.x;
    this.mind[1] = gaze.y;
    // Some are lighter sleepers than others.
    const shut = this.sleep < 0.5 ? 0 : world.stirred ? 0.34 + 0.36 * this.look.form[3] : 1;
    this.mind[2] += (max(shut, lid) - this.mind[2]) * glide(dt, 0.03);
    // Alert is never quite zero while they are up: that tells a blink from sleep.
    const alert = world.listening ? 1 : (0.25 + 0.25 * shock) * (1 - this.sleep);
    this.mind[3] += (alert - this.mind[3]) * glide(dt, 0.1);
  }

  /** Newcomers come down on the first beat of their part. For the peak,
   * everybody jumps to land with them. Returns how far it has crouched. */
  private leap(next: World['next']): number {
    if (!next) this.due = false;
    if (!next?.roles.has(this.role) || this.airborne || this.arriving || this.leaving) return 0;
    if (this.front ? this.muted || !next.peak : this.active) return 0;
    const top = this.front ? 0.7 : 0.5, rise = top - this.lift;
    const early = next.in - sqrt(2 * rise / GRAVITY) - sqrt(2 * top / GRAVITY);
    if (early > 0) return clamp(1 - early / 0.16, 0, 1);
    // Too late for this one
    if (early < -0.08) return 0;
    this.due = this.airborne = true;
    this.speed = sqrt(2 * GRAVITY * rise);
    return 0;
  }

  /** Hops, and the way on and off the letters. */
  private move(dt: number): void {
    const { station } = this;
    if (!this.airborne && !this.arriving && !this.leaving && !this.front && station < 0) {
      this.lift += (station - this.lift) * glide(dt, 0.2);
      return;
    }
    if (!this.airborne && abs(station - this.lift) > 0.02 && this.speed === 0) {
      this.wait -= dt;
      if (this.wait > 0) return;
      this.airborne = true;
      this.speed = sqrt(2 * GRAVITY * (max(station, this.lift) - this.lift + (station < 0 ? 0.3 : 0.5)));
    }
    if (this.speed === 0 && !this.airborne) return;
    // Called back on the way down behind the letters: that takes another jump.
    if (this.airborne && this.speed < 0 && !this.front && station >= 0) this.speed = sqrt(2 * GRAVITY * (max(0, -this.lift) + 0.5));
    const rising = this.speed > 0;
    this.speed -= GRAVITY * dt;
    this.lift += this.speed * dt;
    // At the top of the jump its feet clear the letters, so it can change sides.
    if (this.airborne && rising && this.speed <= 0) this.front = station >= 0;
    // Plans change in mid-air. In front of the letters there is only one place to land.
    const ground = this.front ? max(0, station) : station;
    if (this.speed < 0 && this.lift <= ground) {
      const impact = min(10, -this.speed);
      this.lift = ground;
      this.speed = 0;
      if (this.leaving && !this.front) this.gone = true;
      if (this.airborne) {
        // Up here at last. Time to look around for a moment.
        if (this.arriving) this.drowsy = 0.9 + random() * 1.5;
        this.airborne = this.arriving = false;
        this.wait = 0;
        this.squash.velocity += impact * 0.9;
        if (this.front) this.thud += 1.4;
      } else this.squash.velocity += impact * 0.35;
    }
  }

  /** Snap to a settled pose, when nothing may move. */
  settle(world: World): void {
    this.posed = true;
    this.bow = 0;
    this.lift = this.station;
    this.front = this.lift >= 0;
    if (this.leaving) this.gone = true;
    this.wait = this.speed = 0;
    this.airborne = this.arriving = false;
    this.drowsy = 0;
    this.sleep = world.asleep ? 1 : 0;
    this.blink = 9;
    for (let i = 0; i < 40; i++) this.update({ ...world, beat: undefined, pointer: undefined }, 0.05);
    if (!world.asleep && this.active && !this.silenced) this.pose[2] = 0.6;
  }
}
