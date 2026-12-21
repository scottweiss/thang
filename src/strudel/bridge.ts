import type { Repl } from '@strudel/web';
import type { Voicing } from '../engine2/types';
import { defaultMix, type Mix } from '../engine2/mix';
import type { AudioRack } from './rack';

let context: AudioContext | undefined;
let rack: AudioRack | undefined;
let repl: Repl | undefined;
let loading: Promise<void> | undefined;
let volume = 0.8;
let mix = defaultMix();
let listener: (() => void) | undefined;

/** Start the context inside the gesture, before any dynamic imports.
 * Concurrent starts share a promise. A rejected start can be retried. */
export async function initStrudel(tick: () => void, onClosed: () => void): Promise<void> {
  listener = tick;
  if (!context || context.state === 'closed') {
    context = new AudioContext();
    loading = undefined;
    rack = undefined;
    repl = undefined;
  }
  const ctx = context;
  ctx.onstatechange = () => {
    if (ctx === context && ctx.state === 'closed' && listener) onClosed();
  };
  const resume = ctx.resume();
  if (!loading) {
    loading = import('./rack').then(async ({ createRack }) => {
      const graph = await createRack(ctx, () => listener?.());
      if (ctx !== context || ctx.state === 'closed') throw new Error('Audio context closed');
      rack = graph.rack;
      repl = graph.repl;
      rack.setVolume(volume);
      rack.setMix(mix);
    }).catch(err => {
      if (ctx === context) loading = undefined;
      throw err;
    });
  }
  await Promise.all([resume, loading]);
}

export async function prepareSamples(voicing: Voicing): Promise<boolean> {
  return rack ? rack.samples.prepare(voicing) : false;
}

export function isReady(): boolean {
  return Boolean(repl) && context?.state !== 'closed';
}

/** Mobile browsers can suspend the audio context while an app is away. */
export async function resumeIfInterrupted(): Promise<void> {
  if (context && context.state !== 'running' && context.state !== 'closed') await context.resume();
}

export async function evaluate(code: string): Promise<void> {
  if (!repl) throw new Error('Audio has not started');
  // Strudel reports compilation errors in state and resolves with undefined.
  const pattern = await repl.evaluate(code);
  if (!pattern) throw repl.state.evalError ?? new Error('Could not play this pattern');
}

export function setVolume(level: number): void {
  volume = Math.min(1, Math.max(0, level));
  rack?.setVolume(volume);
}

export function setMix(settings: Mix): void {
  mix = settings;
  rack?.setMix(mix);
}

export function setTempo(bpm: number): void {
  repl?.setCps(bpm / 240);
}

export function hush(): void {
  listener = undefined;
  repl?.stop();
  rack?.release();
}

export async function suspend(): Promise<void> {
  await context?.suspend();
}

export function nowSeconds(): number {
  return context?.currentTime ?? 0;
}

/** Cyclist.now() subtracts one 50 ms tick, while its audio latency is 100 ms. */
export function nowCycle(): number {
  const clock = repl?.scheduler;
  return clock?.started ? Math.max(0, clock.now() - 0.05 * clock.cps) : 0;
}

/** Skip and mood changes must start in the NEXT scheduler query, or the
 * downbeat lies in the already scheduled past. Round up to the engine grid. */
export function nextCycle(): number {
  const clock = repl?.scheduler;
  if (!clock?.started) return 0;
  const next = Math.ceil(clock.lastEnd * 1000) / 1000;
  rack?.release(nowSeconds() + Math.max(0, (next - nowCycle()) / clock.cps - 0.02));
  return next;
}

export function getMasterAnalyser(): AnalyserNode | null {
  return rack?.analyser ?? null;
}

export function recentMix() {
  return rack?.recent?.snapshot();
}
