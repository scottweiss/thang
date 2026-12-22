import type { Role } from './types';

export const DEFAULT_ACCENT: Partial<Record<Role, number>> = {
  lead: 0.45, arp: 0.55, pulse: 0.75,
};

export function stepWeight(i: number): number {
  if (i % 16 === 0) return 1;
  if (i % 4 === 0) return 0.9;
  if (i % 2 === 0) return 0.78;
  return 0.66;
}

/** Mirror the rhythmic weights in the gain pattern. A note lasting four
 * sixteenths (C4@4) gets one accent, not four separate note attacks. */
export function accentBar(stepStr: string, baseGain: number, depth: number): string {
  const tokens = stepStr.split(' ').map(token => {
    const [note, weight] = token.split('@');
    return { note, steps: Number(weight ?? 1) };
  });
  const total = tokens.reduce((sum, t) => sum + t.steps, 0);
  let cursor = 0;
  return tokens.map(({ note, steps }) => {
    const weight = stepWeight(Math.round(cursor * 16 / total));
    cursor += steps;
    const gain = (baseGain * (1 - depth * (1 - weight))).toFixed(3);
    return (note === '~' ? '~' : gain) + (steps > 1 ? `@${steps}` : '');
  }).join(' ');
}
