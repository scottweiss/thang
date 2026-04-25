/**
 * Engine2Runtime — the real-time controller that engine2 has been missing.
 *
 * Owns the Strudel handle, ticks the engine at requestAnimationFrame
 * cadence, and re-evaluates Strudel only when a phrase boundary crosses.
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
import { evaluate, hush } from '../strudel/bridge';
import { Engine2, type EngineSnapshot } from './engine';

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
  private lastTickMs = 0;
  private rafId: number | null = null;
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
    this.lastTickMs = performance.now();
    await this.evaluateCurrentPattern();
    this.tickLoop();
  }

  /** Stop playback. Hushes Strudel; engine state is preserved for restart. */
  stop(): void {
    if (!this.playing) return;
    this.playing = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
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
    this.elapsed = 0;
    if (this.playing) {
      await this.evaluateCurrentPattern();
    }
    this.emit();
  }

  /** Skip to the next phrase, re-evaluating Strudel. */
  async skipPhrase(): Promise<void> {
    if (!this.engine) return;
    this.engine.skipPhrase();
    if (this.playing) await this.evaluateCurrentPattern();
    this.emit(true);
  }

  /** Skip to the next section, re-evaluating Strudel. */
  async skipSection(): Promise<void> {
    if (!this.engine) return;
    this.engine.skipSection();
    if (this.playing) await this.evaluateCurrentPattern();
    this.emit(true);
  }

  /** Engine snapshot — handy for one-off reads outside the tick loop. */
  snapshot(): RuntimeState | null {
    if (!this.engine) return null;
    return this.buildState(false, false);
  }

  // --- internals -------------------------------------------------------

  private tickLoop = (): void => {
    if (!this.playing || !this.engine) return;
    const now = performance.now();
    const dt = Math.max(0, (now - this.lastTickMs) / 1000);
    this.lastTickMs = now;
    this.elapsed += dt;

    const phraseChanged = this.engine.advance(dt);
    if (phraseChanged) {
      // Re-evaluate Strudel with the new phrase's pattern. Done async so
      // the tick loop doesn't stall on the audio context call.
      this.evaluateCurrentPattern().catch(err =>
        console.warn('[engine2] evaluate failed:', err),
      );
    }
    this.emit();
    this.rafId = requestAnimationFrame(this.tickLoop);
  };

  private async evaluateCurrentPattern(): Promise<void> {
    if (!this.engine) return;
    const pattern = this.engine.getPattern();
    const cps = this.engine.getTempo() / 240;
    const fullCode = `setCps(${cps.toFixed(4)})\n${pattern}`;
    await evaluate(fullCode);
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
