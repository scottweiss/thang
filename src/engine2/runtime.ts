/**
 * Engine2Runtime — the real-time controller that engine2 has been missing.
 *
 * Owns the Strudel handle, syncs the engine to Strudel's scheduler clock
 * on a short timer, and re-evaluates Strudel only when a phrase boundary crosses.
 * Replaces the old GenerativeController/GenerativeState model wholesale.
 *
 * Lifecycle:
 *   const runtime = new Engine2Runtime();
 *   runtime.onState(state => ...);   // subscribe (driving UI / visualizer)
 *   await runtime.start('lofi');     // initial mood — also boots Strudel
 *   runtime.setMood('trance');       // hot-swap mood (rebuilds piece)
 *   runtime.skipPhrase();            // user shortcut
 *   runtime.skipSection();           // user shortcut
 *   runtime.stop();                  // halt audio
 */

import type { Mood } from '../types';
import { evaluate, hush, nowCycle } from '../strudel/bridge';
import { Engine2, type EngineSnapshot } from './engine';
import { sanitizeCycle } from './schedule';

/**
 * Snapshot of the runtime emitted to subscribers each tick. Includes the
 * engine snapshot plus runtime-level fields (elapsed wall time, whether
 * audio is playing). Section/chord-change flags are computed by diffing
 * against the previous snapshot — useful for visualizers that pulse.
 */
export interface RuntimeState extends EngineSnapshot {
  elapsed: number;
  playing: boolean;
  /** True for the single tick after the chord changed */
  chordChanged: boolean;
  /** True for the single tick after the section changed */
  sectionChanged: boolean;
}

type StateListener = (state: RuntimeState) => void;

export class Engine2Runtime {
  private engine: Engine2 | null = null;
  private currentMood: Mood | null = null;
  private playing = false;
  private elapsed = 0;
  private startedAtMs = 0;
  private timerId: ReturnType<typeof setInterval> | null = null;
  private listener: StateListener | null = null;
  private prevChordKey = '';
  private prevSectionType = '';

  /** Subscribe to RuntimeState updates emitted on every tick. */
  onState(listener: StateListener): void {
    this.listener = listener;
  }

  /**
   * Start playback. On first call this also boots Strudel via the bridge.
   * Idempotent — calling while already playing is a no-op.
   */
  async start(initialMood: Mood = 'lofi'): Promise<void> {
    if (this.playing) return;
    if (!this.engine || this.currentMood !== initialMood) {
      this.engine = new Engine2(initialMood);
      this.currentMood = initialMood;
    }
    this.playing = true;
    this.elapsed = 0;
    this.startedAtMs = performance.now();
    // Strudel's scheduler restarts its cycle counter at 0 on every start.
    this.engine.beginAt(0);
    await this.evaluateCurrentPattern();
    // A 50 ms timer, not rAF: rAF is paused in hidden tabs and the engine must
    // keep pace with the audio clock (it has a full phrase of headroom).
    this.timerId = setInterval(this.tick, 50);
  }

  /** Stop playback. Hushes Strudel; engine state is preserved for restart. */
  stop(): void {
    if (!this.playing) return;
    this.playing = false;
    if (this.timerId !== null) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
    hush();
    this.emit(true);  // final state emit so UI can show stopped
  }

  /**
   * Switch moods. Builds a fresh piece for the new mood and (if playing)
   * immediately re-evaluates Strudel with the new opening pattern.
   */
  async setMood(mood: Mood): Promise<void> {
    if (this.currentMood === mood && this.engine) return;
    this.currentMood = mood;
    this.engine = new Engine2(mood);
    this.engine.beginAt(this.playing ? this.currentCycle() : 0);
    this.elapsed = 0;
    if (this.playing) await this.evaluateCurrentPattern();
    this.emit();
  }

  /** Skip to the next phrase, re-evaluating Strudel. */
  async skipPhrase(): Promise<void> {
    if (!this.engine) return;
    this.engine.skipPhrase(this.playing ? this.currentCycle() : undefined);
    if (this.playing) await this.evaluateCurrentPattern();
    this.emit(true);
  }

  /** Skip to the next section, re-evaluating Strudel. */
  async skipSection(): Promise<void> {
    if (!this.engine) return;
    this.engine.skipSection(this.playing ? this.currentCycle() : undefined);
    if (this.playing) await this.evaluateCurrentPattern();
    this.emit(true);
  }

  /** Engine snapshot — handy for one-off reads outside the tick loop. */
  snapshot(): RuntimeState | null {
    if (!this.engine) return null;
    return this.buildState(false, false);
  }

  // --- internals -------------------------------------------------------

  private currentCycle(): number {
    return sanitizeCycle(nowCycle(), performance.now() - this.startedAtMs);
  }

  private tick = (): void => {
    if (!this.playing || !this.engine) return;
    this.elapsed = (performance.now() - this.startedAtMs) / 1000;
    const phraseChanged = this.engine.syncToCycle(this.currentCycle());
    if (phraseChanged) {
      // The running program already contains this phrase and the next; this
      // re-evaluation only appends the phrase after that, so it is seamless.
      this.evaluateCurrentPattern().catch(err =>
        console.warn('[engine2] evaluate failed:', err),
      );
    }
    this.emit();
  };

  private async evaluateCurrentPattern(): Promise<void> {
    if (!this.engine) return;
    await evaluate(this.engine.getScheduledCode());
  }

  private buildState(chordChanged: boolean, sectionChanged: boolean): RuntimeState {
    if (!this.engine) {
      throw new Error('Runtime has no engine');
    }
    const snap = this.engine.snapshot();
    return {
      ...snap,
      elapsed: this.elapsed,
      playing: this.playing,
      chordChanged,
      sectionChanged,
    };
  }

  private emit(forceFlags = false): void {
    if (!this.listener || !this.engine) return;
    const snap = this.engine.snapshot();
    const chordKey = `${snap.sectionIndex}:${snap.phraseIndex}:${snap.currentChordDegree}:${snap.currentChordQuality}`;
    const chordChanged = forceFlags || chordKey !== this.prevChordKey;
    const sectionChanged = forceFlags || snap.sectionType !== this.prevSectionType;
    this.prevChordKey = chordKey;
    this.prevSectionType = snap.sectionType;
    this.listener(this.buildState(chordChanged, sectionChanged));
  }
}
