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

/** A sounding note, for anything that wants to draw it. */
export interface NoteEvent {
  role: Role;
  /** The instrument, or the drum: bd, sd, hh and so on. */
  sound: string;
  midi: number;
  /** Seconds on the audio clock. */
  time: number;
  /** Infinite for as long as someone holds the key. */
  duration: number;
  live: boolean;
}

interface Held {
  note?: NoteEvent;
  released?: number;
  fader?: GainNode;
  sound?: Sound;
  fade: number;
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
  onNote?: (note: NoteEvent) => void;
  private level: GainNode;
  private volume: GainNode;
  private mix: Mix = defaultMix();
  private voices = new Map<GainNode, Role>();
  private held = new Map<string, Held>();
  /** Voices of the outgoing music end here, even if they start later. */
  private cut = 0;
  /** Its notes, as far as they are not over. */
  private notes: NoteEvent[] = [];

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
    this.level = new GainNode(ctx, { gain: 1 });
    gain.disconnect();
    gain.connect(this.level).connect(compressor).connect(trim).connect(limiter).connect(this.volume).connect(this.analyser).connect(ctx.destination);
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

  /** Moods are written at different densities. Bring them to one loudness
   * ahead of the compressor, so changing the mood is not a volume jump. */
  setLevel(decibels: number): void {
    const gain = 10 ** (decibels / 20);
    if (this.ctx instanceof OfflineAudioContext) this.level.gain.value = gain;
    else this.level.gain.setTargetAtTime(gain, this.ctx.currentTime, 0.03);
  }

  setMix(mix: Mix): void {
    this.mix = mix;
    for (const [gain, role] of this.voices) {
      gain.gain.setTargetAtTime(gainFor(mix, role), this.ctx.currentTime, 0.012);
    }
  }

  /** Normal phrase changes keep their full releases. On a beat-aligned
   * seek, let the old harmony ring briefly under the incoming attacks.
   * Keep the drums tight and cut quickly for stop or a tempo change. */
  release(at = this.ctx.currentTime, legato = false): void {
    this.cut = at;
    // Whoever watches them has to know that they are shorter now.
    for (const note of this.notes) note.duration = Math.min(note.duration, Math.max(0, at - note.time));
    this.notes = [];
    for (const [gain, role] of this.voices) {
      const tail = role === 'chord' || role === 'pad' ? 0.085 : 0.045;
      this.fade(gain, at, legato && role !== 'pulse' && role !== 'bass' ? tail : 0.009);
    }
    this.voices.clear();
  }

  private fade(gain: GainNode, at: number, time = 0.009): void {
    gain.gain.cancelScheduledValues(at);
    gain.gain.setTargetAtTime(0, at, time);
  }

  /** Sound a note until `letGo`. It uses the arrangement's own instrument,
   * effects and master, so it belongs to the mix and to a live recording. */
  async hold(id: string, voice: Voice, role: Role, cps: number): Promise<void> {
    this.letGo(id);
    const held: Held = { fade: Math.min(0.4, Number(voice.release ?? 0.2) / 3) };
    this.held.set(id, held);
    // Building the voice takes a moment. An onset in the past is discarded.
    const time = this.ctx.currentTime + 0.012;
    if (typeof voice.note === 'number') {
      held.note = { role, sound: String(voice.s), midi: voice.note, time, duration: Infinity, live: true };
      this.onNote?.(held.note);
    }
    const { s, ...controls } = voice;
    if (!this.worklets) delete controls.distort;
    await this.web.superdough({ ...controls, duration: 16, s: 'thang', soundName: s, role, live: id }, time, 16, cps, 0);
  }

  letGo(id: string): void {
    const held = this.held.get(id);
    if (!held) return;
    this.held.delete(id);
    // A quick tap still deserves an audible note.
    const at = Math.max(this.ctx.currentTime, held.released ?? 0);
    held.released = at;
    if (held.note) held.note.duration = Math.max(0, at - held.note.time);
    if (held.fader) this.finish(held);
  }

  private finish({ fader, sound, fade, released }: Held): void {
    const at = Math.max(released!, this.ctx.currentTime) + 0.05;
    this.fade(fader!, at, fade);
    try { sound!.stop(at + fade * 6); } catch { /* The source has already ended. */ }
  }

  async play(hap: Hap, time: number, duration: number, cps: number): Promise<void> {
    const role = roleOf(hap);
    const { s, bank, nudge, ...controls } = hap.value;
    const voice: Voice = { ...controls, duration, s: 'thang', soundName: s, kit: bank, role };
    if (!this.worklets) delete voice.distort;
    if (!gainFor(this.mix, role)) delete voice.duckorbit;
    const onset = Math.max(0, time + (nudge ?? 0));
    if (this.onNote) {
      const midi = bank ? 0 : typeof controls.note === 'number' ? controls.note : this.web.noteToMidi(controls.note ?? 'c4');
      const note: NoteEvent = { role, sound: String(s), midi, time: onset, duration, live: false };
      this.notes = this.notes.filter(other => other.time + other.duration > this.ctx.currentTime);
      this.notes.push(note);
      this.onNote(note);
    }
    await this.web.superdough(voice, onset, duration, cps, Number(hap.whole.begin));
  }

  private source = async (time: number, voice: Voice, ended: () => void, cps: number): Promise<Sound> => {
    const name = String(voice.soundName);
    const role = voice.role as Role;
    // A key is always heard, whatever the mixer does to the same part.
    const held = typeof voice.live === 'string' ? this.held.get(voice.live) : undefined;
    const fader = new GainNode(this.ctx, { gain: voice.live ? 1 : gainFor(this.mix, role) });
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
    if (voice.live) {
      const note = held ?? { fade: 0.05, released: time };
      note.fader = fader;
      note.sound = sound;
      if (note.released !== undefined) this.finish(note);
    } else if (time < this.cut) this.fade(fader, this.cut);
    else this.voices.set(fader, role);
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
