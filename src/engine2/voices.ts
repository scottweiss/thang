/**
 * Native Strudel synth presets. A preset is a Partial<Instrument>: spread it
 * at the top of an Instrument literal and keep the literal's own keys (gain,
 * pan, octaveOffset, room, ...) after it so they override the preset.
 *
 * Starting values are deliberately conservative; final levels are set by ear
 * per mood in the gain-staging pass.
 */
import type { Instrument } from './types';

export const PRESET = {
  /** Wide detuned saw pad with a slow filter bloom */
  superPad: {
    sound: 'supersaw', unison: 5, spread: 0.8, detune: 0.25,
    lpf: 1600, lpenv: 2.5, lpattack: 0.9, lpdecay: 1.5, lpsustain: 0.5,
  },
  /** Darker, narrower pad */
  warmPad: {
    sound: 'supersaw', unison: 3, spread: 0.5, detune: 0.15,
    lpf: 1100, lpenv: 1.5, lpattack: 0.6, lpdecay: 1.2, lpsustain: 0.6,
    vib: 4, vibmod: 0.08,
  },
  /** Mono-ish saw lead with filter pluck and gentle vibrato */
  sawLead: {
    sound: 'sawtooth', lpf: 3500, lpenv: 3, lpattack: 0.005, lpdecay: 0.3, lpsustain: 0.2,
    vib: 5, vibmod: 0.12, distort: 0.1,
  },
  /** Short saw pluck for arpeggios */
  pluckArp: {
    sound: 'sawtooth', attack: 0.003, decay: 0.16, sustain: 0, release: 0.08,
    lpf: 2600, lpenv: 4, lpattack: 0.001, lpdecay: 0.14, lpsustain: 0,
  },
  /** FM bell / glass */
  fmBell: {
    sound: 'sine', fmIndex: 4, fmH: 3.5, fmEnv: 3, fmDecay: 0.6,
  },
  /** Sine sub with a touch of saturation so it survives small speakers */
  subBass: {
    sound: 'sine', distort: 0.15,
  },
  /** Detuned mono saw bass (liquid dnb reese) */
  reeseBass: {
    sound: 'supersaw', unison: 3, spread: 0, detune: 0.4,
    lpf: 500, lpenv: 2, lpattack: 0.01, lpdecay: 0.4, lpsustain: 0.5, distort: 0.2,
  },
  /** Plucky rolling saw bass (trance) */
  rollingBass: {
    sound: 'sawtooth', attack: 0.003, decay: 0.12, sustain: 0.4, release: 0.05,
    lpf: 420, lpenv: 3, lpattack: 0.003, lpdecay: 0.12, lpsustain: 0.15,
  },
  /** FM bass (syro) */
  fmBass: {
    sound: 'sine', fmIndex: 2.5, fmH: 1, fmEnv: 2, fmDecay: 0.3, distort: 0.1,
  },
} satisfies Record<string, Partial<Instrument>>;
