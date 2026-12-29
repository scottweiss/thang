import { describe, expect, it } from 'vitest';
import { Engine2, ENGINE2_MOODS } from './engine';
import { decodeTake, encodeTake, fromTake, takeOf, wordOf } from './take';
import { DRUM_KITS, PATCHES, patchVoicing } from './patches';
import { gainFor } from './mix';
import gm from '@strudel/soundfonts/gm.mjs';
import samples from '../strudel/kits.json';

describe('playback links and saved takes', () => {
  it.each(ENGINE2_MOODS)('can reconstruct a later %s passage, its tuning and its mix', mood => {
    const engine = new Engine2(mood, 0, 37);
    const take = takeOf(engine, { levels: { bass: 0, chord: 137 }, muted: ['bass'], solo: 'chord' },
      { chord: 'piano', pulse: 'LinnDrum' });
    take.tempo = 143;
    take.swing = 0.25;
    take.root = 'C#';
    const code = encodeTake(take);
    const restored = decodeTake('#' + code);
    expect(restored).toEqual(take);
    expect(encodeTake(restored!)).toEqual(code);
    expect(fromTake(restored!).renderAt(2, 1)).toEqual(fromTake(take).renderAt(2, 1));
    expect(gainFor(restored!.mix, 'chord')).toBe(1.37);
    expect(gainFor(restored!.mix, 'bass')).toBe(0);
  });

  const sample = 'v=1&m=trance&s=123&k=F&t=132&w=0';
  it('drops unknown instrument names, kits, solos and out-of-bounds faders', () => {
    const take = decodeTake(sample + '&p_bass=constructor&p_pulse=__proto__&pad=999&solo=tuba&p_pad=arbitrary()');
    expect(take).toEqual(decodeTake(sample));
  });

  it('rejects corrupt or ambiguous required fields and nonfinite numbers', () => {
    for (const replacement of ['v=2', 'm=other', 's=abc', 's=-1', 's=4294967296', 's=1.2', 's= ', 's=1e3',
      't=Infinity', 't=49', 't=201', 't=', 'k=H', 'w=-1', 'w=', 'w=40']) {
      expect(decodeTake(sample.replace(new RegExp(replacement[0] + '=[^&]+'), replacement)), replacement).toBeNull();
    }
    expect(decodeTake(sample + '&g=NaN')).toBeNull();
    expect(decodeTake(sample + '&g=1&g=2')).toBeNull();
    expect(decodeTake(sample + '&' + 'x'.repeat(900))).toBeNull();
  });

  it('carries the word on stage, and only what the letters can spell', () => {
    const take = decodeTake(sample + '&n=anna+%E2%99%A5+ben')!;
    expect(take.word).toBe('Anna ♥ Ben');
    expect(decodeTake(encodeTake(take))).toEqual(take);
    expect(decodeTake(sample + '&n=%3Cb%3E%F0%9F%8E%89')?.word).toBe('B');
    for (const nothing of ['', '&n=', '&n=+', '&n=%F0%9F%8E%89', '&n=-+-', '&n=%E5%B1%B1']) {
      expect(decodeTake(sample + nothing), nothing).toEqual(decodeTake(sample));
    }
  });

  it('replaces a whole kit without mutating the groove, dynamics or original', () => {
    const original = new Engine2('trance', 23).getPiece().voicing;
    const updated = patchVoicing(original, { pulse: 'AkaiMPC60', lead: 'piano' });
    // The gain follows the recordings, which are not equally loud. All else stays.
    const { kick, snare } = original.pulse!;
    expect(updated.pulse?.kick).toEqual({ ...kick, bank: 'AkaiMPC60', gain: expect.any(Number) });
    expect(updated.pulse!.kick!.gain).toBeGreaterThan(kick!.gain);
    expect(updated.pulse?.snare?.layer).toEqual({ ...snare?.layer, gain: expect.any(Number) });
    const kept = patchVoicing(original, { pulse: 'RolandTR909' }).pulse!;
    expect(kept.kick).toEqual(kick);
    expect(kept.snare).toEqual(snare);
    expect(updated.pulse?.hat?.bank).toBe('AkaiMPC60');
    expect(original.pulse?.kick?.bank).toBe('RolandTR909');
    expect(updated.lead?.sound).toBe('gm_piano');
    expect(updated.lead?.pan).toBe(original.lead?.pan);
    expect(updated.lead?.distort).toBeUndefined();
    expect(patchVoicing(original, {})).toEqual(original);
  });

  it('only offers GM sounds and drum samples that have known sources', () => {
    const voices = ENGINE2_MOODS.map(mood => new Engine2(mood, 0).getPiece().voicing);
    const pitched = voices.flatMap(({ pulse, ...parts }) => Object.values(parts));
    for (const { sound } of [...pitched, ...Object.values(PATCHES).map(p => p.params)]) {
      if (sound.startsWith('gm_')) expect(gm[sound]?.[0], sound).toBeTruthy();
    }
    for (const bank of Object.keys(DRUM_KITS)) {
      for (const voicing of voices) {
        for (const drum of Object.values(voicing.pulse ?? {})) {
          for (const sound of [drum.sound, drum.layer?.sound].filter(Boolean)) {
            expect(samples).toHaveProperty(`${bank}_${sound}`);
          }
        }
      }
    }
  });
});

describe('a word for the stage', () => {
  it.each([
    ['olga', 'Olga'], ['  anna   maria ', 'Anna Maria'], ['Zoë Müller', 'Zoe Muller'], ['Strauß', 'Strauss'], ['ØRSTED', 'ORSTED'],
    ['Łukasz', 'Lukasz'], ["d’Arc's", "D'Arc's"], ['Mum <3 Dad', 'Mum ♥ Dad'], ['Mum ❤️ Dad', 'Mum ♥ Dad'], ['40!', '40!'],
    ['snake_case', 'Snakecase'], ['A&B', 'A&B'], ['<script>', 'Script'], ['Merry Christmas!', 'Merry Christmas!'],
    ['a rather long sentence', 'A Rather Long Se'],
  ])('reads %s as %s', (text, word) => {
    expect(wordOf(text)).toBe(word);
    // Reading it again changes nothing.
    expect(wordOf(word)).toBe(word);
  });

  it('is nothing without a letter, a digit or a heart', () => {
    for (const text of ['', '   ', '...', "'-'", '日本', '🎉']) expect(wordOf(text)).toBeUndefined();
  });
});
