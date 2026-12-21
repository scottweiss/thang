import type { Sound, Voice } from '@strudel/web';

type Strudel = typeof import('@strudel/web');

/** A detuned stack of native, band-limited saws. Strudel still handles the
 * envelopes, filters and sends. Only pitch and pan need a node per voice. */
export function unison(
  ctx: BaseAudioContext, web: Strudel, time: number, value: Voice, done: () => void,
): Sound {
  const { note, attack, decay, sustain, release, duration } = value;
  const midi = typeof note === 'number' ? note : web.noteToMidi(note ?? 'c4');
  const frequency = 440 * 2 ** ((midi - 69) / 12);
  const count = Number(value.unison ?? 5);
  const spread = Number(value.spread ?? 0.6);
  const cents = Number(value.detune ?? 0.18) * 100;
  const [a, d, s, r] = web.getADSRValues([attack, decay, sustain, release]);
  const env = new GainNode(ctx, { gain: 0 });
  web.getParamADSR(env.gain, a, d, s, r, 0, 0.3 / Math.sqrt(count), time, time + duration, 'linear');

  let depth: GainNode | undefined;
  const sources: OscillatorNode[] = [];
  if (value.vib) {
    const lfo = new OscillatorNode(ctx, { frequency: Number(value.vib) });
    depth = new GainNode(ctx, { gain: Number(value.vibmod ?? 0.5) * 100 });
    lfo.connect(depth);
    lfo.start(time);
    sources.push(lfo);
  }
  for (let i = 0; i < count; i++) {
    const position = count === 1 ? 0 : i / (count - 1) - 0.5;
    const oscillator = new OscillatorNode(ctx, { type: 'sawtooth', frequency, detune: position * cents });
    depth?.connect(oscillator.detune);
    const pan = position * 2 * spread * (i % 2 ? -1 : 1);
    if (pan) oscillator.connect(new StereoPannerNode(ctx, { pan })).connect(env);
    else oscillator.connect(env);
    // Offset the phase before the shared envelope opens. This avoids
    // a loud coherent attack and keeps the center pitch steady in mono.
    const phase = (i * 0.61803398875 + midi * 0.17) % 1;
    oscillator.start(Math.max(0, time - phase / frequency));
    sources.push(oscillator);
  }
  sources[0].onended = () => {
    for (const osc of sources) osc.disconnect();
    depth?.disconnect();
    env.disconnect();
    done();
  };
  const stop = (at: number) => sources.forEach(osc => osc.stop(at));
  stop(time + duration + r + 0.01);
  return { node: env, nodes: { source: sources }, stop };
}
