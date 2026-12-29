import type { Mood, NoteName } from '../types';
import { Engine2, ENGINE2_MOODS } from './engine';
import { decodeHook, encodeHook, type Hook } from './hook';
import { defaultMix, ROLES, type Mix } from './mix';
import { DRUM_KITS, PATCHES, type DrumKit, type Patch, type Patches } from './patches';

export const KEYS: NoteName[] = ['C', 'C#', 'Db', 'D', 'D#', 'Eb', 'E', 'F', 'F#', 'Gb', 'G', 'G#', 'Ab', 'A', 'A#', 'Bb', 'B'];

/** Versioned, compact playback recipe. Never accept raw Strudel text, URLs
 * or arbitrary sound names from links or local storage. */
export interface Take {
  mood: Mood;
  seed: number;
  generation: number;
  root: NoteName;
  tempo: number;
  swing: number;
  mix: Mix;
  patches: Patches;
  edits: Record<string, number>;
  hook?: Hook;
  /** What the letters on stage say, unless it is the name of the mood. */
  word?: string;
}

export const LONGEST_WORD = 16;
/** What the stage has no letters for */
const SPELLINGS: Record<string, string> = {
  'ß': 'ss', 'ø': 'o', 'æ': 'ae', 'œ': 'oe', 'ł': 'l', 'đ': 'd', 'ð': 'd', 'þ': 'th', 'ı': 'i', '’': "'", '‘': "'", '–': '-', '—': '-', '❤': '♥',
};

/** As much of a text as the letters on stage can spell. */
export function wordOf(text: string): string | undefined {
  const word = text.replace(/<3/g, '♥').replace(/[^\0-\x7f]/g, char => {
    const small = char.toLowerCase(), spelling = SPELLINGS[small] ?? char;
    return char === small ? spelling : spelling.toUpperCase();
  }).normalize('NFD')
    .replace(/\s+/g, ' ').replace(/[^\w&!?'.+♥ -]|_/g, '').trim().slice(0, LONGEST_WORD).trim()
    .replace(/(^|[^a-z'])([a-z])/gi, (_, before, letter) => before + letter.toUpperCase());
  return /[\w&!?♥]/.test(word) ? word : undefined;
}

export function takeOf(engine: Engine2, mix = defaultMix(), patches: Patches = {}): Take {
  const { mood, seed, generation, tempo, key } = engine.snapshot();
  const hook = engine.getHook();
  return { mood, seed, generation, tempo, root: key.root, swing: engine.getPiece().swing?.amount ?? 0, mix, patches,
    edits: engine.getEdits(), ...(hook && { hook }) };
}

export function fromTake(take: Take): Engine2 {
  const engine = new Engine2(take.mood, take.seed, take.generation, take.hook);
  engine.setRoot(take.root);
  engine.setTempo(take.tempo);
  engine.setSwing(take.swing);
  engine.setPatches(take.patches);
  engine.applyEdits(take.edits);
  return engine;
}

export function encodeTake(take: Take): string {
  const { mood, seed, root, tempo, swing, mix, patches } = take;
  const params = new URLSearchParams({
    v: '1', m: mood, s: String(seed), k: root, t: String(tempo), w: String(Math.round(swing * 100)),
  });
  if (take.generation) params.set('g', String(take.generation));
  for (const role of ROLES) {
    const level = mix.levels[role] ?? 100;
    const patch = patches[role];
    if (patch) params.set('p_' + role, patch);
    if (level !== 100 || mix.muted.includes(role)) params.set(role, (mix.muted.includes(role) ? '-' : '') + level);
  }
  for (const [id, seed] of Object.entries(take.edits)) params.set('r' + id, String(seed));
  if (mix.solo) params.set('solo', mix.solo);
  if (take.hook) params.set('h', encodeHook(take.hook));
  if (take.word) params.set('n', take.word);
  return params.toString();
}

export function decodeTake(hash: string): Take | null {
  if (typeof hash !== 'string' || hash.length > 800) return null;
  const p = new URLSearchParams(hash.replace(/^#/, ''));
  const mood = ENGINE2_MOODS.find(m => m === p.get('m'));
  const root = KEYS.find(k => k === p.get('k'));
  const names = [...p.keys()];
  if (p.get('v') !== '1' || !mood || !root || new Set(names).size !== names.length) return null;
  const number = (key: string, min: number, max: number) => {
    const raw = p.get(key);
    if (!raw || !/^\d+$/.test(raw)) return null;
    const value = Number(raw);
    return value >= min && value <= max ? value : null;
  };
  const seed = number('s', 0, 0xffffffff);
  const generation = p.has('g') ? number('g', 0, 0xffffffff) : 0;
  const tempo = number('t', 50, 200);
  const swing = number('w', 0, 35);
  if (seed === null || generation === null || tempo === null || swing === null) return null;
  const edits: Record<string, number> = {};
  for (const param of p.keys()) {
    if (!/^r[0-4][0-3]$/.test(param)) continue;
    const value = number(param, 0, 0xffffffff);
    if (value === null) return null;
    edits[param.slice(1)] = value;
  }
  const hook = p.has('h') ? decodeHook(p.get('h')!) : undefined;
  if (hook === null) return null;
  const word = wordOf(p.get('n') ?? '');
  const mix = defaultMix();
  const patches: Patches = {};
  for (const role of ROLES) {
    const patch = p.get('p_' + role);
    if (role === 'pulse' && patch && Object.hasOwn(DRUM_KITS, patch)) patches.pulse = patch as DrumKit;
    if (role !== 'pulse' && patch && Object.hasOwn(PATCHES, patch)) patches[role] = patch as Patch;
    const level = p.get(role);
    if (level && /^-?\d{1,3}$/.test(level) && Math.abs(Number(level)) <= 150) {
      if (level.startsWith('-')) mix.muted.push(role);
      if (Math.abs(Number(level)) !== 100) mix.levels[role] = Math.abs(Number(level));
    }
    if (role === p.get('solo')) mix.solo = role;
  }
  return { mood, seed, generation, root, tempo, swing: swing / 100, mix, patches, edits, ...(hook && { hook }), ...(word && { word }) };
}
