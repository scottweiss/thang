/// <reference types="vite/client" />

declare module '@strudel/web' {
  export interface Voice {
    s: string;
    note?: string | number;
    bank?: string;
    gain?: number;
    nudge?: number;
    attack?: number;
    decay?: number;
    sustain?: number;
    release?: number;
    duration: number;
    duckorbit?: number;
    [control: string]: unknown;
  }
  export interface Hap {
    context: { tags?: string[] };
    value: Voice;
    whole: { begin: number; end: number };
    duration: number;
    hasOnset(): boolean;
  }
  export interface Pattern {
    queryArc(begin: number, end: number, controls?: { _cps: number }): Hap[];
  }
  export interface Repl {
    scheduler: { now(): number; lastEnd: number; cps: number; started: boolean };
    evaluate(code: string, autoplay?: boolean): Promise<Pattern | undefined>;
    setCps(cps: number): void;
    state: { evalError?: Error };
    stop(): void;
  }
  export interface Sound {
    node: AudioNode;
    stop(at: number): void;
    nodes: Record<string, AudioNode[]>;
  }
  type Trigger = (t: number, voice: Voice, ended: () => void, cps: number) => Sound | Promise<Sound>;
  export function webaudioRepl(options: {
    audioContext: BaseAudioContext;
    transpiler: unknown;
    getTime?: () => number;
    setInterval?: (callback: () => void, ms: number) => () => void;
    clearInterval?: (stop: () => void) => void;
    defaultOutput?: (hap: Hap, deadline: number, duration: number, cps: number, time: number) => Promise<void>;
  }): Repl;
  export const transpiler: unknown;
  export function miniAllStrings(): void;
  export function defaultPrebake(): Promise<void>;
  export function loadWorklets(): Promise<void>;
  export function setMaxPolyphony(n: number): void;
  export function setSuperdoughAudioController(controller: null): void;
  export function resetGlobalEffects(): void;
  export function getSuperdoughAudioController(): {
    output: { destinationGain: GainNode };
    getOrbit(index: number): { output: GainNode };
  };
  export function superdough(value: Voice, time: number, duration: number, cps: number, cycle: number): Promise<void>;
  export function registerSound(name: string, trigger: Trigger): void;
  export function getSound(name: string): { onTrigger: Trigger };
  export function getADSRValues(params: (number | undefined)[]): [number, number, number, number];
  export function getParamADSR(
    param: AudioParam, a: number, d: number, s: number, r: number,
    low: number, high: number, begin: number, end: number, curve: string,
  ): void;
  export function noteToMidi(note: string): number;
}

declare module '@strudel/soundfonts/gm.mjs' {
  const gm: Record<string, string[]>;
  export default gm;
}

declare module '@strudel/core';
declare module '@strudel/mini';
declare module '@strudel/transpiler';
