import type { Instrument, Role, Voicing } from './types';
import { PRESET } from './voices';

export type PitchedRole = Exclude<Role, 'pulse'>;

/** A replacement patch changes the sound and envelope. Keep placement,
 * gain, rhythmic articulation and spatial sends from the arrangement. */
export const PATCHES = {
  piano:    { name: 'Grand piano', params: { sound: 'gm_piano', attack: 0.005, decay: 0.6, sustain: 0.4, release: 0.9 } },
  rhodes:   { name: 'Electric piano', params: { sound: 'gm_epiano1', attack: 0.01, decay: 0.9, sustain: 0.38, release: 0.7 } },
  guitar:   { name: 'Jazz guitar', params: { sound: 'gm_electric_guitar_jazz', attack: 0.01, decay: 0.4, sustain: 0.35, release: 0.3 } },
  marimba:  { name: 'Marimba', params: { sound: 'gm_marimba', attack: 0.004, decay: 0.3, sustain: 0.2, release: 0.4 } },
  celesta:  { name: 'Celesta', params: { sound: 'gm_celesta', attack: 0.005, release: 1.4 } },
  vibes:    { name: 'Vibraphone', params: { sound: 'gm_vibraphone', attack: 0.006, decay: 0.8, sustain: 0.3, release: 0.7 } },
  harp:     { name: 'Harp', params: { sound: 'gm_orchestral_harp', attack: 0.005, decay: 0.7, sustain: 0.2, release: 0.6 } },
  sax:      { name: 'Alto sax', params: { sound: 'gm_alto_sax', attack: 0.035, decay: 0.3, sustain: 0.5, release: 0.35 } },
  trumpet:  { name: 'Muted trumpet', params: { sound: 'gm_muted_trumpet', attack: 0.05, decay: 0.3, sustain: 0.4, release: 0.58 } },
  choir:    { name: 'Choir', params: { sound: 'gm_voice_oohs', attack: 0.4, release: 1.4 } },
  cello:    { name: 'Cello', params: { sound: 'gm_cello', attack: 0.1, decay: 0.6, sustain: 0.6, release: 0.9 } },
  strings:  { name: 'Strings', params: { sound: 'gm_string_ensemble_2', attack: 0.2, release: 1.1 } },
  velvet:   { name: 'Warm pad', params: { ...PRESET.warmPad, attack: 0.28, release: 1.4 } },
  saw:      { name: 'Wide saw', params: { ...PRESET.superPad, attack: 0.15, release: 0.9 } },
  lead:     { name: 'Saw lead', params: { ...PRESET.sawLead, attack: 0.018, decay: 0.22, sustain: 0.55, release: 0.2 } },
  pluck:    { name: 'Plucked synth', params: PRESET.pluckArp },
  bell:     { name: 'FM glass', params: { ...PRESET.fmBell, attack: 0.005, decay: 0.3, sustain: 0.12, release: 0.8 } },
  bass:     { name: 'Upright bass', params: { sound: 'gm_acoustic_bass', attack: 0.01, decay: 0.5, sustain: 0.28, release: 0.4 } },
  fretless: { name: 'Fretless bass', params: { sound: 'gm_fretless_bass', attack: 0.015, decay: 0.5, sustain: 0.35, release: 0.35 } },
  sub:      { name: 'Sub bass', params: { ...PRESET.subBass, attack: 0.012, decay: 0.35, sustain: 0.5, release: 0.24 } },
  reese:    { name: 'Reese bass', params: { ...PRESET.reeseBass, attack: 0.01, decay: 0.28, sustain: 0.38, release: 0.25 } },
} satisfies Record<string, { name: string; params: Partial<Instrument> }>;

export type Patch = keyof typeof PATCHES;
export const DRUM_KITS = {
  RolandTR707: 'TR-707', RolandTR808: 'TR-808', RolandTR909: 'TR-909',
  LinnDrum: 'LinnDrum', AkaiMPC60: 'MPC60',
};
export type DrumKit = keyof typeof DRUM_KITS;
export type Patches = Partial<Record<PitchedRole, Patch>> & { pulse?: DrumKit };

export function patchVoicing(voicing: Voicing, patches: Patches): Voicing {
  const result = { ...voicing };
  const { pulse, ...pitched } = patches;
  if (voicing.pulse && pulse && Object.hasOwn(DRUM_KITS, pulse)) {
    result.pulse = Object.fromEntries(Object.entries(voicing.pulse).map(([name, drum]) =>
      [name, { ...drum, bank: pulse }]));
  }
  for (const [role, patch] of Object.entries(pitched) as [PitchedRole, Patch][]) {
    const original = voicing[role];
    if (!original || !Object.hasOwn(PATCHES, patch)) continue;
    const { gain, groove, responses, voiceLeading, accent, pan, room, delay, octaveOffset } = original;
    result[role] = { gain, groove, responses, voiceLeading, accent, pan, room, delay, octaveOffset, ...PATCHES[patch].params };
  }
  return result;
}
