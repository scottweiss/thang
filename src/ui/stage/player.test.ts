import { describe, expect, it } from 'vitest';
import type { Role } from '../../engine2/types';
import type { NoteEvent } from '../../strudel/rack';
import type { Look } from './cast';
import { Player, type World } from './player';

const look: Look = { skin: [1, 1, 1], trim: [1, 1, 1], form: [0.5, 0.5, 0.5, 0.5], eyes: 2, topper: 0, pattern: 0, finish: 0 };
const world: World = { now: 0, asleep: false, stirred: false, listening: false };
const FRAME = 1 / 60;
/** From the first frame of a jump to well after it. */
const moments = Array.from({ length: 80 }, (_, i) => i * FRAME);

/** Let time pass. In front of the letters nobody may sink into them, and
 * nobody gets anywhere without going there. */
function wait(player: Player, seconds: number): Player {
  for (let time = 0; time < seconds && !player.gone; time += FRAME) {
    const { lift } = player;
    player.update(world, FRAME);
    if (player.front) expect(player.lift).toBeGreaterThanOrEqual(0);
    expect(Math.abs(player.lift - lift)).toBeLessThan(0.3);
  }
  return player;
}

function onStage(role: Role = 'bass'): Player {
  const player = new Player(role, look);
  player.enter(0.1);
  return wait(player, 2);
}

const note = (more: Partial<NoteEvent> = {}): NoteEvent =>
  ({ role: 'bass', sound: 'sawtooth', midi: 40, time: 1, duration: 0.5, live: false, ...more });

describe('a member of the band', () => {
  it('jumps onto the letters and leaves the way it came', () => {
    const player = onStage();
    expect(player).toMatchObject({ front: true, lift: 0, gone: false });
    player.leave(0.1);
    expect(wait(player, 3).gone).toBe(true);
  });

  it('is gone for good, whenever it is sent away', () => {
    for (const moment of moments) {
      const player = new Player('bass', look);
      player.enter(0.1);
      wait(player, moment);
      player.leave(0);
      expect(wait(player, 4).gone, `after ${moment} s`).toBe(true);
    }
  });

  it('stands on the letters again, whenever it is called back', () => {
    for (const moment of moments) {
      const player = onStage();
      player.active = false;
      wait(player, moment);
      player.active = true;
      expect(wait(player, 3), `after ${moment} s`).toMatchObject({ front: true, lift: 0 });
    }
  });

  it('waits behind the letters, however soon its part is over', () => {
    for (const moment of moments) {
      const player = onStage();
      player.active = false;
      wait(player, 2);
      expect(player.front).toBe(false);
      player.active = true;
      wait(player, moment);
      player.active = false;
      expect(wait(player, 3).front, `after ${moment} s`).toBe(false);
      expect(player.lift).toBeLessThan(0);
    }
  });

  it('climbs up from behind the letters, even if its part begins on the way', () => {
    for (const moment of moments) {
      const player = new Player('bass', look);
      player.active = false;
      player.enter(0.1);
      wait(player, moment);
      player.active = true;
      expect(wait(player, 3), `after ${moment} s`).toMatchObject({ front: true, lift: 0 });
    }
  });

  it('shows itself to a new audience, part or not', () => {
    const player = new Player('bass', look);
    player.active = false;
    player.enter(0.1);
    expect(wait(player, 1.5).front).toBe(true);
    expect(wait(player, 2).front).toBe(false);
  });

  it('looks around before it goes when the music starts without it', () => {
    const player = onStage();
    player.greet();
    player.active = false;
    expect(wait(player, 0.4).lift).toBe(0);
    expect(wait(player, 2).front).toBe(false);
  });

  /** Seconds from the first beat of the next section to the landing. */
  function landing(player: Player, peak: boolean): number | undefined {
    let flew = false;
    for (let left = 3; left > -1; left -= FRAME) {
      player.update({ ...world, next: { in: left, roles: new Set(['bass']), peak } }, FRAME);
      if (player.lift > 0.3) flew = true;
      if (flew && player.front && !player.lift) return -left;
    }
  }

  it('lands on the first beat of its part, and with everybody else at the peak', () => {
    const waiting = onStage();
    waiting.active = false;
    wait(waiting, 2);
    expect(landing(waiting, false)).toBeCloseTo(0, 1);
    const playing = onStage();
    expect(landing(playing, false)).toBeUndefined();
    expect(landing(playing, true)).toBeCloseTo(0, 1);
    playing.muted = true;
    wait(playing, 1);
    expect(landing(playing, true)).toBeUndefined();
  });

  it('goes back when the part it jumped up for does not come', () => {
    const player = onStage();
    player.active = false;
    wait(player, 2);
    landing(player, false);
    expect(player.front).toBe(true);
    expect(wait(player, 2).front).toBe(false);
  });

  it('keeps quiet while someone else has the solo, but answers a hand on the letters', () => {
    const player = onStage();
    player.silenced = true;
    const singsAt = (now: number) => {
      player.update({ ...world, now }, 0.1);
      return player.sounding;
    };
    player.hear(note());
    expect(singsAt(1.05)).toBe(false);
    // A key goes down, and the score goes on without it.
    const key = note({ time: 2, live: true, duration: Infinity });
    player.hear(key);
    player.hear(note({ time: 2.3, duration: 0.1 }));
    expect(singsAt(2.05)).toBe(true);
    expect(singsAt(2.35)).toBe(true);
    expect(singsAt(3)).toBe(true);
    key.duration = 1.1;
    for (const now of [3.2, 3.3, 3.4]) singsAt(now);
    expect(player.sounding).toBe(false);
  });

  it('never turns up in another place, whatever happens', () => {
    let seed = 7;
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    for (let run = 0; run < 60; run++) {
      const player = new Player('bass', look);
      player.active = random() < 0.5;
      player.enter(random() * 0.2);
      let next: World['next'];
      for (let frame = 0; frame < 420; frame++) {
        const { lift, front } = player;
        if (random() < 0.03) player.active = !player.active;
        if (random() < 0.01) player.muted = !player.muted;
        if (random() < 0.03) next = next ? undefined : { in: random(), roles: new Set(random() < 0.7 ? ['bass'] : []), peak: random() < 0.5 };
        if (next) next.in -= FRAME;
        player.update({ ...world, next }, FRAME);
        expect(Math.abs(player.lift - lift), `run ${run}, frame ${frame}`).toBeLessThan(0.35);
        // Nobody steps through the letters.
        if (player.front !== front) expect(Math.max(player.lift, lift)).toBeGreaterThan(-0.05);
      }
    }
  });

  it('hops no higher when the notes come faster', () => {
    for (const gap of [0.4, 0.2, 0.1, 0.05]) {
      const player = onStage('color');
      let highest = 0;
      for (let now = 0; now < 4; now += FRAME) {
        if (now % gap < FRAME) player.hear(note({ role: 'color', time: now, duration: gap / 2 }));
        player.update({ ...world, now }, FRAME);
        highest = Math.max(highest, player.lift);
      }
      expect(highest, `every ${gap} s`).toBeGreaterThan(0.2);
      expect(highest, `every ${gap} s`).toBeLessThan(0.7);
    }
  });

  it('falls asleep as calmly after an hour as after a minute', () => {
    const player = onStage();
    player.clock = 3600;
    for (let time = 0; time < 6; time += FRAME) {
      const [before] = player.pose;
      player.update({ ...world, asleep: true }, FRAME);
      expect(Math.abs(player.pose[0] - before), `after ${time.toFixed(2)} s`).toBeLessThan(0.0095);
    }
    expect(player.slumber).toBeGreaterThan(0.97);
  });

  it('joins in late when a note still sounds, but not when it was called off', () => {
    const singsAt = (duration: number, now: number) => {
      const player = onStage();
      player.hear(note({ duration }));
      player.update({ ...world, now }, 0.1);
      return player.sounding;
    };
    expect(singsAt(8, 4)).toBe(true);
    expect(singsAt(8, 8.9)).toBe(false);
    expect(singsAt(1, 4)).toBe(false);
    expect(singsAt(0, 1.01)).toBe(false);
  });

  it('stops singing when it is muted, and sings the rest when it is called back', () => {
    const player = onStage();
    const singsAt = (now: number, silenced: boolean) => {
      player.silenced = silenced;
      for (let i = 0; i < 3; i++) player.update({ ...world, now }, 0.1);
      return player.sounding;
    };
    player.hear(note({ duration: 9 }));
    expect(singsAt(2, false)).toBe(true);
    expect(singsAt(4, true)).toBe(false);
    expect(singsAt(5, false)).toBe(true);
    // The next one begins unheard.
    player.hear(note({ time: 11, duration: 9 }));
    expect(singsAt(12, true)).toBe(false);
    expect(singsAt(13, false)).toBe(true);
    expect(singsAt(21, false)).toBe(false);
  });

  it('sings its notes when they sound, and never in a pause', () => {
    const player = onStage();
    player.hear(note());
    const singsAt = (now: number, more?: Partial<World>) => {
      player.update({ ...world, now, ...more }, 0.1);
      return player.sounding;
    };
    expect(singsAt(0.9)).toBe(false);
    expect(singsAt(1.01)).toBe(true);
    expect(singsAt(1.1)).toBe(true);
    for (let i = 0; i < 3; i++) singsAt(1.1, { silent: true });
    expect(player.sounding).toBe(false);
  });
});
