import { describe, expect, it } from 'vitest';
import { RecentMix } from './recent';

describe('recent live audio', () => {
  it('keeps exactly 30 seconds across a partial block and recycles the oldest storage', () => {
    const history = new RecentMix(3);
    const stereo = (n: number) => Float32Array.from({ length: 16 }, (_, i) => (n + i % 8) * (i < 8 ? 1 : -1));
    const first = stereo(1);
    expect(history.push(first, 8)).toBeUndefined();
    for (let n = 1; n < 12; n++) history.push(stereo(1 + 8 * n), 8 * (n + 1));
    const saved = history.snapshot()!;
    expect(saved.length).toBe(90);
    expect(saved.sampleRate).toBe(3);
    expect([...saved.getChannelData(0)]).toEqual(Array.from({ length: 90 }, (_, i) => 7 + i));
    expect([...saved.getChannelData(1)]).toEqual(Array.from({ length: 90 }, (_, i) => -7 - i));
    expect(history.push(stereo(97), 104)).toBe(first);
    first.fill(0);
    expect(saved.getChannelData(0)[0]).toBe(7);
    expect(history.snapshot()!.getChannelData(0)[0]).toBe(15);
  });

  it('ignores a silent startup, keeps musical rests, and never splices across a missing block', () => {
    const history = new RecentMix(4);
    const silence = new Float32Array(8);
    const tone = new Float32Array(8).fill(0.25);
    expect(history.snapshot()).toBeUndefined();
    expect(history.push(silence, 100)).toBe(silence);
    expect(history.snapshot()).toBeUndefined();
    history.push(tone, 104);
    history.push(silence, 108);
    expect(history.snapshot()!.length).toBe(8);
    history.push(tone, 132);
    expect(history.snapshot()!.length).toBe(4);
    history.clear();
    expect(history.snapshot()).toBeUndefined();
  });
});
