/** A piece is generated once. Rendering, seeking and lookahead never draw
 * random numbers, so the same seed also works for sharing and export. */
import type { Mood, NoteName, ScaleType, ChordQuality } from '../types';
import type { Piece, Arrangement, Phrase, Section, SectionType } from './types';
import { composePass, composePiece, composeVariation } from './composition';
export { ENGINE2_MOODS, SECTION_ORDER, hasEngine2 } from './composition';
import { patchVoicing, type Patches } from './patches';
import { rerollSeed } from './reroll';
import { freshSeed, variationSeed } from './random';
import { getScaleNotes } from '../theory/scales';
import { chordAt, phraseChords } from './harmony';
import { registersBefore } from './continuity';
import { phraseIntensity } from './dynamics';
import { renderPhrase } from './performer';
import { buildScheduleCode, quantizeCycle, scoreOf } from './schedule';
import type { Hook } from './hook';

type Pass = Arrangement & { edits?: Record<string, number> };

/** Snapshot of the engine's current playback position — useful for UI. */
export interface EngineSnapshot {
  mood: Mood;
  seed: number;
  generation: number;
  /** Position in the current four-bar phrase, including the fractional bar. */
  phrasePosition: number;
  chords: string[];
  loopSection: boolean;
  key: { root: NoteName; scaleType: ScaleType };
  tempo: number;
  sectionType: SectionType;
  sectionIndex: number;
  phraseIndex: number;
  phrasesInSection: number;
  /** Currently sounding chord — degree+quality at the current bar */
  currentChordDegree: number;
  currentChordQuality: ChordQuality;
  cadence: 'open' | 'half' | 'closed';
  intensity: number;
}

export class Engine2 {
  private seed: number;
  private generation = 0;
  private previous?: Pass;
  private upcoming?: Pass;
  private edits: Record<string, number> = {};
  private loopSection = false;
  private piece: Piece;
  private originalVoicing: Piece['voicing'];
  private cachedPattern: string | null = null;
  /** Fractional bars elapsed since the current phrase began */
  private phraseBarsElapsed = 0;
  /** Absolute scheduler cycle at which the current phrase began */
  private phraseStartCycle = 0;
  /** The previous program, sounding until a queued jump reaches its beat. */
  private outgoing?: string;

  constructor(mood: Mood, seed = freshSeed(), generation = 0, hook?: Hook) {
    this.seed = seed >>> 0;
    this.piece = composePiece(mood, this.seed, hook);
    this.originalVoicing = this.piece.voicing;
    if (generation > 0) {
      this.generation = generation;
      this.install(this.composeGeneration(generation));
    }
  }

  getPiece(): Piece {
    return this.piece;
  }

  getTempo(): number {
    return this.piece.tempo;
  }

  getKey(): { root: NoteName; scaleType: ScaleType } {
    return { root: this.piece.key.root, scaleType: this.piece.key.scaleType };
  }

  getSectionType(): SectionType {
    return this.piece.sections[this.piece.currentSectionIdx].type;
  }

  /** Mood name, useful for UI theming */
  getMood(): Mood {
    return this.piece.moodName;
  }

  /** Position within the current phrase, in bars (0 → bars). */
  getPhrasePosition(): number {
    return this.phraseBarsElapsed;
  }

  /**
   * Take a snapshot of the engine's current playback state — what the UI
   * needs to display now-playing info, drive the visualizer, etc.
   */
  snapshot(): EngineSnapshot {
    const section = this.piece.sections[this.piece.currentSectionIdx];
    const phrase = section.phrases[this.piece.currentPhraseIdx];
    const notes = getScaleNotes(this.piece.key.root, this.piece.key.scaleType);
    const chord = chordAt(phrase, notes, this.phraseBarsElapsed);
    const chords = phraseChords(phrase, this.piece.key);
    return {
      seed: this.seed,
      generation: this.generation,
      phrasePosition: this.phraseBarsElapsed,
      chords,
      loopSection: this.loopSection,
      mood: this.piece.moodName,
      key: { root: this.piece.key.root, scaleType: this.piece.key.scaleType },
      tempo: this.piece.tempo,
      sectionType: section.type,
      sectionIndex: this.piece.currentSectionIdx,
      phraseIndex: this.piece.currentPhraseIdx,
      phrasesInSection: section.phrases.length,
      currentChordDegree: chord.degree,
      currentChordQuality: chord.quality,
      cadence: phrase.cadence,
      intensity: section.shape.intensity,
    };
  }

  /**
   * Render the current phrase as a Strudel pattern string.
   * Cached — the same string is returned until the phrase advances.
   */
  getPattern(): string {
    if (this.cachedPattern !== null) return this.cachedPattern;
    this.cachedPattern = this.renderAt(this.piece.currentSectionIdx, this.piece.currentPhraseIdx);
    return this.cachedPattern;
  }

  /** Render any (section, phrase) of the piece as a Strudel pattern string. Pure. */
  renderAt(sectionIdx: number, phraseIdx: number, arrangement: Arrangement = this.piece): string {
    const section = arrangement.sections[sectionIdx];
    const phrase = section.phrases[phraseIdx];
    const fullVoicing = this.piece.voicing;
    const previous = section.type === 'build' && arrangement.priorGroove
      ? arrangement.priorGroove : arrangement.sections[sectionIdx - 1];
    const next = arrangement.sections[sectionIdx + 1] ?? arrangement.sections[1];
    const count = section.phrases.length;
    const score = arrangement.originalSections ?? arrangement.sections;
    const following = score[sectionIdx].phrases[phraseIdx + 1] ?? score[sectionIdx + 1]?.phrases[0];
    const activeVoicing = Object.fromEntries(
      Array.from(section.shape.activeRoles, role => [role, fullVoicing[role]]),
    );
    return renderPhrase(
      phrase,
      this.piece.key.root,
      this.piece.key.scaleType,
      activeVoicing,
      {
        sectionType: section.type,
        sectionIntensity: phraseIntensity(section.type, section.shape, phraseIdx, count, previous?.shape, next?.shape),
        mood: this.piece.moodName,
        takeSeed: this.seed,
        nextDegree: following?.chordDegrees[0],
        registers: registersBefore(arrangement, sectionIdx, phraseIdx, this.piece.key, fullVoicing),
        previous: phraseIdx === 0 ? previous : undefined,
        next: phraseIdx === count - 1 ? next : undefined,
        phraseIdx,
        phrasesInSection: count,
        isLastPhraseInSection: phraseIdx === count - 1,
        arpMotif: arrangement.arpMotif,
        swing: this.piece.swing,
      },
    );
  }

  /** Anchor the current phrase's start to an absolute scheduler cycle. */
  beginAt(cycle: number): void {
    this.phraseStartCycle = quantizeCycle(cycle);
    this.phraseBarsElapsed = 0;
    this.outgoing = undefined;
  }

  /** What sounds now, to carry across a jump. After a second jump on the
   * same beat, the first destination was never heard, so skip over it. */
  sounding(queriedUntil: number): string {
    if (this.outgoing !== undefined && this.phraseStartCycle >= queriedUntil) return this.outgoing;
    this.outgoing = undefined;
    return scoreOf(this.getScheduledCode());
  }

  /** Let the previous music finish its beat before this phrase begins. */
  leadIn(score?: string): void {
    this.outgoing = score;
  }

  getPhraseStartCycle(): number {
    return this.phraseStartCycle;
  }

  private currentPhrase(): Phrase {
    return this.piece.sections[this.piece.currentSectionIdx].phrases[this.piece.currentPhraseIdx];
  }

  /** Pure: the (section, phrase) position that follows the given one. */
  private nextPosition(sectionIdx: number, phraseIdx: number): { sectionIdx: number; phraseIdx: number } {
    const section = this.piece.sections[sectionIdx];
    if (phraseIdx + 1 < section.phrases.length) return { sectionIdx, phraseIdx: phraseIdx + 1 };
    if (this.loopSection) return { sectionIdx, phraseIdx: 0 };
    let next = sectionIdx + 1;
    if (next >= this.piece.sections.length) {
      // After the final section, cycle back to build — intro plays once.
      const buildIdx = this.piece.sections.findIndex(s => s.type === 'build');
      next = buildIdx >= 0 ? buildIdx : 1;
    }
    return { sectionIdx: next, phraseIdx: 0 };
  }

  /** What the scheduler has been given to play after this phrase. */
  getNextSection(): Section | undefined {
    const { currentSectionIdx: s, currentPhraseIdx: p } = this.piece;
    const n = this.nextPosition(s, p);
    return (n.sectionIdx < s ? this.upcoming : this.piece)?.sections[n.sectionIdx];
  }

  /** The intro plays once, then each trip through build → groove gets new
   * harmony, motifs, and rhythmic variations. Keep the same band and key.
   * Prepare only one pass ahead, using the very same notes for the scheduler
   * lookahead and for the actual handover at the end of the groove. */
  private composeGeneration(index: number): Arrangement {
    return composePass(this.piece, this.seed, index);
  }

  private capture(): Pass {
    const { sections, arpMotif, originalSections, priorGroove } = this.piece;
    return { sections, arpMotif, originalSections, priorGroove, edits: this.edits };
  }

  private install(pass: Pass): void {
    this.piece.sections = pass.sections;
    this.piece.arpMotif = pass.arpMotif;
    this.piece.originalSections = pass.originalSections;
    this.piece.priorGroove = pass.priorGroove;
    this.edits = pass.edits ?? {};
    this.cachedPattern = null;
  }

  private advanceGeneration(count = 1): void {
    this.previous = count === 1 ? this.capture() : undefined;
    this.generation += count;
    this.install(count === 1 && this.upcoming ? this.upcoming : this.composeGeneration(this.generation));
    this.upcoming = undefined;
  }

  private stepForward(): void {
    const n = this.nextPosition(this.piece.currentSectionIdx, this.piece.currentPhraseIdx);
    if (n.sectionIdx < this.piece.currentSectionIdx) this.advanceGeneration();
    this.piece.currentSectionIdx = n.sectionIdx;
    this.piece.currentPhraseIdx = n.phraseIdx;
  }

  /**
   * Bring the engine's position in line with the scheduler's cycle clock.
   * Returns true if at least one phrase boundary was crossed.
   */
  syncToCycle(cycle: number): boolean {
    if (!Number.isFinite(cycle)) return false;
    let crossed = false;
    for (;;) {
      // Compare absolute boundaries. 8.001 - 4.001 is slightly less than 4.
      const boundary = quantizeCycle(this.phraseStartCycle + this.currentPhrase().bars);
      if (cycle < boundary) break;
      this.phraseStartCycle = boundary;
      this.outgoing = undefined;
      this.stepForward();
      crossed = true;
      // Fast-forward sleeping tabs by complete repetitions without walking
      // every single phrase. Only the intro is outside the repeating arc.
      if (this.piece.currentPhraseIdx === 0) {
        const index = this.piece.currentSectionIdx;
        if (this.loopSection || index === 1) {
          const sections = this.loopSection ? [this.piece.sections[index]] : this.piece.sections.slice(1);
          const bars = sections.reduce((sum, s) => sum + s.shape.bars, 0);
          const loops = Math.floor((cycle - boundary) / bars);
          if (loops > 0) {
            if (!this.loopSection) this.advanceGeneration(loops);
            this.phraseStartCycle = quantizeCycle(boundary + loops * bars);
          }
        }
      }
    }
    this.phraseBarsElapsed = Math.max(0, cycle - this.phraseStartCycle);
    if (crossed) this.cachedPattern = null;
    return crossed;
  }

  /** Current + next phrase as one Strudel program anchored at phraseStartCycle. */
  getScheduledCode(): string {
    const { currentSectionIdx: s, currentPhraseIdx: p } = this.piece;
    const n = this.nextPosition(s, p);
    const next = n.sectionIdx < s
      ? (this.upcoming ??= this.composeGeneration(this.generation + 1))
      : this.piece;
    return buildScheduleCode({
      cps: this.piece.tempo / 240,
      startCycle: this.phraseStartCycle,
      currentBars: this.currentPhrase().bars,
      current: this.getPattern(),
      nextBars: next.sections[n.sectionIdx].phrases[n.phraseIdx].bars,
      next: this.renderAt(n.sectionIdx, n.phraseIdx, next),
      outgoing: this.outgoing,
    });
  }

  /**
   * Advance the piece by `dtSeconds` of elapsed wall-clock time. Returns
   * true if the phrase changed. Kept for tests and non-audio callers; the
   * runtime uses syncToCycle() with the scheduler's clock.
   */
  advance(dtSeconds: number): boolean {
    const barDurationSec = (60 / this.piece.tempo) * 4;
    return this.syncToCycle(this.phraseStartCycle + this.phraseBarsElapsed + dtSeconds / barDurationSec);
  }

  /** Skip to the start of the next phrase. The new phrase begins at `atCycle` (default: now). */
  skipPhrase(atCycle: number = this.phraseStartCycle + this.phraseBarsElapsed): void {
    this.stepForward();
    this.beginAt(atCycle);
    this.cachedPattern = null;
  }

  /** At the first Build after a wrap, Previous should recover the Groove
   * that just played. Retain only one pass in each direction, even after
   * hours of playback, and reuse the edited Build on the return trip. */
  previousPhrase(atCycle = this.phraseStartCycle + this.phraseBarsElapsed): void {
    const { currentSectionIdx: section, currentPhraseIdx: phrase } = this.piece;
    if (phrase > 0) return this.seekSection(section, atCycle, phrase - 1);
    if (!this.loopSection && section === 0) return this.seekSection(0, atCycle);
    let target = this.loopSection ? section : section - 1;
    if (!this.loopSection && section === 1 && this.previous) {
      this.upcoming = this.capture();
      this.install(this.previous);
      this.previous = undefined;
      this.generation--;
      target = this.piece.sections.length - 1;
    }
    this.seekSection(target, atCycle, this.piece.sections[target].phrases.length - 1);
  }

  /** Skip to the next section's first phrase. The new phrase begins at `atCycle` (default: now). */
  skipSection(atCycle: number = this.phraseStartCycle + this.phraseBarsElapsed): void {
    const index = this.piece.currentSectionIdx + 1;
    if (index >= this.piece.sections.length) this.advanceGeneration();
    this.seekSection(index < this.piece.sections.length ? index : 1, atCycle);
  }

  seekSection(index: number, atCycle = 0, phrase = 0): void {
    if (!this.piece.sections[index]?.phrases[phrase]) return;
    if (index === 0) this.previous = undefined;
    this.piece.currentSectionIdx = index;
    this.piece.currentPhraseIdx = phrase;
    this.beginAt(atCycle);
    this.cachedPattern = null;
  }

  getEdits(): Record<string, number> {
    return { ...this.edits };
  }

  private insert(section: number, index: number, phrase: Phrase, seed: number): void {
    this.piece.originalSections ??= this.piece.sections;
    const sections = this.piece.sections.slice();
    const phrases = sections[section].phrases.slice();
    phrases[index] = phrase;
    sections[section] = { ...sections[section], phrases };
    this.piece.sections = sections;
    this.edits[`${section}${index}`] = seed;
    this.cachedPattern = null;
  }

  applyEdits(edits: Record<string, number>): void {
    for (const [id, seed] of Object.entries(edits)) {
      const [section, index] = id.split('').map(Number);
      if (!this.piece.sections[section]?.phrases[index]) continue;
      this.insert(section, index, composeVariation(this.piece, section, index, seed), seed);
    }
  }

  /** The undo action is scoped to this pass. Crossing into a fresh
   * arrangement must never bring a previous phrase into it. */
  varyPhrase(seed = freshSeed()): () => boolean {
    const { currentSectionIdx: section, currentPhraseIdx: index } = this.piece;
    const current = this.currentPhrase();
    const generation = this.generation;
    const id = `${section}${index}`;
    const oldSeed = this.edits[id];
    const chords = phraseChords(current, this.piece.key).join();
    let next = composeVariation(this.piece, section, index, seed);
    const same = () => phraseChords(next, this.piece.key).join() === chords || (next.tune && next.tune.kind === current.tune?.kind);
    for (let n = 0; n < 12 && same(); n++) {
      seed = variationSeed(seed, n + 1);
      next = composeVariation(this.piece, section, index, seed);
    }
    this.insert(section, index, next, seed);
    return () => {
      if (generation !== this.generation || this.edits[id] !== seed) return false;
      // Another tune may have changed the phrase from back then.
      this.insert(section, index, oldSeed === undefined ? this.piece.originalSections![section].phrases[index]
        : composeVariation(this.piece, section, index, oldSeed), oldSeed);
      if (oldSeed === undefined) delete this.edits[id];
      return true;
    };
  }

  getHook(): Hook | undefined {
    return this.piece.hook;
  }

  /** Rewrite this pass around a new tune, or give it back to the composer.
   * The band, drums and position stay. Both neighboring passes are stale. */
  setHook(hook?: Hook): void {
    this.piece.hook = hook?.length ? hook : undefined;
    const edits = this.edits;
    this.previous = this.upcoming = undefined;
    this.install(this.generation ? this.composeGeneration(this.generation)
      : composePiece(this.piece.moodName, this.seed, this.piece.hook));
    this.applyEdits(edits);
  }

  setLoopSection(enabled: boolean): void {
    this.loopSection = enabled;
  }

  setTempo(bpm: number): void {
    if (Number.isFinite(bpm)) this.piece.tempo = Math.max(50, Math.min(200, Math.round(bpm)));
  }

  setPatches(patches: Patches): void {
    this.piece.voicing = patchVoicing(this.originalVoicing, patches);
    this.cachedPattern = null;
  }

  getOriginalVoicing(): Piece['voicing'] {
    return this.originalVoicing;
  }

  setSwing(amount: number): void {
    if (!Number.isFinite(amount)) return;
    this.piece.swing = { amount: Math.max(0, Math.min(0.35, amount)), slicesPerBar: this.piece.swing?.slicesPerBar ?? 4 };
    this.cachedPattern = null;
  }

  setRoot(root: NoteName): void {
    this.piece.key.root = root;
    this.cachedPattern = null;
  }

  resetPiece(seed = rerollSeed(this.seed)): void {
    this.generation = 0;
    this.previous = undefined;
    this.upcoming = undefined;
    this.seed = seed >>> 0;
    this.edits = {};
    this.piece = composePiece(this.piece.moodName, this.seed, this.piece.hook);
    this.originalVoicing = this.piece.voicing;
    this.cachedPattern = null;
    this.beginAt(0);
  }
}
