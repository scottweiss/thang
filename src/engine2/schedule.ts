/**
 * Scheduling helpers. One bar = one Strudel cycle.
 *
 * Every evaluation sends Strudel a program covering the CURRENT phrase and
 * the NEXT one, anchored to an absolute cycle with `.late(startCycle)`.
 * Re-evaluating at a phrase boundary only appends the following phrase; the
 * events already being played are identical, so nothing restarts.
 */

const QUANTUM = 1000;

export function quantizeCycle(c: number): number {
  return Math.round(c * QUANTUM) / QUANTUM;
}

/** Ignore scheduler readings for this long after (re)start; `now()` is stale until the first tick. */
const STALE_WINDOW_MS = 250;

export function sanitizeCycle(raw: number, msSinceStart: number): number {
  if (!Number.isFinite(raw) || raw < 0 || msSinceStart < STALE_WINDOW_MS) return 0;
  return raw;
}

export interface ScheduleInput {
  cps: number;
  startCycle: number;
  currentBars: number;
  current: string;
  nextBars?: number;
  next?: string;
  /** Keep playing this until `startCycle`, when a jump waits for the beat. */
  outgoing?: string;
}

export function buildScheduleCode(input: ScheduleInput): string {
  const sections = [`[${input.currentBars}, ${input.current}]`];
  if (input.next !== undefined) {
    sections.push(`[${input.nextBars ?? input.currentBars}, ${input.next}]`);
  }
  const start = quantizeCycle(input.startCycle);
  const score = [`arrange(`, sections.join(',\n'), `).late(${start})`].join('\n');
  // Both parts share the cycle clock, so the seam is exact. Quantized starts
  // can round a boundary by half a thousandth; no note is ever that close.
  const seam = start - 0.5 / QUANTUM;
  const pattern = input.outgoing === undefined ? score
    : `stack(\n${input.outgoing}.filterWhen(t => t < ${seam}),\n${score}.filterWhen(t => t >= ${seam})\n)`;
  return `setCps(${input.cps})\n${pattern}`;
}

/** The pattern of a scheduled program, without the tempo that precedes it. */
export function scoreOf(code: string): string {
  return code.slice(code.indexOf('\n') + 1);
}

/** The next cycle at or after `earliest` on a grid that starts at `origin`. */
export function nextOnGrid(earliest: number, origin: number, grid: number): number {
  return quantizeCycle(origin + Math.ceil(quantizeCycle((earliest - origin) / grid)) * grid);
}
