import type { Instrument, Role, Voicing } from './types';
import { PRESET } from './voices';

export type PitchedRole = Exclude<Role, 'pulse'>;

/** A replacement patch changes the sound and envelope. Keep placement,
 * rhythmic articulation and spatial sends from the arrangement. */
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

/** How far each patch lands above the average one at the same gain, in dB.
 * Measured on soloed renders in twelve parts across eight moods. */
const PATCH_LOUDNESS: Record<Patch, number> = {
  piano: -0.4, rhodes: 0.8, guitar: -2.3, marimba: -6.8, celesta: 5.7, vibes: 3.9, harp: 1.7,
  sax: -1.3, trumpet: 0.2, choir: 3.4, cello: 0.3, strings: 2.1, velvet: 3.4, saw: 3.6,
  lead: -1.6, pluck: -7.7, bell: -0.9, bass: -4.2, fretless: 1.1, sub: 1.4, reese: -2.4,
};
/** The gain that puts an average patch at this part's PART_LEVEL. */
const ROLE_GAIN: Record<PitchedRole, number> = {
  bass: 0.476, chord: 0.224, pad: 0.17, arp: 0.184, lead: 0.4, color: 0.403,
};
/** Busier chord rhythms add up to more sound at the same gain, in dB. */
const GROOVE_LOUDNESS: Partial<Record<NonNullable<Instrument['groove']>, number>> = { gate: 4.7, waltz: 1.7 };
export const DRUM_KITS = {
  RolandTR707: 'TR-707', RolandTR808: 'TR-808', RolandTR909: 'TR-909',
  LinnDrum: 'LinnDrum', AkaiMPC60: 'MPC60',
};
export type DrumKit = keyof typeof DRUM_KITS;

/** Loudness of the recordings in LUFS. The 808 was sampled far quieter. */
const DRUM_LOUDNESS: Record<DrumKit, Record<string, number>> = {
  RolandTR707: { bd: -13.5, sd: -13.9, hh: -15, oh: -11.5, cp: -12.8, rim: -16.9, cr: -9.5 },
  RolandTR808: { bd: -23.2, sd: -21.8, hh: -25.7, oh: -16.8, cp: -16.7, rim: -24.2, cr: -20.9 },
  RolandTR909: { bd: -10.2, sd: -19.9, hh: -19.3, oh: -16.6, cp: -19.8, rim: -16.4, cr: -11.1 },
  LinnDrum: { bd: -14.9, sd: -13.2, hh: -14.7, oh: -11.7, cp: -12.7, rim: -15.8, cr: -7.9 },
  AkaiMPC60: { bd: -17.7, sd: -8.9, hh: -19.3, oh: -13.4, cp: -12.8, rim: -21.5, cr: -9 },
};

function fromKit(drum: Instrument, bank: DrumKit): Instrument {
  const matched = ({ sound, gain }: { sound: string; gain: number }) => {
    const change = DRUM_LOUDNESS[drum.bank as DrumKit]?.[sound] - DRUM_LOUDNESS[bank][sound];
    return Number.isFinite(change) ? gain * 10 ** (change / 20) : gain;
  };
  return { ...drum, bank, gain: matched(drum), ...(drum.layer && { layer: { ...drum.layer, gain: matched(drum.layer) } }) };
}
export type Patches = Partial<Record<PitchedRole, Patch>> & { pulse?: DrumKit };

export function patchVoicing(voicing: Voicing, patches: Patches): Voicing {
  const result = { ...voicing };
  const { pulse, ...pitched } = patches;
  if (voicing.pulse && pulse && Object.hasOwn(DRUM_KITS, pulse)) {
    result.pulse = Object.fromEntries(Object.entries(voicing.pulse).map(([name, drum]) =>
      [name, fromKit(drum, pulse)]));
  }
  for (const [role, patch] of Object.entries(pitched) as [PitchedRole, Patch][]) {
    const original = voicing[role];
    if (!original || !Object.hasOwn(PATCHES, patch)) continue;
    const { groove, responses, voiceLeading, accent, pan, room, roomSize, delay, octaveOffset } = original;
    // The original's gain was set for the original's sound. Match by ear, not by number.
    const gain = ROLE_GAIN[role] * 10 ** (-(PATCH_LOUDNESS[patch] + (groove && GROOVE_LOUDNESS[groove] || 0)) / 20);
    result[role] = { gain, groove, responses, voiceLeading, accent, pan, room, roomSize, delay, octaveOffset, ...PATCHES[patch].params };
    // A gate is all envelope. A slow patch would never open in a sixteenth.
    if (groove === 'gate') Object.assign(result[role], { attack: original.attack, release: original.release });
  }
  return result;
}
