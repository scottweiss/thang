/** One analysis frame, every ten milliseconds of audio. */
export interface Frame {
  /** Seconds since the first sample, at the center of the window. */
  time: number;
  /** Fractional MIDI pitch. Only meaningful where `clarity` is high. */
  midi: number;
  /** 0 for noise and silence, close to 1 for a steady tone. */
  clarity: number;
  /** RMS level in dBFS. */
  level: number;
}

const WINDOW = 0.048;
const HOP = 0.01;
const LOWEST = 72;
const HIGHEST = 1100;

/** McLeod's normalized square difference on a decimated signal. A voice
 * rarely hums above 1 kHz, so 16 kHz leaves the shape of the period intact
 * and keeps the search far below a millisecond per frame. */
export class PitchTracker {
  private factor: number;
  private rate: number;
  private size: number;
  private hop: number;
  private minLag: number;
  private maxLag: number;
  private buffer: Float32Array;
  private filled = 0;
  private consumed = 0;
  private sum = 0;
  private count = 0;
  private slow = 0;

  constructor(sampleRate: number) {
    this.factor = Math.max(1, Math.round(sampleRate / 16000));
    this.rate = sampleRate / this.factor;
    this.size = Math.round(WINDOW * this.rate);
    this.hop = Math.round(HOP * this.rate);
    this.minLag = Math.floor(this.rate / HIGHEST);
    this.maxLag = Math.ceil(this.rate / LOWEST);
    this.buffer = new Float32Array(this.size);
  }

  push(samples: Float32Array): Frame[] {
    const frames: Frame[] = [];
    for (const sample of samples) {
      this.sum += sample;
      if (++this.count < this.factor) continue;
      const value = this.sum / this.factor;
      this.sum = this.count = 0;
      // Handling noise and breath sit below the voice.
      this.slow += (value - this.slow) * 0.02;
      this.buffer[this.filled++] = value - this.slow;
      if (this.filled < this.size) continue;
      frames.push(this.analyze((this.consumed + this.size / 2) / this.rate));
      this.buffer.copyWithin(0, this.hop);
      this.filled -= this.hop;
      this.consumed += this.hop;
    }
    return frames;
  }

  private analyze(time: number): Frame {
    const { buffer: x, size, minLag, maxLag } = this;
    let energy = 0;
    for (let i = 0; i < size; i++) energy += x[i] * x[i];
    const level = 10 * Math.log10(energy / size + 1e-12);
    if (level < -66) return { time, midi: 0, clarity: 0, level };
    // Shrink the two energy terms along with the overlap, in place.
    let norm = 2 * energy;
    const nsdf = new Float32Array(maxLag + 2);
    for (let lag = 1; lag <= maxLag + 1; lag++) {
      norm -= x[lag - 1] * x[lag - 1] + x[size - lag] * x[size - lag];
      if (lag < minLag - 1) continue;
      let product = 0;
      for (let i = 0; i < size - lag; i++) product += x[i] * x[i + lag];
      nsdf[lag] = norm > 0 ? 2 * product / norm : 0;
    }
    let best = 0;
    const peaks: number[] = [];
    for (let lag = minLag; lag <= maxLag; lag++) {
      if (nsdf[lag] <= 0 || nsdf[lag] < nsdf[lag - 1] || nsdf[lag] <= nsdf[lag + 1]) continue;
      peaks.push(lag);
      best = Math.max(best, nsdf[lag]);
    }
    // Every multiple of the period correlates. Take the first good one, not
    // the tallest, or a steady tone reads an octave low.
    const lag = peaks.find(p => nsdf[p] >= best * 0.9);
    if (!lag) return { time, midi: 0, clarity: 0, level };
    const [a, b, c] = [nsdf[lag - 1], nsdf[lag], nsdf[lag + 1]];
    const bend = a - 2 * b + c;
    const offset = bend < 0 ? Math.max(-0.5, Math.min(0.5, 0.5 * (a - c) / bend)) : 0;
    return { time, level, clarity: Math.min(1, b), midi: 69 + 12 * Math.log2(this.rate / (lag + offset) / 440) };
  }
}
