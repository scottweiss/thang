import { developMotif, pickVariant } from './motif-development';
import type { Mood, ScaleType } from '../types';
import type { Arrangement, Piece, Section, Phrase, SectionType, Motif } from './types';
import { harmonize } from './harmony';
import { setHook, type Hook } from './hook';
import { variationSeed } from './random';
import type { MoodComposer } from './mood-composer';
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

export const SECTION_ORDER: SectionType[] = ['intro', 'build', 'peak', 'breakdown', 'groove'];

const COMPOSERS: Record<Mood, new (seed: number) => MoodComposer> = {
  plantasia: PlantasiaComposer,
  trance:    TranceComposer,
  ambient:   AmbientComposer,
  lofi:      LofiComposer,
  disco:     DiscoComposer,
  downtempo: DowntempoComposer,
  avril:     AvrilComposer,
  blockhead: BlockheadComposer,
  flim:      FlimComposer,
  xtal:      XtalComposer,
  syro:      SyroComposer,
  dnb:       DnbComposer,
};

/** True iff we have an engine2 composer for this mood */
export function hasEngine2(mood: Mood): boolean {
  return Object.hasOwn(COMPOSERS, mood);
}

export const ENGINE2_MOODS: Mood[] = Object.keys(COMPOSERS) as Mood[];

function buildPhrase(
  composer: MoodComposer,
  scaleType: ScaleType,
  sectionType: SectionType,
  phraseIdx: number,
  totalPhrases: number,
  baseMotif: Motif,
  detail: number,
  previous?: Phrase,
): Phrase {
  // Defer to the composer's cadence judgment. Composers already know to
  // close on peak's last phrase and lean to V on intro/build endings —
  // overriding every section's last phrase to 'closed' was robotic and
  // killed the natural V→i drop that trance/disco rely on at peak.
  const cadence = composer.cadenceFor(sectionType, phraseIdx, totalPhrases);
  const draw = () => harmonize(composer.buildProgression(scaleType), scaleType,
    composer.name, cadence, composer.tonicQuality?.());
  let prog = draw();
  // Keep the recurring hook, but give it a different harmonic setting.
  // Bound retries because a composer is free to use a single progression.
  for (let i = 0; previous && i < 4 &&
    prog.degrees.join() === previous.chordDegrees.join() &&
    prog.qualities.join() === previous.chordQualities.join(); i++) {
    prog = draw();
  }

  const bars = 4;
  const motifSlots = composer.motifSlots(bars);
  // Phrase-level motif development from the section's base motif.
  const variant = pickVariant(phraseIdx, totalPhrases, detail);
  const motif = developMotif(baseMotif, variant);
  const pulse = composer.buildPulse?.(sectionType, phraseIdx, totalPhrases) ?? null;
  return {
    bars,
    barsPerChord: prog.barsPerChord,
    chordDegrees: prog.degrees,
    chordQualities: prog.qualities,
    motif,
    motifSlots,
    detail,
    cadence,
    pulse,
  };
}

/** Rewrite melody and chords around the hook once the phrase is finished.
 * The composer's stream never notices, so drums and sounds stay the same. */
function withHook(
  mood: Mood, scaleType: ScaleType, section: SectionType, phrase: Phrase, index: number, total: number, seed: number,
  hook: Hook, previous?: Phrase, vary = false,
): Phrase {
  const composer = new COMPOSERS[mood](variationSeed(seed, 100));
  return { ...phrase, ...setHook(hook, { composer, scaleType, section, index, total, cadence: phrase.cadence, seed, previous, vary }) };
}

function buildSection(composer: MoodComposer, scaleType: ScaleType, type: SectionType, seed: number, hook?: Hook): Section {
  const shape = composer.sectionShape(type);
  // Someone has to carry the tune, even in a section written as a bed.
  if (hook && !shape.activeRoles.has('lead')) shape.activeRoles.add('color');
  const phrasesPerSection = Math.max(1, Math.floor(shape.bars / 4));
  // ONE base motif per section — phrases derive from it via developMotif().
  const baseMotif = composer.buildMotif(scaleType);
  const phrases: Phrase[] = [];
  for (let i = 0; i < phrasesPerSection; i++) {
    phrases.push(buildPhrase(composer, scaleType, type, i, phrasesPerSection, baseMotif,
      variationSeed(seed, i), phrases[i - 1]));
  }
  if (hook) {
    phrases.forEach((phrase, i) => {
      phrases[i] = withHook(composer.name, scaleType, type, phrase, i, phrasesPerSection, variationSeed(seed, i), hook, phrases[i - 1]);
    });
  }
  return { type, shape, phrases, baseMotif };
}

function arrange(composer: MoodComposer, scale: ScaleType, seed: number, hook?: Hook): Arrangement {
  const sections = SECTION_ORDER.map((type, index) => buildSection(composer, scale, type, variationSeed(seed, index), hook));
  return { sections, arpMotif: composer.buildArp?.(scale) };
}

export function composePiece(mood: Mood, seed: number, hook?: Hook): Piece {
  if (!hasEngine2(mood)) throw new Error(`No composer for mood ${mood}`);
  const composer = new COMPOSERS[mood](seed);
  const key = composer.pickKey();
  const tempo = Math.floor(composer.pickTempo());
  const voicing = composer.pickVoicing();
  return {
    key,
    tempo,
    voicing,
    ...arrange(composer, key.scaleType, seed, hook),
    hook,
    currentSectionIdx: 0,
    currentPhraseIdx: 0,
    moodName: composer.name,
    swing: composer.swing?.() ?? undefined,
  };
}

export function composePass(piece: Piece, seed: number): Arrangement {
  return arrange(new COMPOSERS[piece.moodName](seed), piece.key.scaleType, seed, piece.hook);
}

/** One independently seeded phrase. No edits can change the random stream
 * for the rest of the score, or for another pass through the arrangement. */
export function composeVariation(piece: Piece, sectionIndex: number, index: number, seed: number): Phrase {
  const composer = new COMPOSERS[piece.moodName](seed);
  const section = piece.sections[sectionIndex];
  const scale = piece.key.scaleType;
  const { type, phrases: { length } } = section;
  const phrase = buildPhrase(composer, scale, type, index, length, composer.buildMotif(scale), seed);
  return piece.hook ? withHook(piece.moodName, scale, type, phrase, index, length, seed, piece.hook, undefined, true) : phrase;
}
