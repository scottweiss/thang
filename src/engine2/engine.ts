/**
 * engine2 top-level — maintains a Piece, advances phrases, renders to
 * Strudel. The runtime calls `advance(elapsedSec)` once per tick and asks
 * for the current pattern when the phrase changes.
 *
 * Composition responsibilities:
 *   - Each section picks ONE base motif; phrases derive from it via
 *     developMotif() (identity → sequence → fragment/augment → recap).
 *   - The last phrase of every section is forced into a 'closed' cadence,
 *     and its progression's last chord is rewritten to land on tonic.
 *   - Each phrase's progression is otherwise the composer's choice.
 */

import type { Mood, ChordQuality } from '../types';
import type { Piece, Section, Phrase, SectionType, Motif } from './types';
import type { MoodComposer, Progression } from './mood-composer';
import { PlantasiaComposer } from './plantasia';
import { TranceComposer } from './trance';
import { AmbientComposer } from './ambient';
import { LofiComposer } from './lofi';
import { DiscoComposer } from './disco';
import { DowntempoComposer } from './downtempo';
import { AvrilComposer } from './avril';
import { BlockheadComposer } from './blockhead';
import { FlimComposer } from './flim';
import { XtalComposer } from './xtal';
import { SyroComposer } from './syro';
import { DnbComposer } from './dnb';
import { renderPhrase } from './performer';
import { developMotif, pickVariant } from './motif-development';
import { buildScheduleCode, quantizeCycle } from './schedule';

const SECTION_ORDER: SectionType[] = ['intro', 'build', 'peak', 'breakdown', 'groove'];

const COMPOSERS: Partial<Record<Mood, () => MoodComposer>> = {
  plantasia: () => new PlantasiaComposer(),
  trance:    () => new TranceComposer(),
  ambient:   () => new AmbientComposer(),
  lofi:      () => new LofiComposer(),
  disco:     () => new DiscoComposer(),
  downtempo: () => new DowntempoComposer(),
  avril:     () => new AvrilComposer(),
  blockhead: () => new BlockheadComposer(),
  flim:      () => new FlimComposer(),
  xtal:      () => new XtalComposer(),
  syro:      () => new SyroComposer(),
  dnb:       () => new DnbComposer(),
};

/** True iff we have an engine2 composer for this mood */
export function hasEngine2(mood: Mood): boolean {
  return mood in COMPOSERS;
}

export const ENGINE2_MOODS: Mood[] = Object.keys(COMPOSERS) as Mood[];

/**
 * Force the progression's last chord to land on the desired cadence target.
 * Returns a new Progression — does not mutate the input.
 *
 *   'closed' → land on degree 0 (tonic) with the mood's tonic quality
 *   'half'   → land on degree 4 (V) with a dominant quality
 *   'open'   → return progression unchanged
 *
 * The progression keeps its barsPerChord and length; only the trailing
 * chord swaps. If the natural progression already ends on the cadence
 * target, this is a no-op.
 */
function enforceCadence(
  prog: Progression,
  cadence: 'open' | 'half' | 'closed',
  tonicQ: ChordQuality,
  scaleType: string,
): Progression {
  if (cadence === 'open') return prog;
  const last = prog.degrees.length - 1;
  if (last < 0) return prog;
  const degrees = [...prog.degrees];
  const qualities = [...prog.qualities];
  if (cadence === 'closed') {
    degrees[last] = 0;
    qualities[last] = tonicQ;
  } else {
    // 'half' — land on V. In major-family scales the V is major (often dom7
    // when leading back to tonic); in minor we use the harmonic-minor major V.
    const isMinor = ['minor', 'aeolian', 'phrygian', 'locrian', 'dorian'].includes(scaleType);
    degrees[last] = 4;
    qualities[last] = isMinor ? 'maj' : 'dom7';
  }
  return { degrees, qualities, barsPerChord: prog.barsPerChord };
}

/**
 * Pick the mood's tonic chord quality for cadence enforcement. Honours the
 * composer's optional override; otherwise inspects the natural progression
 * for the quality at degree 0; otherwise picks 'maj' or 'min' from scale.
 */
function resolveTonicQuality(
  composer: MoodComposer,
  prog: Progression,
  scaleType: string,
): ChordQuality {
  const explicit = composer.tonicQuality?.();
  if (explicit) return explicit;
  for (let i = 0; i < prog.degrees.length; i++) {
    if (prog.degrees[i] === 0) return prog.qualities[i];
  }
  const isMinor = ['minor', 'aeolian', 'phrygian', 'locrian'].includes(scaleType);
  return isMinor ? 'min' : 'maj';
}

function buildPhrase(
  composer: MoodComposer,
  scaleType: string,
  sectionType: SectionType,
  phraseIdx: number,
  totalPhrases: number,
  baseMotif: Motif,
): Phrase {
  const naturalProg = composer.buildProgression(scaleType as any);
  // Defer to the composer's cadence judgment. Composers already know to
  // close on peak's last phrase and lean to V on intro/build endings —
  // overriding every section's last phrase to 'closed' was robotic and
  // killed the natural V→i drop that trance/disco rely on at peak.
  const cadence = composer.cadenceFor(sectionType, phraseIdx, totalPhrases);
  const tonicQ = resolveTonicQuality(composer, naturalProg, scaleType);
  const prog = enforceCadence(naturalProg, cadence, tonicQ, scaleType);

  const bars = 4;
  const motifSlots = composer.motifSlots(bars);
  // Phrase-level motif development from the section's base motif.
  const variant = pickVariant(phraseIdx, totalPhrases);
  const motif = developMotif(baseMotif, variant);
  const pulse = composer.buildPulse?.(sectionType, phraseIdx, totalPhrases) ?? null;
  return {
    bars,
    barsPerChord: prog.barsPerChord,
    chordDegrees: prog.degrees,
    chordQualities: prog.qualities,
    motif,
    motifSlots,
    cadence,
    pulse,
  };
}

function buildSection(composer: MoodComposer, scaleType: string, type: SectionType): Section {
  const shape = composer.sectionShape(type);
  const phrasesPerSection = Math.max(1, Math.floor(shape.bars / 4));
  // ONE base motif per section — phrases derive from it via developMotif().
  const baseMotif = composer.buildMotif(scaleType as any);
  const phrases: Phrase[] = [];
  for (let i = 0; i < phrasesPerSection; i++) {
    phrases.push(buildPhrase(composer, scaleType, type, i, phrasesPerSection, baseMotif));
  }
  return { type, shape, phrases, baseMotif };
}

function buildPiece(composer: MoodComposer): Piece {
  const key = composer.pickKey();
  const tempo = composer.pickTempo();
  const voicing = composer.pickVoicing();
  const sections = SECTION_ORDER.map(type => buildSection(composer, key.scaleType, type));
  return {
    key,
    tempo,
    voicing,
    sections,
    currentSectionIdx: 0,
    currentPhraseIdx: 0,
    moodName: composer.name,
    swing: composer.swing?.() ?? undefined,
  };
}

/** Snapshot of the engine's current playback position — useful for UI. */
export interface EngineSnapshot {
  mood: string;
  key: { root: string; scaleType: string };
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
  private composer: MoodComposer;
  private piece: Piece;
  private cachedPattern: string | null = null;
  /** Fractional bars elapsed since the current phrase began */
  private phraseBarsElapsed = 0;
  /** Absolute scheduler cycle at which the current phrase began */
  private phraseStartCycle = 0;
  /**
   * Mood's arp motif if it supplies one. Picked once per piece (not per
   * phrase) so the arp character is consistent across the whole piece.
   */
  private arpMotif: Motif | undefined;

  constructor(mood: Mood) {
    const factory = COMPOSERS[mood];
    if (!factory) throw new Error(`engine2 has no composer for mood: ${mood}`);
    this.composer = factory();
    this.piece = buildPiece(this.composer);
    this.arpMotif = this.composer.buildArp?.(this.piece.key.scaleType as any);
  }

  getPiece(): Piece {
    return this.piece;
  }

  getTempo(): number {
    return this.piece.tempo;
  }

  getKey(): { root: string; scaleType: string } {
    return { root: this.piece.key.root, scaleType: this.piece.key.scaleType };
  }

  getSectionType(): SectionType {
    return this.piece.sections[this.piece.currentSectionIdx].type;
  }

  /** Mood name, useful for UI theming */
  getMood(): string {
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
    // Find the currently sounding chord based on phrase progress
    const currentBar = Math.floor(this.phraseBarsElapsed);
    const chordIdx = Math.min(
      Math.floor(currentBar / phrase.barsPerChord),
      phrase.chordDegrees.length - 1,
    );
    return {
      mood: this.piece.moodName,
      key: { root: this.piece.key.root, scaleType: this.piece.key.scaleType },
      tempo: this.piece.tempo,
      sectionType: section.type,
      sectionIndex: this.piece.currentSectionIdx,
      phraseIndex: this.piece.currentPhraseIdx,
      phrasesInSection: section.phrases.length,
      currentChordDegree: phrase.chordDegrees[chordIdx],
      currentChordQuality: phrase.chordQualities[chordIdx],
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
  private renderAt(sectionIdx: number, phraseIdx: number): string {
    const section = this.piece.sections[sectionIdx];
    const phrase = section.phrases[phraseIdx];
    const fullVoicing = this.piece.voicing;
    const activeVoicing: typeof fullVoicing = {};
    for (const [role, inst] of Object.entries(fullVoicing) as [keyof typeof fullVoicing, any][]) {
      if (section.shape.activeRoles.has(role as any)) {
        activeVoicing[role] = inst;
      }
    }
    return renderPhrase(
      phrase,
      this.piece.key.root,
      this.piece.key.scaleType as any,
      activeVoicing,
      {
        sectionType: section.type,
        sectionIntensity: section.shape.intensity,
        phraseIdx,
        phrasesInSection: section.phrases.length,
        isLastPhraseInSection: phraseIdx === section.phrases.length - 1,
        arpMotif: this.arpMotif,
        swing: this.piece.swing,
      },
    );
  }

  /** Anchor the current phrase's start to an absolute scheduler cycle. */
  beginAt(cycle: number): void {
    this.phraseStartCycle = quantizeCycle(cycle);
    this.phraseBarsElapsed = 0;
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
    let next = sectionIdx + 1;
    if (next >= this.piece.sections.length) {
      // After the final section, cycle back to build — intro plays once.
      const buildIdx = this.piece.sections.findIndex(s => s.type === 'build');
      next = buildIdx >= 0 ? buildIdx : 1;
    }
    return { sectionIdx: next, phraseIdx: 0 };
  }

  private stepForward(): void {
    const n = this.nextPosition(this.piece.currentSectionIdx, this.piece.currentPhraseIdx);
    this.piece.currentSectionIdx = n.sectionIdx;
    this.piece.currentPhraseIdx = n.phraseIdx;
  }

  /**
   * Bring the engine's position in line with the scheduler's cycle clock.
   * Returns true if at least one phrase boundary was crossed.
   */
  syncToCycle(cycle: number): boolean {
    this.phraseBarsElapsed = Math.max(0, cycle - this.phraseStartCycle);
    let crossed = false;
    for (;;) {
      const bars = this.currentPhrase().bars;
      if (this.phraseBarsElapsed < bars) break;
      this.phraseStartCycle = quantizeCycle(this.phraseStartCycle + bars);
      this.phraseBarsElapsed = Math.max(0, cycle - this.phraseStartCycle);
      this.stepForward();
      crossed = true;
    }
    if (crossed) this.cachedPattern = null;
    return crossed;
  }

  /** Current + next phrase as one Strudel program anchored at phraseStartCycle. */
  getScheduledCode(): string {
    const { currentSectionIdx: s, currentPhraseIdx: p } = this.piece;
    const n = this.nextPosition(s, p);
    return buildScheduleCode({
      cps: this.piece.tempo / 240,
      startCycle: this.phraseStartCycle,
      currentBars: this.currentPhrase().bars,
      current: this.getPattern(),
      nextBars: this.piece.sections[n.sectionIdx].phrases[n.phraseIdx].bars,
      next: this.renderAt(n.sectionIdx, n.phraseIdx),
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

  /** Skip to the next section's first phrase. The new phrase begins at `atCycle` (default: now). */
  skipSection(atCycle: number = this.phraseStartCycle + this.phraseBarsElapsed): void {
    const lastIdx = this.piece.sections[this.piece.currentSectionIdx].phrases.length - 1;
    const n = this.nextPosition(this.piece.currentSectionIdx, lastIdx);
    this.piece.currentSectionIdx = n.sectionIdx;
    this.piece.currentPhraseIdx = 0;
    this.beginAt(atCycle);
    this.cachedPattern = null;
  }

  /** Replace the piece with a fresh one — used when the user switches moods or restarts */
  resetPiece(): void {
    this.piece = buildPiece(this.composer);
    this.arpMotif = this.composer.buildArp?.(this.piece.key.scaleType as any);
    this.cachedPattern = null;
    this.beginAt(0);
  }
}
