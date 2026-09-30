import * as core from '@strudel/core';
import * as mini from '@strudel/mini';
import { transpiler } from '@strudel/transpiler';

let ready: Promise<unknown> | null = null;

/** Evaluate Strudel code in node (no audio) and return the resulting Pattern. */
export async function evalPattern(code: string): Promise<any> {
  if (!ready) {
    ready = (async () => {
      mini.miniAllStrings();
      await (core as any).evalScope(core, mini, { setCps: () => {} });
    })();
  }
  await ready;
  const { pattern } = await (core as any).evaluate(code, transpiler);
  return pattern;
}

/** Onset events of a pattern between two cycles, as { begin, value }. */
export function onsets(pattern: any, from: number, to: number) {
  return pattern
    .queryArc(from, to)
    .filter((h: any) => h.hasOnset())
    .map((h: any) => ({ begin: Number(h.whole.begin), value: h.value }))
    .sort((a: any, b: any) => a.begin - b.begin);
}
