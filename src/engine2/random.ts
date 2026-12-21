/** The seed travels with a take. Each composer owns its stream, including when
 * two pieces are being prepared at the same time (playback and export). */
export function freshSeed(): number {
  return crypto.getRandomValues(new Uint32Array(1))[0];
}

export class ComposerRandom {
  constructor(private state = freshSeed()) {}

  /** Mulberry32, deliberately stable across engines and JS runtimes. */
  protected random(): number {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  protected pick<T>(values: readonly T[]): T {
    return values[Math.floor(this.random() * values.length)];
  }
}

/** Jump straight to any pass without replaying the intervening composition.
 * Mixing the index into the original seed also makes a late save portable. */
export function variationSeed(seed: number, index: number): number {
  let x = (seed + Math.imul(index, 0x9e3779b9)) >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x21f0aaad);
  x = Math.imul(x ^ (x >>> 15), 0x735a2d97);
  return (x ^ (x >>> 15)) >>> 0;
}
