import type { Mood, NoteName } from '../types';
import { MOOD_LEVEL } from './levels';
import * as audio from '../strudel/bridge';
import { Engine2, type EngineSnapshot } from './engine';
import { stepPitch, type Hook } from './hook';
import { voiceOf } from './performer';
import { sanitizeCycle } from './schedule';
import { defaultMix, type Mix } from './mix';
import type { Patches } from './patches';
import { rerollSeed } from './reroll';
import { freshSeed } from './random';
import { fromTake, takeOf, type Take } from './take';

export type Transport = 'ready' | 'loading' | 'playing' | 'paused' | 'listening' | 'error';

const BEAT = 0.25;
const BAR = 1;
const PHRASE = 4;

export interface RuntimeState extends EngineSnapshot {
  elapsed: number;
  playing: boolean;
  status: Transport;
  chordChanged: boolean;
  sectionChanged: boolean;
  fallback: boolean;
  /** What the letters say instead of the name of the mood. */
  word?: string;
}

type StateListener = (state: RuntimeState) => void;

// A hand-edited link can solo a legitimate part that this particular mood
// never uses. Ignore that solo so the entire arrangement cannot disappear.
function playableMix(engine: Engine2, mix: Mix): Mix {
  if (mix.solo && !engine.getPiece().voicing[mix.solo]) return { ...mix, solo: undefined };
  return mix;
}

/** Single source of truth for both the controls and the scheduler. A ready
 * piece can be inspected, arranged, saved or exported before the first Play. */
export class Engine2Runtime {
  private engine: Engine2;
  private mix: Mix;
  private patches: Patches;
  private word?: string;
  private status: Transport = 'ready';
  private startedAt = 0;
  private clockStartedAt = 0;
  private canResume = false;
  /** Where the music stopped when someone took its clock to play by hand. */
  private kept = { bar: 0, elapsed: 0 };
  private listener?: StateListener;
  private prevChord = '';
  private prevSection = '';
  private session = 0;
  private fallback = false;
  /** The cycle up to which Strudel has the right notes. */
  private written = 0;
  private pressed = new Set<string>();
  /** The latest key, and when one was let go. */
  private latest = '';
  private released = 0;

  constructor(take?: Take | null) {
    this.engine = take ? fromTake(take) : new Engine2('downtempo');
    this.mix = playableMix(this.engine, take?.mix ?? defaultMix());
    this.patches = take?.patches ?? {};
    this.word = take?.word;
  }

  onState(listener: StateListener): void {
    this.listener = listener;
    this.emit();
  }

  take(): Take {
    return { ...takeOf(this.engine, this.mix, this.patches), ...(this.word && { word: this.word }) };
  }

  originalVoicing() {
    return this.engine.getOriginalVoicing();
  }

  sections() {
    return this.engine.getPiece().sections;
  }

  /** After the last one, the next pass begins. */
  nextSection() {
    return this.engine.getNextSection();
  }

  private warmSamples(): void {
    const voicing = this.engine.getPiece().voicing;
    if (!audio.isReady()) return;
    void audio.prepareSamples(voicing).then(loaded => {
      if (this.engine.getPiece().voicing === voicing) {
        this.fallback = !loaded;
        this.emit();
      }
    });
  }

  async start(initialMood?: Mood): Promise<void> {
    if (this.status === 'playing' || this.status === 'loading') return;
    if (initialMood && initialMood !== this.engine.getMood()) this.setMood(initialMood);
    const session = ++this.session;
    this.status = 'loading';
    this.emit();
    try {
      await audio.initStrudel(this.tick, this.onClosed);
      if (session !== this.session) return;
      audio.setMix(this.mix);
      audio.setLevel(MOOD_LEVEL[this.engine.getMood()]);
      this.warmSamples();
      if (!this.canResume) {
        this.engine.beginAt(-this.kept.bar);
        this.engine.syncToCycle(0);
        this.clockStartedAt = audio.nowSeconds();
        this.startedAt = this.clockStartedAt - this.kept.elapsed;
        await this.write();
        if (session !== this.session) {
          if (this.status !== 'loading') audio.hush();
          return;
        }
      }
      this.canResume = true;
      this.kept = { bar: 0, elapsed: 0 };
      this.status = 'playing';
      this.emit();
    } catch (error) {
      if (session === this.session) this.fail(error);
    }
  }

  /** Suspending the graph freezes scheduled notes, delay tails and clock
   * together. Stop, unlike pause, always rewinds to the opening. */
  pause(): void {
    if (this.status !== 'playing') return;
    this.status = 'paused';
    const session = ++this.session;
    void audio.suspend().catch(error => {
      if (session === this.session) this.fail(error);
    });
    this.emit();
  }

  stop(): void {
    ++this.session;
    this.rewind();
    audio.hush();
    this.status = 'ready';
    this.engine.seekSection(0);
    this.emit();
  }

  toggle(): void {
    if (this.status === 'loading') this.stop();
    else if (this.status === 'playing') this.pause();
    else void this.start();
  }

  private fail(error: unknown): void {
    console.error('Playback failed', error);
    this.onClosed();
  }

  private onClosed = (): void => {
    ++this.session;
    audio.hush();
    this.canResume = false;
    this.status = 'error';
    this.emit();
  };

  recover(): void {
    if (this.fallback) this.warmSamples();
    if (this.status !== 'playing') return;
    const session = this.session;
    void audio.resumeIfInterrupted().catch(error => {
      if (session === this.session) this.fail(error);
    });
  }

  /** With a paused clock a manual jump discards the queued old notes.
   * While playing, keep the clock running and anchor after its lookahead,
   * on the next line of the grid. The old music fills the gap. */
  private jump(move: (cycle: number) => void, grid = BEAT): void {
    if (this.status === 'playing') {
      const old = this.engine;
      const origin = old.getPhraseStartCycle();
      const outgoing = grid ? old.sounding(audio.queriedUntil()) : undefined;
      move(audio.nextCycle(origin, grid));
      this.engine.leadIn(outgoing);
      return;
    }
    this.rewind();
    move(0);
  }

  private rewind(): void {
    this.kept = { bar: 0, elapsed: 0 };
    if (!this.canResume) return;
    audio.hush();
    this.canResume = false;
  }

  /** A hook and a word belong to the listener, so they stay for the next band. */
  setMood(mood: Mood): void {
    if (mood !== this.engine.getMood()) this.load({ ...takeOf(new Engine2(mood, freshSeed(), 0, this.engine.getHook())), word: this.word });
  }

  setWord(word: string | undefined): void {
    this.word = word;
    this.emit();
  }

  regenerate(): void {
    const { mood, seed } = this.engine.snapshot();
    const engine = new Engine2(mood, rerollSeed(seed), 0, this.engine.getHook());
    this.load({ ...takeOf(engine, this.mix, this.patches), word: this.word });
  }

  load(take: Take): void {
    const engine = fromTake(take);
    // One clock cannot play two tempos. Such a change starts straight away.
    this.jump(cycle => {
      engine.beginAt(cycle);
      this.engine = engine;
    }, engine.getTempo() === this.engine.getTempo() ? BEAT : 0);
    this.startedAt = audio.nowSeconds();
    this.mix = playableMix(engine, take.mix);
    this.patches = take.patches;
    this.word = take.word;
    this.fallback = false;
    audio.setMix(this.mix);
    audio.setLevel(MOOD_LEVEL[engine.getMood()]);
    this.warmSamples();
    this.refresh(true);
  }

  skipPhrase(): void {
    this.jump(cycle => this.engine.skipPhrase(cycle));
    this.refresh(true);
  }

  previousPhrase(): void {
    this.jump(cycle => this.engine.previousPhrase(cycle));
    this.refresh(true);
  }

  skipSection(): void {
    this.jump(cycle => this.engine.skipSection(cycle));
    this.refresh(true);
  }

  seek(index: number, phrase = 0): void {
    if (!this.sections()[index]?.phrases[phrase]) return;
    this.jump(cycle => this.engine.seekSection(index, cycle, phrase));
    this.refresh(true);
  }

  /** Returns the way back, which returns whether there still is one. */
  varyPhrase(): () => boolean {
    const engine = this.engine;
    const { sectionIndex, phraseIndex } = engine.snapshot();
    let undo = () => false;
    this.jump(cycle => {
      undo = engine.varyPhrase();
      engine.beginAt(cycle);
    });
    this.refresh(true);
    return () => {
      if (this.engine !== engine) return false;
      const now = engine.snapshot();
      let done = false;
      if (now.sectionIndex !== sectionIndex || now.phraseIndex !== phraseIndex) done = undo();
      else this.jump(cycle => {
        done = undo();
        if (done) engine.beginAt(cycle);
      });
      this.refresh(true);
      return done;
    };
  }

  toggleLoop(): void {
    this.engine.setLoopSection(!this.engine.snapshot().loopSection);
    this.refresh();
  }

  setTempo(bpm: number): void {
    this.engine.setTempo(bpm);
    if (this.canResume) audio.setTempo(this.engine.getTempo());
    this.emit();
  }

  setRoot(root: NoteName): void {
    this.jump(cycle => {
      this.engine.setRoot(root);
      this.engine.beginAt(cycle);
    });
    this.refresh(true);
  }

  /** The cycle on which the current phrase began. */
  phraseStart(): number {
    return this.engine.getPhraseStartCycle();
  }

  hook(): Hook | undefined {
    return this.engine.getHook();
  }

  /** An edit is heard from the next note on. A finished tune is worth a
   * proper entrance: cue the full band on the next bar line. */
  setHook(hook: Hook | undefined, { root, cue = false }: { root?: NoteName; cue?: boolean } = {}): void {
    const write = () => {
      this.engine.setHook(hook);
      if (root) this.engine.setRoot(root);
    };
    if (cue) {
      this.jump(cycle => {
        write();
        this.engine.seekSection(this.sections().findIndex(s => s.type === 'peak'), cycle);
      }, BAR);
    } else write();
    this.refresh(true);
  }

  /** Someone plays a step by hand. The first touch may have to open the
   * audio device. A paused clock has to let go of its queued notes, and the
   * band goes on from the same bar later. */
  async press(id: string, step: number, velocity = 0.8): Promise<void> {
    if (this.status === 'loading') return;
    if (this.status === 'paused' && this.canResume) {
      const { elapsed, phrasePosition } = this.snapshot();
      this.rewind();
      this.kept = { bar: Math.floor(phrasePosition), elapsed };
    }
    this.pressed.add(id);
    this.latest = id;
    if (this.status !== 'playing') {
      await audio.initStrudel(this.tick, this.onClosed);
      audio.setLevel(MOOD_LEVEL[this.engine.getMood()]);
      this.warmSamples();
      // Better silence than a note long after a quick tap, or a run as one chord.
      if (!this.pressed.has(id) && (id !== this.latest || performance.now() - this.released > 300)) return;
    }
    const { voicing, key, tempo } = this.engine.getPiece();
    const role = voicing.lead ? 'lead' : 'color';
    const inst = voicing[role]!;
    const midi = stepPitch(step, key.root, key.scaleType, 4 + (inst.octaveOffset ?? 0));
    // A written lead already sits on top of the band. A player needs a little
    // more to follow their own hands, and more again with nothing around them.
    const gain = inst.gain * (0.5 + velocity * 0.65) * (this.status === 'playing' ? 1.2 : 1.8);
    audio.holdNote(id, voiceOf({ ...inst, gain }, midi), role, tempo);
    if (!this.pressed.has(id)) audio.releaseNote(id);
  }

  release(id: string): void {
    this.pressed.delete(id);
    this.released = performance.now();
    audio.releaseNote(id);
  }

  /** Make room for a hum. The music stops, and the device stays open. */
  async listen(receive?: (samples: Float32Array) => void): Promise<{ sampleRate: number; close(): void }> {
    ++this.session;
    this.rewind();
    this.engine.beginAt(0);
    this.status = 'listening';
    const session = this.session;
    this.emit();
    try {
      await audio.initStrudel(this.tick, this.onClosed);
      this.warmSamples();
      const microphone = receive ? await audio.listen(receive) : { sampleRate: 0, close() {} };
      if (session !== this.session) {
        microphone.close();
        throw new DOMException('Cancelled', 'AbortError');
      }
      return microphone;
    } catch (error) {
      if (session === this.session) this.endListening();
      throw error;
    }
  }

  endListening(): void {
    if (this.status !== 'listening') return;
    ++this.session;
    this.status = 'ready';
    this.emit();
  }

  setSwing(amount: number): void {
    this.engine.setSwing(amount);
    this.refresh();
  }

  setMix(mix: Mix): void {
    this.mix = mix;
    audio.setMix(mix);
    this.emit();
  }

  setPatches(patches: Patches): void {
    this.patches = patches;
    this.engine.setPatches(patches);
    this.warmSamples();
    this.refresh();
  }

  private tick = (): void => {
    if (this.status !== 'playing') return;
    const cycle = sanitizeCycle(audio.nowCycle(), (audio.nowSeconds() - this.clockStartedAt) * 1000);
    this.engine.syncToCycle(cycle);
    // Strudel already has the phrase that begins now. Adding the one after it
    // takes a few frames, and nobody should stumble on the first beat.
    if (cycle > this.written - PHRASE + 0.3) this.refresh();
    else this.emit();
  };

  /** The phrase that plays and the one after it. */
  private write(): Promise<void> {
    this.written = this.engine.getPhraseStartCycle() + 2 * PHRASE;
    // Only application-generated programs cross this boundary.
    return audio.evaluate(this.engine.getScheduledCode());
  }

  private refresh(force = false): void {
    if (this.canResume) {
      const session = this.session;
      void this.write().catch(error => {
        if (session === this.session) this.fail(error);
      });
    }
    this.emit(force);
  }

  snapshot(): RuntimeState {
    return {
      ...this.engine.snapshot(),
      elapsed: this.canResume ? Math.max(0, audio.nowSeconds() - this.startedAt) : this.kept.elapsed,
      status: this.status,
      playing: this.status === 'playing',
      chordChanged: false,
      sectionChanged: false,
      fallback: this.fallback,
      word: this.word,
    };
  }

  private emit(force = false): void {
    if (!this.listener) return;
    const state = this.snapshot();
    const section = `${state.seed}:${state.sectionIndex}`;
    const chord = `${section}:${state.phraseIndex}:${state.currentChordDegree}:${state.currentChordQuality}`;
    state.chordChanged = force || chord !== this.prevChord;
    state.sectionChanged = section !== this.prevSection;
    this.prevChord = chord;
    this.prevSection = section;
    this.listener(state);
  }
}
