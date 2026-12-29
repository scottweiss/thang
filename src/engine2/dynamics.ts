/**
 * Dynamics — translate a section's `intensity` (0–1) and a per-phrase
 * envelope value into multiplicative tweaks of an Instrument's gain,
 * attack, lpf, and reverb send. The Performer applies these to each
 * Instrument before generating its Strudel string, so audible loudness
 * and brightness actually track the section arc.
 *
 * The mapping is conservative (small ratios) — the goal is presence vs.
 * absence of an arc, not dramatic dynamic range. Drama comes from
 * which roles are active per section, which is already encoded in
 * sectionShape.activeRoles.
 */

import type { Instrument, Role, SectionShape, SectionType } from './types';

/**
 * Apply section-level dynamics to an Instrument. Returns a NEW Instrument
 * (does not mutate). Drums (role='pulse', expressed via the kick/snare/
 * hat/perc Instruments inside PulseVoicing) get a different curve — they
 * keep their attack short and don't open the LPF as much.
 *
 *   intensity      0–1, the section's target dynamic level
 *   phraseEnv      0–1, the per-phrase swell within that section
 *   role           which voicing role the instrument serves
 */
export function applyDynamics(
  inst: Instrument,
  intensity: number,
  phraseEnv: number,
  role: Role,
): Instrument {
  // Combined energy: section intensity dominates; per-phrase envelope adds
  // a small swell on top. Centred on 0.5 so a default mid-section feels neutral.
  const energy = intensity * 0.85 + phraseEnv * 0.15;
  const e = clamp01(energy);

  // Gain: gentler ±15% sweep from baseline. Big-section drama comes from
  // which roles are active, not from gain swings — overshooting here makes
  // section transitions feel jarring rather than dynamic.
  const gainMult = 0.85 + e * 0.30;         // [0.85, 1.15]

  // Attack: shorter at high energy, longer at low (pads breathe, peaks punch).
  // Drums are excluded — their attack is already at the floor.
  const attackMult =
    role === 'pulse' ? 1
    : 1 + (0.5 - e) * 0.40;                 // [0.8, 1.2]

  // LPF opens with energy. Pulse barely moves (drum samples have baked-in
  // brightness already); pitched roles get a more audible filter sweep.
  const lpfMult =
    role === 'pulse' ? 1 + (e - 0.5) * 0.10  // [0.95, 1.05]
                     : 1 + (e - 0.5) * 0.30; // [0.85, 1.15]

  // Room: slightly wetter at low energy (intros breathe), drier at peak.
  const roomMult = 1 + (0.5 - e) * 0.40;    // [0.8, 1.2]

  // Delay: mild scaling — peaks shouldn't wash out, intros shouldn't drown.
  const delayMult = 1 + (0.5 - e) * 0.25;   // [0.875, 1.125]

  return {
    ...inst,
    gain: inst.gain * gainMult,
    ...(inst.attack !== undefined && { attack: inst.attack * attackMult }),
    ...(inst.lpf    !== undefined && { lpf:    inst.lpf    * lpfMult    }),
    ...(inst.room   !== undefined && { room:   clamp01(inst.room  * roomMult)  }),
    ...(inst.delay  !== undefined && { delay:  clamp01(inst.delay * delayMult) }),
  };
}

/**
 * Per-phrase envelope value (0–1). Builds rise across their phrases,
 * breakdowns fall, peaks/grooves stay steady, intros breathe in.
 */
export function phraseEnvelope(
  phraseIdx: number,
  phrasesInSection: number,
  sectionType: SectionType,
): number {
  if (phrasesInSection <= 1) return 0.5;
  // Position in [0, 1]
  const t = phraseIdx / (phrasesInSection - 1);
  switch (sectionType) {
    case 'intro':     return 0.3 + t * 0.4;     // gentle ramp 0.3 → 0.7
    case 'build':     return 0.4 + t * 0.6;     // crescendo  0.4 → 1.0
    case 'peak':      return 0.7 + t * 0.2;     // steady-high 0.7 → 0.9
    case 'breakdown': return 0.7 - t * 0.5;     // decrescendo 0.7 → 0.2
    case 'groove':    return 0.55 + Math.sin(t * Math.PI) * 0.15;  // gentle wave around 0.55
  }
}

function clamp01(x: number): number {
  return Math.max(0, Math.min(1, x));
}

/** Blend the energy of neighboring sections for the parts that play through.
 * An instrument uses a single envelope/filter setting for a whole phrase.
 * Individual attacks below can move much faster. */
export function phraseIntensity(
  type: SectionType, section: SectionShape, index: number, count: number, previous?: SectionShape, next?: SectionShape,
): number {
  const target = section.intensity;
  const entry = index === 0 && previous ? (previous.intensity - target) * 0.25 : 0;
  const exit = index === count - 1 && next ? (next.intensity - target) * 0.25 : 0;
  const ramp = (phraseEnvelope(index, count, type) - 0.5) * 0.19;
  return clamp01(target + entry + exit + ramp);
}

/** Attack weights, by bar. The rhythm section establishes the new downbeat
 * first. High parts enter later and leave earlier, clearing space for a fill.
 * Never retrigger a held chord or touch the release of a sounding note. */
const ENTRANCE: Record<Role, number[]> = {
  bass:  [0.74, 0.94, 1, 1],
  pulse: [0.68, 0.9, 1, 1],
  chord: [0.67, 0.9, 1, 1],
  pad:   [0.56, 0.8, 0.96, 1],
  arp:   [0.42, 0.74, 0.94, 1],
  lead:  [0.8, 0.96, 1, 1],
  color: [0.38, 0.65, 0.9, 1],
};

export function transition(
  pattern: string, role: Role, entering: boolean, leaving: boolean,
): string {
  if (!entering && !leaving) return pattern;
  const curve = ENTRANCE[role];
  const weights = curve.map((value, i) => Math.min(entering ? value : 1, leaving ? curve[3 - i] : 1));
  return `${pattern}.mul(gain("${weights.join(' ')}".slow(4)))`;
}
