type Filter = [b0: number, b1: number, b2: number, a1: number, a2: number];

function biquad(x: Float64Array, [b0, b1, b2, a1, a2]: Filter): Float64Array {
  const y = new Float64Array(x.length);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) {
    y[i] = b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1; x1 = x[i]; y2 = y1; y1 = y[i];
  }
  return y;
}

/** The two filters of BS.1770: a high shelf for the head, then a high pass. */
function weigh(x: Float64Array, rate: number): Float64Array {
  const shelf = Math.tan(Math.PI * 1681.974450955533 / rate);
  const q = 0.7071752369554196;
  const high = 10 ** (3.999843853973347 / 20);
  const band = high ** 0.4996667741545416;
  const a = 1 + shelf / q + shelf ** 2;
  const pass = Math.tan(Math.PI * 38.13547087602444 / rate);
  const r = 0.5003270373238773;
  const b = 1 + pass / r + pass ** 2;
  return biquad(biquad(x, [
    (high + band * shelf / q + shelf ** 2) / a, 2 * (shelf ** 2 - high) / a, (high - band * shelf / q + shelf ** 2) / a,
    2 * (shelf ** 2 - 1) / a, (1 - shelf / q + shelf ** 2) / a,
  ]), [1, -2, 1, 2 * (pass ** 2 - 1) / b, (1 - pass / r + pass ** 2) / b]);
}

/** Integrated loudness in LUFS with both BS.1770-4 gates, so the rests in a
 * sparse part do not make it count as quiet. */
export function loudness(channels: Float32Array[], rate: number): number {
  const weighted = channels.map(channel => weigh(Float64Array.from(channel), rate));
  const block = Math.round(rate * 0.4);
  const blocks: number[] = [];
  for (let start = 0; start + block <= weighted[0].length; start += Math.round(rate * 0.1)) {
    let power = 0;
    for (const channel of weighted) for (let i = start; i < start + block; i++) power += channel[i] ** 2;
    blocks.push(power / block);
  }
  const lufs = (power: number) => -0.691 + 10 * Math.log10(power);
  const mean = (list: number[]) => list.reduce((sum, power) => sum + power, 0) / list.length;
  const audible = blocks.filter(power => lufs(power) > -70);
  if (!audible.length) return -Infinity;
  const gate = lufs(mean(audible)) - 10;
  return lufs(mean(audible.filter(power => lufs(power) > gate)));
}
