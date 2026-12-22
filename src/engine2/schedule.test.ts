import { describe, it, expect } from 'vitest';
import { buildScheduleCode, nextOnGrid, quantizeCycle, sanitizeCycle, scoreOf } from './schedule';
import { evalPattern, onsets } from './test-support/strudel-eval';

describe('quantizeCycle', () => {
  it('rounds to 1/1000', () => {
    expect(quantizeCycle(2.50049)).toBe(2.5);
    expect(quantizeCycle(4)).toBe(4);
  });
});

describe('sanitizeCycle', () => {
  it('returns 0 during the stale window right after start', () => {
    expect(sanitizeCycle(57.3, 100)).toBe(0);
  });
  it('returns 0 for negative or non-finite readings', () => {
    expect(sanitizeCycle(-1, 1000)).toBe(0);
    expect(sanitizeCycle(NaN, 1000)).toBe(0);
    expect(sanitizeCycle(Infinity, 1000)).toBe(0);
  });
  it('passes through a sane reading', () => {
    expect(sanitizeCycle(12.25, 1000)).toBe(12.25);
  });
});

describe('nextOnGrid', () => {
  it('waits for the next line and accepts one that has just arrived', () => {
    expect(nextOnGrid(5.01, 4, 0.25)).toBe(5.25);
    expect(nextOnGrid(5.25, 4, 0.25)).toBe(5.25);
    expect(nextOnGrid(5.2500004, 4, 0.25)).toBe(5.25);
    expect(nextOnGrid(5.01, 4, 1)).toBe(6);
  });
  it('follows a phrase that did not begin on a whole cycle', () => {
    expect(nextOnGrid(7.4, 2.375, 0.25)).toBe(7.625);
    expect(nextOnGrid(1, 2.375, 0.25)).toBe(1.125);
  });
});

describe('buildScheduleCode', () => {
  it('lets the old music play up to the seam and not a note beyond', async () => {
    const old = buildScheduleCode({ cps: 0.5, startCycle: 0, currentBars: 4, current: 'note("c3*8")' });
    const code = buildScheduleCode({
      cps: 0.5, startCycle: 2.25, currentBars: 4, current: 'note("e3*4")', outgoing: scoreOf(old),
    });
    const hits = onsets(await evalPattern(code), 0, 4);
    const names = (from: number, to: number) => hits.filter((h: any) => h.begin >= from && h.begin < to).map((h: any) => h.value.note);
    expect(new Set(names(0, 2.25))).toEqual(new Set(['c3']));
    expect(names(0, 2.25)).toHaveLength(18);
    expect(new Set(names(2.25, 4))).toEqual(new Set(['e3']));
    expect(hits.find((h: any) => h.value.note === 'e3').begin).toBe(2.25);
  });

  it('places current and next phrase on absolute cycles', async () => {
    const code = buildScheduleCode({
      cps: 0.5, startCycle: 2.5,
      currentBars: 4, current: 'note("c3").slow(4)',
      nextBars: 4, next: 'note("e3").slow(4)',
    });
    const p = await evalPattern(code);
    const hits = onsets(p, 0, 10).map((h: any) => [h.begin, h.value.note]);
    expect(hits).toEqual([[2.5, 'c3'], [6.5, 'e3']]);
  });

  it.each([144, 82, 125])('keeps live tempo at exactly %i BPM, including after phrase changes', bpm => {
    const cps = bpm / 240;
    const code = buildScheduleCode({ cps, startCycle: 0, currentBars: 4, current: 'silence' });
    expect(code).toContain(`setCps(${cps})`);
  });

  it('evaluates when a section has no active roles (silence)', async () => {
    const code = buildScheduleCode({
      cps: 0.5, startCycle: 0,
      currentBars: 4, current: 'silence',
      nextBars: 4, next: 'note("c3").slow(4)',
    });
    const p = await evalPattern(code);
    expect(onsets(p, 0, 8).map((h: any) => h.begin)).toEqual([4]);
  });
});
