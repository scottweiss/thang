import type { Repl, Voice } from '@strudel/web';
import { nextOnGrid } from '../engine2/schedule';
import type { Role, Voicing } from '../engine2/types';
import { openMicrophone, type Microphone } from '../listen/microphone';
import { defaultMix, type Mix } from '../engine2/mix';
import type { AudioRack, NoteEvent } from './rack';

let context: AudioContext | undefined;
let rack: AudioRack | undefined;
let repl: Repl | undefined;
let loading: Promise<void> | undefined;
let volume = 0.8;
let mix = defaultMix();
let level = 0;
const noteListeners: ((note: NoteEvent) => void)[] = [];
let listener: (() => void) | undefined;
/** Stops waiting for a finger to go up. */
let disarm = () => {};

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
  // A finger on its way down may still scroll, so it does not count as a
  // gesture. On its way up it does. Once the clock runs nobody may start it
  // again: that would undo the next pause.
  disarm();
  if (ctx.state !== 'running') {
    const retry = () => void ctx.resume().catch(() => {});
    for (const type of ['pointerup', 'touchend']) addEventListener(type, retry, true);
    disarm = () => { for (const type of ['pointerup', 'touchend']) removeEventListener(type, retry, true); };
    resume.then(disarm, () => {});
  }
  if (!loading) {
    loading = import('./rack').then(async ({ createRack }) => {
      const graph = await createRack(ctx, () => listener?.());
      if (ctx !== context || ctx.state === 'closed') throw new Error('Audio context closed');
      rack = graph.rack;
      repl = graph.repl;
      rack.setVolume(volume);
      rack.setMix(mix);
      rack.setLevel(level);
      rack.onNote = note => { for (const hear of noteListeners) hear(note); };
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

export function setLevel(decibels: number): void {
  level = decibels;
  rack?.setLevel(level);
}

/** Every note, slightly ahead of when it sounds. */
export function onNote(listener: (note: NoteEvent) => void): void {
  noteListeners.push(listener);
}

export function holdNote(id: string, voice: Voice, role: Role, bpm: number): void {
  void rack?.hold(id, voice, role, bpm / 240);
}

export function releaseNote(id: string): void {
  rack?.letGo(id);
}

export async function listen(receive: (samples: Float32Array) => void): Promise<Microphone> {
  if (!context) throw new Error('Audio has not started');
  return openMicrophone(context, receive);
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
  disarm();
  await context?.suspend();
}

export function nowSeconds(): number {
  return context?.currentTime ?? 0;
}

/** What comes out of the speakers now. The clock runs ahead of them, by a
 * lot on wireless headphones. */
export function heardSeconds(): number {
  return context ? Math.max(0, context.currentTime - (context.outputLatency || context.baseLatency || 0)) : 0;
}

/** Cyclist.now() subtracts one 50 ms tick, while its audio latency is 100 ms. */
export function nowCycle(): number {
  const clock = repl?.scheduler;
  return clock?.started ? Math.max(0, clock.now() - 0.05 * clock.cps) : 0;
}

/** The first cycle the scheduler has not queried yet. */
export function queriedUntil(): number {
  const clock = repl?.scheduler;
  return clock?.started ? Math.ceil(clock.lastEnd * 1000) / 1000 : 0;
}

/** Skip and mood changes must start in the NEXT scheduler query, or the
 * downbeat lies in the already scheduled past. With a grid, wait for the
 * next line on it as well: a jump that lands between beats trips the groove. */
export function nextCycle(origin = 0, grid = 0): number {
  const clock = repl?.scheduler;
  if (!clock?.started) return 0;
  const next = grid ? nextOnGrid(queriedUntil(), origin, grid) : queriedUntil();
  rack?.release(nowSeconds() + Math.max(0, (next - nowCycle()) / clock.cps - 0.02), grid > 0);
  return next;
}

export function getMasterAnalyser(): AnalyserNode | null {
  return rack?.analyser ?? null;
}

export function recentMix() {
  return rack?.recent?.snapshot();
}
