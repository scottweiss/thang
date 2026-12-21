import { afterEach, describe, expect, it, vi } from 'vitest';
import { readZones, SampleBank } from './samples';
import { peakCurve } from './rack';

describe('master peak protection', () => {
  it('keeps unity through the normal range, preserves DC zero and never wraps a peak', () => {
    const curve = peakCurve();
    const center = (curve.length - 1) / 2;
    expect(curve[center]).toBe(0);
    expect(curve[center + center / 4]).toBe(0.5);
    expect(curve.at(-1)).toBeLessThan(0.961);
    expect(curve.at(-1)).toBeGreaterThan(0.95);
    expect(curve.every((n, i) => n === -curve[curve.length - i - 1] && (i === 0 || n >= curve[i - 1]))).toBe(true);
  });
});

const zone = `{ originalPitch: 6000, keyRangeLow: 0, keyRangeHigh: 127, coarseTune: 1,
  fineTune: -10, loopStart: 2205, loopEnd: 4410, sampleRate: 22050, file: 'AQI=' }`;

function sampleContext() {
  return { decodeAudioData: vi.fn(async () => ({} as AudioBuffer)) };
}

describe('sound library', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('extracts only data, respects detuning and rejects invalid ranges', () => {
    const source = `throw Error('unexpected evaluation'); var font = { zones: [
      ${zone}, ${zone.replace('127', '145')}, ${zone.replace('22050', '0')}
    ] };`;
    expect(readZones(source)).toEqual([{ low: 0, high: 127, pitch: 59.1, loopStart: 0.1, loopEnd: 0.2, data: 'AQI=' }]);
    expect(readZones(zone.replace('2205,', '-1,').replace('4410,', '-2,'))[0]).toMatchObject({ loopStart: 0, loopEnd: 0 });
  });

  it('shares in-flight requests and uses the playable zones of a partially damaged instrument', async () => {
    const ctx = sampleContext();
    ctx.decodeAudioData.mockRejectedValueOnce(new Error('broken zone'));
    const bank = new SampleBank(ctx as unknown as BaseAudioContext);
    const fetcher = vi.fn(async () => new Response(`[${zone},${zone}]`));
    vi.stubGlobal('fetch', fetcher);
    const instrument = { sound: 'gm_piano', gain: 0.4 };
    const band = { lead: instrument, chord: instrument };
    expect(await Promise.all([bank.prepare(band), bank.prepare(band)])).toEqual([true, true]);
    expect(await bank.prepare(band)).toBe(true);
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(ctx.decodeAudioData).toHaveBeenCalledTimes(2);
  });

  it('retries failed requests and retains successful samples', async () => {
    const ctx = sampleContext();
    const bank = new SampleBank(ctx as unknown as BaseAudioContext);
    const fetcher = vi.fn(async () => new Response(zone)).mockRejectedValueOnce(new Error('offline'));
    vi.stubGlobal('fetch', fetcher);
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const band = { lead: { sound: 'gm_piano', gain: 0.4 }, color: { sound: 'gm_celesta', gain: 0.2 } };
    expect(await bank.prepare(band)).toBe(false);
    expect(await bank.prepare(band)).toBe(true);
    expect(fetcher).toHaveBeenCalledTimes(3);
    expect(ctx.decodeAudioData).toHaveBeenCalledTimes(2);
  });
});
