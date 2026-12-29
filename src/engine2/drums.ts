import type { Mood } from '../types';
import type { PulsePattern, SectionType } from './types';

interface Beat {
  kick?: number[];
  hat: number[];
  /** Alternate the first two hat pickups. Save the third for Peak. */
  pickups: [number, number, number];
}

/** Sixteenth-note positions, counted from zero. Only move the kick where
 * it can answer the bass. The club beats keep all four downbeats and
 * Disco's closed hats leave the offbeats to the open hat. */
const BEATS: Partial<Record<Mood, [Beat, Beat]>> = {
  trance: [
    { hat: [2, 6, 7, 10, 14], pickups: [3, 15, 11] },
    { hat: [1, 2, 6, 9, 10, 14], pickups: [5, 13, 15] },
  ],
  disco: [
    { hat: [0, 3, 4, 8, 12], pickups: [7, 15, 11] },
    { hat: [0, 5, 8, 11, 13], pickups: [1, 9, 15] },
  ],
  lofi: [
    { kick: [0, 6, 10], hat: [0, 4, 6, 10, 12], pickups: [2, 14, 11] },
    { kick: [0, 3, 8, 14], hat: [0, 2, 6, 8, 12], pickups: [5, 10, 14] },
  ],
  downtempo: [
    { kick: [0, 6], hat: [2, 4, 8, 12, 14], pickups: [3, 11, 6] },
    { kick: [0, 10, 15], hat: [0, 3, 6, 9, 12], pickups: [5, 14, 8] },
  ],
  blockhead: [
    { kick: [0, 3, 6, 10], hat: [0, 2, 5, 8, 10, 14], pickups: [6, 13, 15] },
    { kick: [0, 7, 8, 14], hat: [0, 3, 4, 6, 10, 12], pickups: [2, 11, 14] },
  ],
  xtal: [
    { kick: [0, 6, 11], hat: [2, 6, 9, 14], pickups: [3, 13, 10] },
    { kick: [0, 7, 14], hat: [0, 3, 8, 11, 14], pickups: [6, 10, 15] },
  ],
  syro: [
    { kick: [0, 3, 9, 14], hat: [0, 2, 5, 8, 11, 14], pickups: [1, 10, 15] },
    { kick: [0, 5, 6, 11, 13], hat: [1, 3, 6, 8, 10, 13, 15], pickups: [2, 9, 12] },
  ],
  dnb: [
    { kick: [0, 6, 10], hat: [0, 2, 3, 4, 6, 8, 9, 10, 12, 14, 15], pickups: [7, 13, 11] },
    { kick: [0, 10, 14], hat: [0, 1, 2, 4, 6, 7, 8, 10, 11, 12, 14], pickups: [3, 9, 15] },
  ],
};

function hits(sample: string, steps: number[]): string {
  return Array.from({ length: 16 }, (_, i) => steps.includes(i) ? sample : '~').join(' ');
}

/** Keep the take's kick against the bass, but trade hat figures on later
 * passes. Build adds pickups, Peak rides them, Groove leaves space again.
 * The composer owns breaks, backbeats, third-bar replies and final fills. */
export function developPulse(
  pulse: PulsePattern | null, mood: Mood, section: SectionType, rhythm: number, pass: number, phraseIdx: number,
): PulsePattern | null {
  const beats = BEATS[mood];
  if (!pulse || !beats || section === 'breakdown') return pulse;
  // The first choice always means the composer's own part.
  const choices = [undefined, ...beats];
  const kick = choices[rhythm]?.kick;
  const ride = choices[(rhythm + pass) % choices.length];
  if (!kick && !ride) return pulse;
  const baseline = { ...pulse.baseline };
  if (kick && baseline.kick) baseline.kick = hits('bd', kick);
  if (ride && baseline.hat) {
    const steps = [...ride.hat];
    const pickup = ride.pickups[(phraseIdx + pass) % 2];
    if (section === 'peak') steps.push(pickup, ride.pickups[2]);
    if (section === 'build' && phraseIdx > 0) steps.push(pickup);
    if (section === 'groove' && phraseIdx % 2) steps.push(pickup);
    baseline.hat = hits('hh', steps);
  }
  return { ...pulse, baseline };
}
