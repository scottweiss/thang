import type { Role, Voicing } from './types';

export const ROLES: Role[] = ['pulse', 'bass', 'chord', 'pad', 'arp', 'lead', 'color'];

export interface Mix {
  /** Percent of the composer's original gain, where 100 = unity. */
  levels: Partial<Record<Role, number>>;
  muted: Role[];
  solo?: Role;
}

export function defaultMix(): Mix {
  return { levels: {}, muted: [] };
}

export function gainFor(mix: Mix, role: Role): number {
  if (mix.solo ? mix.solo !== role : mix.muted.includes(role)) return 0;
  return (mix.levels[role] ?? 100) / 100;
}

export function activeRoles(voicing: Voicing): Role[] {
  return ROLES.filter(role => voicing[role] !== undefined);
}
