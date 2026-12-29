/**
 * Motif development — given a base motif, produce variants that develop
 * it across a section's phrases. Variants stay harmonically safe because
 * Motif pitches are chord-tone *indices* (0=root, 1=3rd, 2=5th, 3=7th,
 * 4=root+oct, ...): any integer transformation is automatically a chord
 * tone in whatever chord the Performer is currently rendering against.
 *
 * Variants:
 *   identity   — return the motif unchanged
 *   sequence   — shift every pitch index by +1 (or –1) to "echo up/down"
 *   fragment   — keep only the first half of the motif (liquidation)
 *   augment    — double note durations (rhythm slows)
 *   invert     — mirror intervals around the first pitch
 *   recap      — alias for identity, used to mark phrase-of-closure
 */

import type { Motif, SectionType } from './types';

export type MotifVariant = 'identity' | 'sequence' | 'fragment' | 'augment' | 'invert' | 'recap';

/**
 * Pick a development variant based on the phrase's index within its section.
 * Builds the small ABA' arc that 4-phrase sections expect.
 *
 *   phrase 0           → identity
 *   phrase 1           → sequence
 *   phrase 2           → fragment, augment or invert the hook
 *   final phrase       → recap (identity, harmonically resolved)
 */
export function pickVariant(phraseIdx: number, phrasesInSection: number, detail = 0): MotifVariant {
  if (phraseIdx === 0) return 'identity';
  if (phraseIdx === phrasesInSection - 1) return 'recap';
  if (phraseIdx === 1) return 'sequence';
  // Use different bits than the reply and arp so these decisions can vary independently.
  return (['fragment', 'augment', 'invert'] as const)[(detail >>> 16) % 3];
}

export function developMotif(base: Motif, variant: MotifVariant): Motif {
  switch (variant) {
    case 'identity':
    case 'recap':
      return cloneMotif(base);

    case 'sequence': {
      // Shift every chord-tone index by +1 (so 1-3-5-3 becomes 3-5-7-5).
      // Note that performer.motifToBar wraps indices via modulo + octave shift,
      // so even when the chord has only 3 tones (no 7th), pitch 3 wraps to root+oct.
      const pitches = base.pitches.map(p => p + 1);
      return { pitches, rhythm: [...base.rhythm], length: base.length };
    }

    case 'fragment': {
      // Keep first half (rounded up). 4-note motif → 2 notes; 5-note → 3.
      const half = Math.max(1, Math.ceil(base.pitches.length / 2));
      const pitches = base.pitches.slice(0, half);
      const rhythm = base.rhythm.slice(0, half);
      const length = rhythm.reduce((a, b) => a + b, 0);
      return { pitches, rhythm, length };
    }

    case 'augment': {
      // Double durations. Performer's stepCount = round(beat * 4) and the
      // stepCursor truncates at 16 — long motifs get tail-clipped, which
      // is the right behaviour (augmentation should feel like the motif
      // taking up more space).
      const rhythm = base.rhythm.map(r => r * 2);
      const length = rhythm.reduce((a, b) => a + b, 0);
      return { pitches: [...base.pitches], rhythm, length };
    }

    case 'invert': {
      // Mirror each interval around the first pitch.
      // [0, 1, 2, 1] → first=0, intervals=[+1,+1,-1] → mirrored=[-1,-1,+1] → [0,-1,-2,-1].
      if (base.pitches.length === 0) return cloneMotif(base);
      const first = base.pitches[0];
      const pitches = [first];
      for (let i = 1; i < base.pitches.length; i++) {
        const interval = base.pitches[i] - base.pitches[i - 1];
        pitches.push(pitches[i - 1] - interval);
      }
      return { pitches, rhythm: [...base.rhythm], length: base.length };
    }
  }
}

function cloneMotif(m: Motif): Motif {
  return { pitches: [...m.pitches], rhythm: [...m.rhythm], length: m.length };
}

/** Two related lines, traded between sections. A fresh counterline on each
 * pass lets the listener hear the same theme in a different conversation. */
export interface Lines {
  call: Motif;
  reply: Motif;
}

export function passLines(theme: Motif, counter: Motif, pass: number): Lines {
  if (theme.pitches.join() === counter.pitches.join() && theme.rhythm.join() === counter.rhythm.join()) {
    counter = developMotif(counter, 'sequence');
  }
  switch (pass % 4) {
    case 1: return { call: developMotif(theme, 'invert'), reply: counter };
    case 2: return { call: counter, reply: theme };
    case 3: return { call: theme, reply: developMotif(counter, 'sequence') };
    default: return { call: theme, reply: counter };
  }
}

export function sectionLines({ call, reply }: Lines, type: SectionType): Lines {
  switch (type) {
    case 'intro': return { call: developMotif(call, 'fragment'), reply: developMotif(reply, 'fragment') };
    case 'build': return { call: developMotif(call, 'sequence'), reply: developMotif(call, 'fragment') };
    case 'peak': return { call, reply };
    case 'breakdown': return {
      call: developMotif(developMotif(call, 'fragment'), 'augment'),
      reply: developMotif(reply, 'fragment'),
    };
    case 'groove': return { call: reply, reply: call };
  }
}
