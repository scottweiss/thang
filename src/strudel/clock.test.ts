import { afterEach, describe, expect, it, vi } from 'vitest';
import { Cyclist } from '@strudel/core';
import { evalPattern } from '../engine2/test-support/strudel-eval';
import { audioTimers } from './clock';

describe('the audio clock', () => {
  afterEach(() => { vi.unstubAllGlobals(); });

  /** The first note can take a while to prepare. */
  async function start(busy = 0) {
    let pulse: { onended: (() => void) | null };
    vi.stubGlobal('ConstantSourceNode', class {
      onended = null;
      constructor() { pulse = this; }
      start() {}
      stop() {}
      connect() {}
      disconnect() {}
    });
    const clock = { currentTime: 1, destination: {} };
    const tick = vi.fn();
    const targets: number[] = [];
    const timers = audioTimers(clock as unknown as BaseAudioContext, tick);
    const scheduler = new Cyclist({
      ...timers,
      onTrigger: (_hap: unknown, _deadline: number, _duration: number, _cps: number, time: number) => {
        if (!targets.length) clock.currentTime += busy;
        targets.push(time);
      },
    });
    await scheduler.setPattern(await evalPattern('s("bd*8")'), true);
    const advance = (time: number) => {
      clock.currentTime = time;
      pulse!.onended!();
    };
    return { advance, scheduler, targets, tick, pulse: () => pulse! };
  }

  it('rescues a still-playable note after a slow first frame and never schedules it twice', async () => {
    const { advance, scheduler, targets, tick, pulse } = await start();
    // At 120 BPM the second eighth note sounds at 1.36. Its query at
    // 1.26 is already overdue at 1.265, but the note is still in the future.
    expect(targets).toHaveLength(1);
    advance(1.265);
    expect(targets[1]).toBeCloseTo(1.36);
    expect(scheduler.getTime()).toBe(1.265);
    advance(1.30);
    expect(targets.filter(t => Math.abs(t - 1.36) < 0.001)).toHaveLength(1);
    expect(tick).toHaveBeenCalledTimes(2);
    scheduler.stop();
    expect(pulse().onended).toBeNull();
  });

  it('loses no note when the very first queries are slow', async () => {
    const { advance, scheduler, targets } = await start(0.08);
    // The first wake-up is in time after those queries, but not after Play.
    advance(1.17);
    expect(targets[1]).toBeCloseTo(1.36);
    scheduler.stop();
  });

  it('keeps the eighth notes and transport in phase during a 320 ms main-thread stall', async () => {
    const { advance, scheduler, targets } = await start();
    advance(1.05);
    // Audio due at 1.36 must already be queued before the UI stalls.
    expect(targets[1]).toBeCloseTo(1.36);
    advance(1.37);
    expect(targets.map(t => Math.round(t * 1000))).toEqual([1110, 1360, 1610]);
    expect(scheduler.getTime()).toBe(1.37);
    expect(scheduler.now() - 0.05 * scheduler.cps).toBeCloseTo(0.13);
    scheduler.stop();
  });
});
