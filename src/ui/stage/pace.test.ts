import { describe, expect, it } from 'vitest';
import { Pace } from './pace';

/** Frames for `seconds`, on a screen that shows one every `refresh` milliseconds. */
function run(pace: Pace, seconds: number, cost: (share: number) => number, refresh = 1000 / 60): void {
  for (let time = 0; time < seconds * 1000;) {
    const elapsed = Math.max(1, Math.ceil(cost(pace.share) / refresh - 1e-9)) * refresh;
    pace.tick(elapsed);
    time += elapsed;
  }
}

describe('drawing pace', () => {
  it('leaves a fast machine alone', () => {
    const pace = new Pace();
    run(pace, 60, () => 9);
    expect(pace.share).toBe(1);
  });

  it('gives up detail until motion is smooth, and stays there', () => {
    const pace = new Pace();
    const cost = (share: number) => 4 + 36 * share ** 2;
    run(pace, 10, cost);
    expect(cost(pace.share)).toBeLessThan(1000 / 60);
    let late = 0;
    run(pace, 120, share => {
      const ms = cost(share);
      if (ms > 1000 / 60) late += ms;
      return ms;
    });
    // It tries again now and then, but less and less.
    expect(late).toBeLessThan(8000);
  });

  it('takes the detail back after a busy start', () => {
    const pace = new Pace();
    run(pace, 2, () => 40);
    expect(pace.share).toBeLessThan(1);
    run(pace, 40, () => 9);
    expect(pace.share).toBe(1);
  });

  it('keeps the picture sharp when the browser shows only 30 frames', () => {
    const pace = new Pace();
    run(pace, 60, () => 9, 1000 / 30);
    expect(pace.share).toBeCloseTo(1);
  });

  it('never gives up more than about half', () => {
    const pace = new Pace();
    run(pace, 60, share => 200 * share);
    expect(pace.share).toBeGreaterThan(0.4);
  });

  it('ignores the time the page was hidden', () => {
    const pace = new Pace();
    for (let i = 0; i < 400; i++) pace.tick(i % 4 ? 16 : 5000);
    expect(pace.share).toBe(1);
  });
});
