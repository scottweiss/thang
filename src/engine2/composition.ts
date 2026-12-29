import { developMotif, passLines, pickVariant, sectionLines, type Lines } from './motif-development';
import type { Mood, ScaleType } from '../types';
import type { Arrangement, Piece, Section, Phrase, SectionType, Voicing, SectionShape } from './types';
import { harmonize } from './harmony';
import { setHook, type Hook } from './hook';
import { variationSeed } from './random';
import { takeVoicing } from './palette';
import { developPulse } from './drums';
import { rhythmIndex } from './rhythm';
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
  lines: Lines,
  detail: number,
  previous?: Phrase,
  afterDominant = false,
): Phrase {
  // Defer to the composer's cadence judgment. Composers already know to
  // close on peak's last phrase and lean to V on intro/build endings —
  // overriding every section's last phrase to 'closed' was robotic and
  // killed the natural V→i drop that trance/disco rely on at peak.
  const cadence = composer.cadenceFor(sectionType, phraseIdx, totalPhrases);
  const draw = () => harmonize(composer.buildProgression(scaleType), scaleType,
    composer.name, cadence, composer.tonicQuality?.());
  let prog = draw();
  // A half cadence asks the next section to answer on the tonic. Draw
  // from this mood's own changes, keeping the rest of the progression intact.
  for (let i = 0; afterDominant && i < 8 && prog.degrees[0] !== 0; i++) prog = draw();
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
  const motif = developMotif(lines.call, variant);
  const reply = developMotif(lines.reply, variant);
  // Let the melody breathe where the arrangement thins out.
  if (sectionType === 'breakdown' && motifSlots.filter(Boolean).length > 2) motifSlots[1] = false;
  const pulse = composer.buildPulse?.(sectionType, phraseIdx, totalPhrases) ?? null;
  return {
    bars,
    barsPerChord: prog.barsPerChord,
    chordDegrees: prog.degrees,
    chordQualities: prog.qualities,
    motif,
    reply,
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

/** Keep the bar count fixed for the clock, but let different players take
 * the foreground. Thin the second Peak, then give the third Breakdown
 * to the answering voice. The full band returns with the original theme. */
function orchestrate(shape: SectionShape, type: SectionType, pass: number, hook?: Hook): void {
  const roles = shape.activeRoles;
  if (pass % 4 === 1 && type === 'peak') {
    roles.delete(roles.has('lead') ? 'color' : 'pad');
  }
  if (pass % 4 === 2 && type === 'breakdown') {
    if (roles.has('lead')) {
      roles.delete('lead');
      roles.add('color');
    } else if (roles.has('bass')) roles.delete('bass');
    else roles.add('bass');
  }
  if (hook && !roles.has('lead')) roles.add('color');
}

/** Independent section streams let a late start recover just the preceding
 * Groove for voice leading, even on the hundred-thousandth pass. */
function arrange(mood: Mood, scale: ScaleType, seed: number, pass: number, hook?: Hook): Arrangement {
  const Composer = COMPOSERS[mood];
  const theme = new Composer(variationSeed(seed, 11)).buildMotif(scale);
  const rhythm = rhythmIndex(seed);

  function writePass(generation: number) {
    const passSeed = generation === 0 ? seed : variationSeed(seed, generation);
    const counter = new Composer(variationSeed(passSeed, 12)).buildMotif(scale);
    const pair = passLines(theme, counter, generation);

    return (type: SectionType): Section => {
      const index = SECTION_ORDER.indexOf(type);
      const sectionSeed = variationSeed(passSeed, index);
      const composer = new Composer(sectionSeed);
      const shape = composer.sectionShape(type);
      orchestrate(shape, type, generation, hook);
      const count = shape.bars / 4;
      const lines = sectionLines(pair, type);
      const before = type === 'build' && generation ? 'groove' : SECTION_ORDER[index - 1];
      const previousCount = before ? composer.sectionShape(before).bars / 4 : 0;
      const resolve = before && composer.cadenceFor(before, previousCount - 1, previousCount) === 'half';
      const phrases: Phrase[] = [];
      for (let i = 0; i < count; i++) {
        const detail = variationSeed(sectionSeed, i);
        const phrase = buildPhrase(composer, scale, type, i, count, lines, detail, phrases[i - 1], i === 0 && resolve);
        phrase.pulse = developPulse(phrase.pulse ?? null, mood, type, rhythm, generation, i);
        phrases.push(phrase);
      }
      if (hook) {
        phrases.forEach((phrase, i) => {
          phrases[i] = withHook(mood, scale, type, phrase, i, count, variationSeed(sectionSeed, i), hook, phrases[i - 1]);
        });
      }
      return { type, shape, phrases, baseMotif: lines.call };
    };
  }

  const sections = SECTION_ORDER.map(writePass(pass));
  const priorGroove = pass ? writePass(pass - 1)('groove') : undefined;
  const arpMotif = new Composer(variationSeed(seed, pass)).buildArp?.(scale);
  return { sections, priorGroove, arpMotif };
}

/** One reverb serves the whole band. Give every player the same room. */
function inRoom({ pulse, ...pitched }: Voicing, roomSize: number): Voicing {
  const place = <T extends object>(parts: T) =>
    Object.fromEntries(Object.entries(parts).map(([name, inst]) => [name, { ...inst, roomSize }]));
  return { ...place(pitched), ...(pulse && { pulse: place(pulse) }) };
}

export function composePiece(mood: Mood, seed: number, hook?: Hook): Piece {
  if (!hasEngine2(mood)) throw new Error(`No composer for mood ${mood}`);
  const composer = new COMPOSERS[mood](seed);
  const key = composer.pickKey();
  const tempo = Math.floor(composer.pickTempo());
  const voicing = takeVoicing(mood, seed, inRoom(composer.pickVoicing(), composer.roomSize));
  return {
    key,
    tempo,
    voicing,
    ...arrange(mood, key.scaleType, seed, 0, hook),
    hook,
    currentSectionIdx: 0,
    currentPhraseIdx: 0,
    moodName: composer.name,
    swing: composer.swing?.() ?? undefined,
  };
}

export function composePass(piece: Piece, seed: number, pass: number): Arrangement {
  return arrange(piece.moodName, piece.key.scaleType, seed, pass, piece.hook);
}

/** One independently seeded phrase. No edits can change the random stream
 * for the rest of the score, or for another pass through the arrangement. */
export function composeVariation(piece: Piece, sectionIndex: number, index: number, seed: number): Phrase {
  const composer = new COMPOSERS[piece.moodName](seed);
  const section = piece.sections[sectionIndex];
  const scale = piece.key.scaleType;
  const { type, phrases: { length } } = section;
  const lines = { call: composer.buildMotif(scale), reply: section.baseMotif };
  const phrase = buildPhrase(composer, scale, type, index, length, lines, seed);
  // Keep the take's underlying beat while rewriting fills and answers.
  const pulse = section.phrases[index].pulse;
  if (pulse && phrase.pulse) phrase.pulse.baseline = pulse.baseline;
  return piece.hook ? withHook(piece.moodName, scale, type, phrase, index, length, seed, piece.hook, undefined, true) : phrase;
}
