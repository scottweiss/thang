import type { Role } from '../../../engine2/types';
import { arp } from './arp';
import { bass } from './bass';
import { chord } from './chord';
import { color } from './color';
import { lead } from './lead';
import { pad } from './pad';
import { pulse } from './pulse';

/** One body per part of the arrangement. */
export const SPECIES: Record<Role, string> = { chord, pulse, arp, bass, lead, pad, color };
