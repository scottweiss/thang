import gm from '@strudel/soundfonts/gm.mjs';
import kits from './kits.json';
import type { Voicing } from '../engine2/types';

const FONT_BASE = 'https://felixroos.github.io/webaudiofontdata/sound/';
const DRUM_BASE = 'https://raw.githubusercontent.com/ritchse/tidal-drum-machines/main/machines/';

interface Zone {
  low: number;
  high: number;
  pitch: number;
  loopStart: number;
  loopEnd: number;
  data: string;
}
interface Sample extends Omit<Zone, 'data'> {
  buffer: AudioBuffer;
}

/** The WebAudioFont distribution wraps instrument data in JavaScript.
 * Extract only the numeric metadata and encoded MP3, never run that script.
 * These are the "file" presets referenced by the GM catalog. */
export function readZones(text: string): Zone[] {
  const zones: Zone[] = [];
  for (const match of text.matchAll(/originalPitch\s*:\s*(-?\d+)([^{}]*?)file\s*:\s*'([A-Za-z0-9+/=]+)'/g)) {
    const values = Object.fromEntries(Array.from(match[2].matchAll(/(\w+)\s*:\s*(-?\d+)/g), ([, k, v]) => [k, Number(v)]));
    const { keyRangeLow, keyRangeHigh, coarseTune, fineTune, loopStart, loopEnd, sampleRate } = values;
    const pitch = (Number(match[1]) - fineTune) / 100 - coarseTune;
    if (!(keyRangeLow >= 0 && keyRangeHigh <= 127 && keyRangeLow <= keyRangeHigh &&
      pitch >= -12 && pitch < 140 && sampleRate > 0 && Number.isFinite(loopStart) && Number.isFinite(loopEnd))) continue;
    zones.push({
      low: keyRangeLow, high: keyRangeHigh, pitch, data: match[3],
      // Non-looping mallets use -1, -2 sentinel values.
      loopStart: Math.max(0, loopStart) / sampleRate, loopEnd: Math.max(0, loopEnd) / sampleRate,
    });
  }
  return zones;
}

async function fetchSample(url: string): Promise<Response> {
  const response = await fetch(url, { signal: AbortSignal.timeout(10000), credentials: 'omit' });
  if (!response.ok) throw new Error(`Sample response ${response.status}`);
  return response;
}

async function loadFont(context: BaseAudioContext, name: string): Promise<Sample[]> {
  const font = gm[name]?.[0];
  if (!font) throw new Error(`Unknown GM sound ${name}`);
  const response = await fetchSample(`${FONT_BASE}${font}.js`);
  const zones = readZones(await response.text());
  if (!zones.length) throw new Error(`No samples for ${name}`);
  // Some soundfonts include a short, corrupt release sample beside a
  // perfectly good playable zone. A single decode must not mute the patch.
  const decoded = await Promise.allSettled(zones.map(async ({ data, ...zone }) => {
    // Avoid a large intermediate array and a callback per byte on the
    // scheduler thread. A single piano font has over 600,000 bytes.
    const binary = atob(data);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    const buffer = await context.decodeAudioData(bytes.buffer);
    return { ...zone, buffer };
  }));
  const samples = decoded.flatMap(result => result.status === 'fulfilled' ? [result.value] : []);
  if (!samples.length) throw new Error(`Cannot decode ${name}`);
  return samples;
}

/** Small deterministic drum models are immediately playable while the
 * selected machine's samples load, including on an offline first start. */
function synthDrum(ctx: BaseAudioContext, sound: string): AudioBuffer {
  const rate = ctx.sampleRate;
  const buffer = ctx.createBuffer(1, Math.ceil(rate * (sound === 'cr' ? 1.5 : 0.65)), rate);
  const out = buffer.getChannelData(0);
  let seed = 42;
  let previous = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / rate;
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const noise = seed / 2147483648 - 1;
    const air = (noise - previous) * 0.5;
    previous = noise;
    switch (sound) {
      case 'bd':
        out[i] = 0.9 * Math.sin(2 * Math.PI * (48 * t + 2.4 * (1 - Math.exp(-52 * t)))) * Math.exp(-9 * t);
        break;
      case 'sd':
        out[i] = (0.44 * Math.sin(2 * Math.PI * 175 * t) * Math.exp(-25 * t) + 0.62 * noise * Math.exp(-16 * t));
        break;
      case 'rim':
        out[i] = (0.45 * Math.sin(2 * Math.PI * 700 * t) + noise * 0.25) * Math.exp(-64 * t);
        break;
      case 'cp':
        out[i] = 0.8 * air * Math.exp(-28 * (t < 0.036 ? t % 0.012 : t - 0.036));
        break;
      default:
        out[i] = air * 0.65 * Math.exp(-(sound === 'hh' ? 65 : sound === 'cr' ? 4 : 12) * t);
    }
  }
  return buffer;
}

export class SampleBank {
  private fonts = new Map<string, Sample[]>();
  private drums = new Map<string, AudioBuffer>();
  private pending = new Map<string, Promise<void>>();
  private failed = new Set<string>();

  constructor(private ctx: BaseAudioContext) {}

  private load(key: string, fetchResource: () => Promise<void>): Promise<void> {
    const existing = this.pending.get(key);
    if (existing) return existing;
    const promise = fetchResource().then(() => {
      this.failed.delete(key);
    }).catch((error) => {
      if (import.meta.env.DEV) console.warn(`Sample unavailable: ${key}`, error);
      // A failed request should neither block playback nor poison future retries.
      this.failed.add(key);
      this.pending.delete(key);
    });
    this.pending.set(key, promise);
    return promise;
  }

  async prepare(voicing: Voicing): Promise<boolean> {
    const keys: string[] = [];
    const jobs: Promise<void>[] = [];
    for (const [role, inst] of Object.entries(voicing)) {
      if (role === 'pulse' || !inst.sound?.startsWith('gm_')) continue;
      const name: string = inst.sound;
      keys.push(name);
      jobs.push(this.load(name, async () => {
        this.fonts.set(name, await loadFont(this.ctx, name));
      }));
    }
    const drums = Object.values(voicing.pulse ?? {}).flatMap(drum =>
      drum.layer ? [drum, { bank: drum.bank, sound: drum.layer.sound }] : [drum]);
    for (const drum of drums) {
      const key = `${drum.bank}_${drum.sound}`;
      keys.push(key);
      jobs.push(this.load(key, async () => {
        const path = kits[key as keyof typeof kits];
        if (!path) throw new Error(`No sample for ${key}`);
        const response = await fetchSample(DRUM_BASE + path);
        this.drums.set(key, await this.ctx.decodeAudioData(await response.arrayBuffer()));
      }));
    }
    await Promise.all(jobs);
    return !keys.some(key => this.failed.has(key));
  }

  drum(bank: string, sound: string): AudioBufferSourceNode {
    const key = `${bank}_${sound}`;
    const buffer = this.drums.get(key) ?? this.drums.get(sound) ?? synthDrum(this.ctx, sound);
    if (!this.drums.has(key)) this.drums.set(sound, buffer);
    return new AudioBufferSourceNode(this.ctx, { buffer });
  }

  instrument(sound: string, midi: number): AudioBufferSourceNode | undefined {
    const zones = this.fonts.get(sound);
    if (!zones) return;
    // Use the nearest root where velocity layers overlap or a zone is missing.
    const matching = zones.filter(z => z.low <= midi && midi <= z.high);
    const sample = (matching.length ? matching : zones).reduce((a, b) =>
      Math.abs(a.pitch - midi) <= Math.abs(b.pitch - midi) ? a : b);
    const { buffer, pitch, loopStart, loopEnd } = sample;
    return new AudioBufferSourceNode(this.ctx, {
      buffer, playbackRate: 2 ** ((midi - pitch) / 12),
      loop: loopStart > 0 && loopStart < loopEnd, loopStart, loopEnd,
    });
  }
}
