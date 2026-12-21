import type { Mood, NoteName } from '../types';
import * as audio from '../strudel/bridge';
import { Engine2, type EngineSnapshot } from './engine';
import { sanitizeCycle } from './schedule';
import { defaultMix, type Mix } from './mix';
import type { Patches } from './patches';
import { fromTake, takeOf, type Take } from './take';

export type Transport = 'ready' | 'loading' | 'playing' | 'paused' | 'error';

export interface RuntimeState extends EngineSnapshot {
  elapsed: number;
  playing: boolean;
  status: Transport;
  chordChanged: boolean;
  sectionChanged: boolean;
  fallback: boolean;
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
  private status: Transport = 'ready';
  private startedAt = 0;
  private clockStartedAt = 0;
  private canResume = false;
  private listener?: StateListener;
  private prevChord = '';
  private prevSection = '';
  private session = 0;
  private fallback = false;

  constructor(take?: Take | null) {
    this.engine = take ? fromTake(take) : new Engine2('downtempo');
    this.mix = playableMix(this.engine, take?.mix ?? defaultMix());
    this.patches = take?.patches ?? {};
  }

  onState(listener: StateListener): void {
    this.listener = listener;
    this.emit();
  }

  take(): Take {
    return takeOf(this.engine, this.mix, this.patches);
  }

  originalVoicing() {
    return this.engine.getOriginalVoicing();
  }

  sections() {
    return this.engine.getPiece().sections;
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
      this.warmSamples();
      if (!this.canResume) {
        this.engine.beginAt(0);
        this.clockStartedAt = audio.nowSeconds();
        this.startedAt = this.clockStartedAt;
        await audio.evaluate(this.engine.getScheduledCode());
        if (session !== this.session) {
          if (this.status !== 'loading') audio.hush();
          return;
        }
      }
      this.canResume = true;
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
    audio.hush();
    this.canResume = false;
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
   * While playing, keep the clock running and anchor after its lookahead. */
  private anchor(): number {
    if (this.status === 'playing') return audio.nextCycle();
    if (this.canResume) {
      audio.hush();
      this.canResume = false;
    }
    return 0;
  }

  setMood(mood: Mood): void {
    if (mood !== this.engine.getMood()) this.load(takeOf(new Engine2(mood)));
  }

  regenerate(): void {
    const engine = new Engine2(this.engine.getMood());
    this.load(takeOf(engine, this.mix, this.patches));
  }

  load(take: Take): void {
    const engine = fromTake(take);
    engine.beginAt(this.anchor());
    this.engine = engine;
    this.startedAt = audio.nowSeconds();
    this.mix = playableMix(engine, take.mix);
    this.patches = take.patches;
    this.fallback = false;
    audio.setMix(this.mix);
    this.warmSamples();
    this.refresh(true);
  }

  skipPhrase(): void {
    this.engine.skipPhrase(this.anchor());
    this.refresh(true);
  }

  previousPhrase(): void {
    this.engine.previousPhrase(this.anchor());
    this.refresh(true);
  }

  skipSection(): void {
    this.engine.skipSection(this.anchor());
    this.refresh(true);
  }

  seek(index: number, phrase = 0): void {
    if (!this.sections()[index]?.phrases[phrase]) return;
    this.engine.seekSection(index, this.anchor(), phrase);
    this.refresh(true);
  }

  varyPhrase(): () => void {
    const engine = this.engine;
    const { sectionIndex, phraseIndex } = engine.snapshot();
    const undo = engine.varyPhrase();
    engine.beginAt(this.anchor());
    this.refresh(true);
    return () => {
      if (this.engine !== engine || !undo()) return;
      const now = engine.snapshot();
      if (now.sectionIndex === sectionIndex && now.phraseIndex === phraseIndex) engine.beginAt(this.anchor());
      this.refresh(true);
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
    this.engine.setRoot(root);
    this.engine.beginAt(this.anchor());
    this.refresh(true);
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
    if (this.engine.syncToCycle(cycle)) this.refresh();
    else this.emit();
  };

  private refresh(force = false): void {
    if (this.canResume) {
      const session = this.session;
      // Only application-generated programs cross this boundary.
      void audio.evaluate(this.engine.getScheduledCode()).catch(error => {
        if (session === this.session) this.fail(error);
      });
    }
    this.emit(force);
  }

  snapshot(): RuntimeState {
    return {
      ...this.engine.snapshot(),
      elapsed: this.canResume ? Math.max(0, audio.nowSeconds() - this.startedAt) : 0,
      status: this.status,
      playing: this.status === 'playing',
      chordChanged: false,
      sectionChanged: false,
      fallback: this.fallback,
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
