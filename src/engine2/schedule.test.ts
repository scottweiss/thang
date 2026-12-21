import { describe, it, expect } from 'vitest';
import { buildScheduleCode, quantizeCycle, sanitizeCycle } from './schedule';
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

describe('buildScheduleCode', () => {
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
