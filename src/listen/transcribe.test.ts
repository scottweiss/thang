import { describe, expect, it, vi } from 'vitest';
import { inventHook, stepPitch, type Hook } from '../engine2/hook';
import type { NoteName, ScaleType } from '../types';
import { hum, type HumNote, type Voice } from './hum';
import { PitchTracker } from './pitch';
import { segment, transcribe } from './transcribe';

const listen = (notes: HumNote[], voice: Voice = {}) => {
  const audio = hum(notes, voice);
  const tracker = new PitchTracker(voice.rate ?? 44100);
  // Arrive in the uneven blocks a real device delivers.
  const frames = [];
  for (let i = 0; i < audio.length; i += 731) frames.push(...tracker.push(audio.subarray(i, i + 731)));
  return frames;
};
const tune = (midis: number[], beats: number[]): HumNote[] => {
  let beat = 0;
  return midis.map((midi, i) => ({ midi, beats: beats[i], beat: (beat += beats[i]) - beats[i] }));
};
const steps = (hook: Hook) => hook.map(n => n.step);
const onsets = (hook: Hook) => hook.map(n => n.at);

const ODE = tune([64, 64, 65, 67, 67, 65, 64, 62], Array(8).fill(1));
const TWINKLE = tune([60, 60, 67, 67, 69, 69, 67], [1, 1, 1, 1, 1, 1, 2]);

// Synthesizing and analyzing a minute of singing is real work. Leave room for
// a busy machine.
vi.setConfig({ testTimeout: 60_000 });

describe('the pitch tracker', () => {
  it('reads voices from a low bass to a high whistle within ten cents', () => {
    for (const midi of [42, 48, 55, 60.4, 67, 74, 80]) {
      const frames = listen([{ beat: 0, beats: 2, midi }], { vibrato: 0, tongued: false });
      const held = frames.filter(f => f.time > 0.6 && f.time < 1.4);
      const middle = held.map(f => f.midi).sort((a, b) => a - b)[held.length >> 1];
      expect(Math.abs(middle - midi)).toBeLessThan(0.1);
      expect(held.every(f => f.clarity > 0.85)).toBe(true);
    }
  });

  it('hears no notes in silence, breath or a room full of noise', () => {
    for (const level of [0, 0.002, 0.05]) {
      let seed = 3;
      const noise = Float32Array.from({ length: 88200 }, () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return level * (seed / 2147483648 - 1);
      });
      expect(transcribe(new PitchTracker(44100).push(noise), 'major', 'C')).toBeNull();
    }
  });
});

describe('writing down a hum', () => {
  it('separates repeated notes and keeps vibrato and slides inside one', () => {
    expect(segment(listen(ODE)).map(n => n.midi)).toEqual([64, 64, 65, 67, 67, 65, 64, 62]);
    const legato = tune([60, 64, 67, 72, 67], [1, 1, 1, 2, 2]);
    expect(segment(listen(legato, { tongued: false, vibrato: 0.45 })).map(n => n.midi)).toEqual([60, 64, 67, 72, 67]);
  });

  it('finds key, beat and tune at any speed, tuning and sample rate', () => {
    for (const voice of [{ bpm: 100 }, { bpm: 72, tuning: 0.4 }, { bpm: 138, tuning: -0.35, rate: 48000 }, { bpm: 90, rate: 16000 }]) {
      const result = transcribe(listen(ODE, { jitter: 0.02, wander: 0.15, ...voice }), 'major', 'F')!;
      expect(result.root).toBe('C');
      expect(steps(result.hook)).toEqual([2, 2, 3, 4, 4, 3, 2, 1]);
      expect(onsets(result.hook)).toEqual([0, 4, 8, 12, 16, 20, 24, 28]);
    }
    const twinkle = transcribe(listen(TWINKLE.map(n => ({ ...n, midi: n.midi + 2 })), { bpm: 110, jitter: 0.02 }), 'major', 'C')!;
    expect(twinkle.root).toBe('D');
    expect(steps(twinkle.hook)).toEqual([0, 0, 4, 4, 5, 5, 4]);
    expect(onsets(twinkle.hook)).toEqual([0, 4, 8, 12, 16, 20, 24]);
  });

  it('gives a pickup to the bar before', () => {
    // "Oh when the saints": three upbeats, then the long note on the one.
    const saints = transcribe(listen(tune([60, 64, 65, 67], [1, 1, 1, 4]), { bpm: 120 }), 'major', 'C')!;
    expect(onsets(saints.hook)).toEqual([4, 8, 12, 16]);
  });

  it('moves to a related key instead of bending the tune to the mode', () => {
    for (const mode of ['minor', 'dorian', 'mixolydian', 'phrygian'] as const) {
      const { root, hook } = transcribe(listen(ODE), mode, 'Eb')!;
      expect(hook.map(n => stepPitch(n.step, root, mode, 4) % 12), mode).toEqual([4, 4, 5, 7, 7, 5, 4, 2]);
    }
  });

  it('writes down 60 new tunes from an imperfect singer', () => {
    const modes: [ScaleType, NoteName][] = [['major', 'D'], ['minor', 'A'], ['dorian', 'G']];
    let notes = 0;
    let right = 0;
    let exact = 0;
    for (let i = 0; i < 60; i++) {
      const [scale, root] = modes[i % 3];
      const hook = inventHook(i + 1);
      const first = hook[0].at;
      const sung = hook.map(n => ({ beat: (n.at - first) / 4, beats: n.len / 4, midi: stepPitch(n.step, root, scale, 3) }));
      const result = transcribe(listen(sung, {
        rate: 16000, bpm: 76 + (i * 17) % 50, tuning: ((i * 7) % 9) / 10 - 0.4, jitter: 0.02, wander: 0.2, noise: 0.006, seed: i + 1,
      }), scale, 'C');
      const expected = sung.map(n => n.midi % 12);
      const heard = (result?.hook ?? []).map(n => stepPitch(n.step, result!.root, scale, 3) % 12);
      notes += expected.length;
      if (heard.length === expected.length) right += expected.filter((pitch, n) => heard[n] === pitch).length;
      const rhythm = (h: Hook) => h.map(n => n.at - h[0].at).join();
      if (result && heard.join() === expected.join() && rhythm(result.hook) === rhythm(hook)) exact++;
    }
    expect(right / notes).toBeGreaterThan(0.97);
    expect(exact).toBeGreaterThanOrEqual(56);
  });
});
