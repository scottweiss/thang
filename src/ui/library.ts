import { decodeTake, encodeTake, type Take } from '../engine2/take';
import { bandName } from './names';

export interface Saved {
  name: string;
  recipe: string;
  savedAt: number;
}

// Reloading an edit keeps the take. A fresh session gets a new seed.
// Explicit saves and the volume setting belong to the whole browser.
const storage = (key: string) => key === 'last' || key === 'wall' ? sessionStorage : localStorage;

export function read(key: string): string | null {
  try { return storage(key).getItem('thang.' + key); } catch { return null; }
}

export function write(key: string, value: string): boolean {
  try { storage(key).setItem('thang.' + key, value); return true; } catch { return false; }
}

export const STORAGE = 'library.v1';

export function readLibrary(): Saved[] {
  try {
    const items = JSON.parse(read(STORAGE) ?? '[]');
    if (!Array.isArray(items)) return [];
    return items.filter(item => item && typeof item.name === 'string' && Number.isFinite(item.savedAt) && decodeTake(item.recipe));
  } catch {
    return [];
  }
}

export function saveLibrary(items: Saved[]): boolean {
  return write(STORAGE, JSON.stringify(items));
}

/** The same band can be saved more than once, with another mix or pass. */
export function savedTake(take: Take, items: Saved[]): Saved {
  const band = bandName(take.seed);
  let name = band;
  for (let i = 2; items.some(item => item.name === name); i++) name = `${band} ${i}`;
  return { recipe: encodeTake(take), name, savedAt: Date.now() };
}
