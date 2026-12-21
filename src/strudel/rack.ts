import type { Hap, Repl, Sound, Voice } from '@strudel/web';
import { defaultMix, gainFor, type Mix } from '../engine2/mix';
import type { Role } from '../engine2/types';
import { SampleBank } from './samples';
import { audioTimers } from './clock';
import { unison } from './unison';
import { RecentMix } from './recent';

type Strudel = typeof import('@strudel/web');

/** An odd number of points puts silence exactly at zero. The shaper is
 * fed at half level to leave room for transients above full scale. Restore
 * unity gain up to 0.82, then round off peaks below a ceiling of 0.96. */
export function peakCurve() {
  const curve = new Float32Array(8193);
  const knee = 0.82;
  const room = 0.96 - knee;
  for (let i = 0; i < curve.length; i++) {
    const x = 4 * i / (curve.length - 1) - 2;
    curve[i] = Math.abs(x) <= knee ? x
      : Math.sign(x) * (knee + room * Math.tanh((Math.abs(x) - knee) / room));
  }
  return curve;
}

export function roleOf(hap: Hap): Role {
  return (hap.context.tags?.[0] ?? (hap.value.bank ? 'pulse' : 'chord')) as Role;
}

/** Native synth substitutions keep every part playable before a soundfont
 * arrives. The next attack uses the sample without cutting a held note. */
function substitute(name: string, voice: Voice): string {
  if (name.includes('bass')) {
    Object.assign(voice, { fmi: 0.7, fmh: 2, fmdecay: 0.25, fmsustain: 0 });
    return 'sine';
  }
  if (/box|celesta|vibraphone|glockenspiel|marimba|kalimba/.test(name)) {
    Object.assign(voice, { fmi: 2, fmh: 3.5, fmdecay: 0.28, fmsustain: 0, decay: 0.32, sustain: 0.08 });
    return 'sine';
  }
  if (/piano|guitar|clavinet/.test(name)) {
    Object.assign(voice, { fmi: 1.25, fmh: 2, fmdecay: 0.22, fmsustain: 0.08 });
    return 'triangle';
  }
  return 'triangle';
}

/** One instance per audio context. The source faders allow mute and solo to
 * affect already sounding notes without restarting the shared FX or clock. */
export class AudioRack {
  readonly samples: SampleBank;
  readonly analyser: AnalyserNode;
  readonly recent?: RecentMix;
  private volume: GainNode;
  private mix: Mix = defaultMix();
  private voices = new Map<GainNode, Role>();

  constructor(private ctx: BaseAudioContext, private web: Strudel, private worklets: boolean) {
    this.samples = new SampleBank(ctx);
    web.registerSound('thang', this.source);
    const controller = web.getSuperdoughAudioController();
    const gain = controller.output.destinationGain;
    const compressor = new DynamicsCompressorNode(ctx, {
      threshold: -6, knee: 6, ratio: 14, attack: 0.002, release: 0.12,
    });
    const trim = new GainNode(ctx, { gain: 0.5 });
    const limiter = new WaveShaperNode(ctx, { curve: peakCurve() });
    this.volume = new GainNode(ctx, { gain: 0.8 });
    this.analyser = new AnalyserNode(ctx, { fftSize: 2048, smoothingTimeConstant: 0.68 });
    gain.disconnect();
    gain.connect(compressor).connect(trim).connect(limiter).connect(this.volume).connect(this.analyser).connect(ctx.destination);
    // Keep recent audio independent of monitor volume and offline rendering.
    // Failure to install an optional tap must never block the first note.
    if (ctx instanceof AudioContext && ctx.audioWorklet) {
      this.recent = new RecentMix(ctx.sampleRate);
      void this.recent.connect(limiter).catch(() => this.recent?.clear());
    }
    // Drum-only solos can be the first note on a fresh graph.
    controller.getOrbit(1);
  }

  setVolume(level: number): void {
    this.volume.gain.setTargetAtTime(level, this.ctx.currentTime, 0.015);
  }

  setMix(mix: Mix): void {
    this.mix = mix;
    for (const [gain, role] of this.voices) {
      gain.gain.setTargetAtTime(gainFor(mix, role), this.ctx.currentTime, 0.012);
    }
  }

  /** Fade existing voices on a seek. Normal phrase changes leave tails intact. */
  release(at = this.ctx.currentTime): void {
    for (const [gain] of this.voices) {
      gain.gain.cancelScheduledValues(at);
      gain.gain.setTargetAtTime(0, at, 0.009);
    }
    this.voices.clear();
  }

  async play(hap: Hap, time: number, duration: number, cps: number): Promise<void> {
    const role = roleOf(hap);
    const { s, bank, nudge, ...controls } = hap.value;
    const voice: Voice = { ...controls, duration, s: 'thang', soundName: s, kit: bank, role };
    if (!this.worklets) delete voice.distort;
    if (!gainFor(this.mix, role)) delete voice.duckorbit;
    const onset = Math.max(0, time + (nudge ?? 0));
    await this.web.superdough(voice, onset, duration, cps, Number(hap.whole.begin));
  }

  private source = async (time: number, voice: Voice, ended: () => void, cps: number): Promise<Sound> => {
    const name = String(voice.soundName);
    const role = voice.role as Role;
    const fader = new GainNode(this.ctx, { gain: gainFor(this.mix, role) });
    const done = () => {
      this.voices.delete(fader);
      ended();
    };
    let source: AudioBufferSourceNode | undefined;
    if (voice.kit) {
      source = this.samples.drum(String(voice.kit), name);
    } else if (name.startsWith('gm_')) {
      const midi = typeof voice.note === 'number' ? voice.note : this.web.noteToMidi(voice.note ?? 'c4');
      source = this.samples.instrument(name, midi);
    }
    let sound: Sound;
    if (source) {
      const { attack, decay, sustain, release, duration } = voice;
      const [a, d, s, r] = this.web.getADSRValues([attack, decay, sustain, release]);
      const env = this.ctx.createGain();
      this.web.getParamADSR(env.gain, a, d, s, r, 0, voice.kit ? 1 : 0.56, time, time + duration, 'linear');
      source.connect(env);
      source.onended = () => { source.disconnect(); env.disconnect(); done(); };
      source.start(time);
      source.stop(time + duration + r + 0.01);
      sound = { node: env, nodes: { source: [source] }, stop: at => source.stop(at) };
    } else if (name === 'supersaw') {
      sound = unison(this.ctx, this.web, time, voice, done);
    } else {
      const synth = name.startsWith('gm_') ? substitute(name, voice) : name;
      sound = await this.web.getSound(synth).onTrigger(time, { ...voice, s: synth }, done, cps);
    }
    this.voices.set(fader, role);
    sound.node.connect(fader);
    return { ...sound, node: fader };
  };
}

/** Construct the same Strudel graph for live and offline audio. Avoid the
 * bundled initStrudel mousedown listener: Play is already a user gesture. */
export async function createRack(ctx: BaseAudioContext, tick?: () => void): Promise<{ repl: Repl; rack: AudioRack }> {
  const web = await import('@strudel/web');
  web.miniAllStrings();
  // Superdough's singleton can still be bound to a closed context on retry.
  web.setSuperdoughAudioController(null);
  web.resetGlobalEffects();
  const repl = web.webaudioRepl({
    audioContext: ctx,
    ...(tick && audioTimers(ctx, tick)),
    transpiler: web.transpiler,
    defaultOutput: (hap, _, duration, cps, time) => rack.play(hap, time, duration, cps),
  });
  const [, worklets] = await Promise.all([
    web.defaultPrebake(),
    ctx.audioWorklet ? web.loadWorklets().then(() => true, () => false) : false,
  ]);
  web.setMaxPolyphony(ctx instanceof OfflineAudioContext ? 100000 : 128);
  const rack = new AudioRack(ctx, web, worklets);
  return { repl, rack };
}
