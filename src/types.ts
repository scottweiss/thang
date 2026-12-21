/**
 * Shared primitive types used across engine2.
 * The engine2-specific types (Phrase, Section, Voicing, etc.) live in
 * `src/engine2/types.ts`. This file is just the music-theory primitives.
 */

export type NoteName = 'C' | 'C#' | 'Db' | 'D' | 'D#' | 'Eb' | 'E' | 'F' | 'F#' | 'Gb' | 'G' | 'G#' | 'Ab' | 'A' | 'A#' | 'Bb' | 'B';

export type ScaleType =
  | 'major'
  | 'minor'
  | 'dorian'
  | 'phrygian'
  | 'lydian'
  | 'mixolydian'
  | 'aeolian'
  | 'locrian'
  | 'pentatonic'
  | 'minor_pentatonic';

export type ChordQuality = 'maj' | 'min' | 'maj7' | 'min7' | 'dom7' | 'sus2' | 'sus4' | 'dim' | 'aug' | 'add9' | 'min9' | 'min7b5';

export type Mood = 'ambient' | 'downtempo' | 'lofi' | 'trance' | 'avril' | 'xtal' | 'syro' | 'blockhead' | 'flim' | 'disco' | 'plantasia' | 'dnb';
