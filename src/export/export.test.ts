import { describe, expect, it } from 'vitest';
import { parseMidi } from 'midi-file';
import type { Hap, Voice } from '@strudel/web';
import type { Role } from '../engine2/types';
import { defaultMix } from '../engine2/mix';
import { Engine2 } from '../engine2/engine';
import { evalPattern } from '../engine2/test-support/strudel-eval';
import { encodeMidi, PPQ } from './midi';
import { encodeWav, softenEdges } from './wav';
import { fadeTail, smoothLoop } from './offline';

function note(role: Role, start: number, duration: number, controls: Partial<Voice>): Hap {
  return { context: { tags: [role] }, value: { s: 'gm_piano', duration, ...controls },
    whole: { begin: start, end: start + duration }, duration, hasOnset: () => true };
}

describe('standard MIDI files', () => {
  it.each([[4, 32], [123, 35]])('encodes real Strudel instrument programs, percussion, tempo and markers for take %i', async (seed, program) => {
    const engine = new Engine2('lofi', seed);
    const score = [];
    for (const section of [0, 2]) {
      const pattern = await evalPattern(engine.renderAt(section, 0));
      const events = pattern.queryArc(0, 4).filter((event: Hap) => event.hasOnset());
      score.push({ offset: score.length * 4, section: engine.getPiece().sections[section].type, events });
    }
    const midi = parseMidi(encodeMidi(score, 80, defaultMix(), 'Lo-fi', () => 60));
    expect(midi.header).toEqual({ format: 1, ticksPerBeat: PPQ, numTracks: 7 });
    const [conductor, ...tracks] = midi.tracks;
    expect(conductor).toContainEqual(expect.objectContaining({ type: 'setTempo', microsecondsPerBeat: 750000 }));
    expect(conductor.filter(n => n.type === 'marker').map(n => [n.text, n.deltaTime]))
      .toEqual([['intro', 0], ['peak', 16 * PPQ]]);
    const bass = tracks.find(t => t[0].type === 'trackName' && t[0].text === 'Bass')!;
    expect(bass).toContainEqual(expect.objectContaining({ type: 'programChange', programNumber: program }));
    const drums = tracks.find(t => t[0].type === 'trackName' && t[0].text === 'Drums')!;
    expect(drums).toContainEqual(expect.objectContaining({ type: 'noteOn', channel: 9, noteNumber: 36 }));
    for (const events of tracks) {
      expect(events.at(-1)?.type).toBe('endOfTrack');
      expect(events.reduce((sum, e) => sum + e.deltaTime, 0)).toBe(32 * PPQ);
      expect(events.filter(e => e.type === 'noteOn').length).toBe(events.filter(e => e.type === 'noteOff').length);
    }
  });

  it('retains microtiming, removes muted parts and orders repeated pitches off before on', () => {
    const notes = [
      note('chord', 0.25, 0.125, { note: 66, nudge: 0.01 }),
      note('chord', 0.375, 0.125, { note: 66, nudge: 0.01 }),
      note('lead', 0.25, 0.125, { note: 78 }),
    ];
    const mix = { ...defaultMix(), solo: 'chord' as const };
    const file = parseMidi(encodeMidi([{ offset: 0, events: notes }], 120, mix, 'Test', () => 0));
    expect(file.header.numTracks).toBe(2);
    const attacks = file.tracks[1].filter(n => n.type === 'noteOn' || n.type === 'noteOff');
    expect(attacks.map(n => [n.type, n.deltaTime])).toEqual([
      ['noteOn', PPQ + 19], ['noteOff', PPQ / 2], ['noteOn', 0], ['noteOff', PPQ / 2],
    ]);
    expect(() => encodeMidi([{ offset: 0, events: notes }], 120, { ...mix, solo: 'pulse' }, 'Test', () => 0)).toThrow(/unmute/i);
  });

  it('trims the start of an early hi-hat without moving its release into the next note', () => {
    const hats = [0, 0.125, 0.25].map(t => note('pulse', t, 0.125, { s: 'hh', nudge: -0.004 }));
    const file = parseMidi(encodeMidi([{ offset: 0, events: hats }], 86, defaultMix(), 'Early', () => 0));
    const attacks = file.tracks[1].filter(n => n.type === 'noteOn' || n.type === 'noteOff');
    expect(attacks.map(n => [n.type, n.deltaTime])).toEqual([
      ['noteOn', 0], ['noteOff', 474], ['noteOn', 0], ['noteOff', 480], ['noteOn', 0], ['noteOff', 480],
    ]);
  });

  it('releases a swung note before retriggering its pitch while leaving other pitches alone', () => {
    const notes = [
      note('lead', 0.14, 0.125, { note: 64 }),
      note('lead', 0.14, 0.08, { note: 64, gain: 0.5 }),
      note('lead', 0.15, 0.25, { note: 67 }),
      note('lead', 0.25, 0.125, { note: 64 }),
    ];
    const file = parseMidi(encodeMidi([{ offset: 0, events: notes }], 123, defaultMix(), 'Swing', () => 0));
    let time = 0;
    const played = file.tracks[1].flatMap(n => {
      time += n.deltaTime;
      return n.type === 'noteOn' || n.type === 'noteOff' ? [[time, n.type, n.noteNumber]] : [];
    });
    expect(played).toEqual([[538, 'noteOn', 64], [576, 'noteOn', 67], [960, 'noteOff', 64], [960, 'noteOn', 64],
      [1440, 'noteOff', 64], [1536, 'noteOff', 67]]);
  });
});

function stereo(left: number[], right = left) {
  const data = [Float32Array.from(left), Float32Array.from(right)];
  return {
    sampleRate: 44100, length: left.length, numberOfChannels: 2,
    getChannelData(channel: number) { return data[channel]; },
  } as AudioBuffer;
}

describe('stereo WAV', () => {
  it('keeps the center of a live excerpt intact and softens each cut to silence', () => {
    const buffer = stereo(Array(44100).fill(0.45), Array(44100).fill(-0.2));
    softenEdges(buffer);
    for (const [i, level] of [0.45, -0.2].entries()) {
      const samples = buffer.getChannelData(i);
      expect(Math.abs(samples[0])).toBe(0);
      expect(Math.abs(samples.at(-1)!)).toBe(0);
      expect(samples[176]).toBeCloseTo(level / 2);
      expect(samples.at(-177)).toBe(samples[176]);
      expect(samples[353]).toBeCloseTo(level);
      expect(samples.at(-354)).toBeCloseTo(level);
    }
  });

  it('tapers only the end of a non-looping release on both channels', () => {
    const values = Array(44100).fill(0.35);
    const audio = stereo(values, values.map(x => -x));
    fadeTail(audio);
    for (let c = 0; c < 2; c++) {
      const channel = audio.getChannelData(c);
      expect(channel[39690]).toBeCloseTo(c === 0 ? 0.35 : -0.35);
      expect(Math.abs(channel[41895])).toBeCloseTo(0.175);
      expect(Math.abs(channel.at(-1)!)).toBe(0);
    }
  });

  it('cuts out the requested frames, interleaves the channels and keeps peak headroom', async () => {
    const audio = stereo([1, 0.5, -0.25, 1], [1, -0.5, 0, 1]);
    const result = await encodeWav(audio, 1, 2);
    const bytes = new DataView(result);
    expect(new TextDecoder().decode(result.slice(0, 4))).toBe('RIFF');
    expect(bytes.getUint32(4, true)).toBe(result.byteLength - 8);
    expect(bytes.getUint16(22, true)).toBe(2);
    expect(bytes.getUint32(24, true)).toBe(44100);
    expect(bytes.getUint16(34, true)).toBe(16);
    expect(bytes.getUint32(40, true)).toBe(8);
    expect([...new Int16Array(result, 44)]).toEqual([29195, -29195, -14598, 0]);
  });

  it('uses one peak across chunk boundaries, excluding frames outside the selection', async () => {
    const samples = Array(300006).fill(0.25);
    samples[0] = -1;
    samples[300004] = -0.5;
    samples[300005] = 1;
    const pcm = new Int16Array(await encodeWav(stereo(samples), 1, 300004), 44);
    expect(pcm.length).toBe(600008);
    expect(pcm.slice(0, -2).every(sample => sample === 14598)).toBe(true);
    expect([...pcm.slice(-2)]).toEqual([-29195, -29195]);
  });

  it('splices from the following downbeat and rejects nonfinite or silent renders', async () => {
    const audio = stereo([0, 1, 0.5, 0.2, 0, -0.1, -0.1, -0.1, -0.2, 0]);
    smoothLoop(audio, 1, 5);
    const data = audio.getChannelData(0);
    expect(data[1]).toBe(data[5]);
    expect(data[4]).toBe(0);
    await expect(encodeWav(stereo([NaN, 1]))).rejects.toThrow();
    await expect(encodeWav(stereo([0, 0]))).rejects.toThrow();
  });
});
