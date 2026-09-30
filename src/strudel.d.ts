declare module '@strudel/web' {
  export function initStrudel(options?: Record<string, any>): Promise<any>;
  export function evaluate(code: string, autoplay?: boolean): Promise<any>;
  export function hush(): void;
  export function samples(source: string | Record<string, any>, base?: string, options?: Record<string, any>): Promise<void>;
}

declare module '@strudel/soundfonts' {
  export function registerSoundfonts(): Promise<void>;
  export function setSoundfontUrl(url: string): void;
  export function getFontBufferSource(name: string, value: any, ctx: AudioContext): Promise<AudioBufferSourceNode>;
}

declare module '@strudel/soundfonts/gm.mjs' {
  const gm: Record<string, string[]>;
  export default gm;
}

// Used by the node-side test helper only (src/engine2/test-support).
declare module '@strudel/core';
declare module '@strudel/mini';
declare module '@strudel/transpiler';
