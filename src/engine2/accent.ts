import type { Role } from './types';

/** Default accent depth per role (only roles rendered on the 16-step grid use it). */
export const DEFAULT_ACCENT: Partial<Record<Role, number>> = {
  lead: 0.45,
  arp: 0.55,
};

function stepWeight(i: number): number {
  if (i % 16 === 0) return 1;
  if (i % 4 === 0) return 0.9;
  if (i % 2 === 0) return 0.78;
  return 0.66;
}

/**
 * Turn one bar's 16-step note string into a same-shaped gain string. Rests stay
 * rests; notes get `baseGain` scaled down on weaker metric positions by `depth`.
 */
export function accentBar(stepStr: string, baseGain: number, depth: number): string {
  return stepStr
    .split(' ')
    .map((tok, i) => {
      if (tok === '~') return '~';
      return (baseGain * (1 - depth * (1 - stepWeight(i)))).toFixed(3);
    })
    .join(' ');
}
