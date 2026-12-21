// Opt-in verification of the exact file names used by the local kit manifest.
import { readFile } from 'node:fs/promises';
const kitFile = new URL('../src/strudel/kits.json', import.meta.url);
const kits = JSON.parse(await readFile(kitFile, 'utf8'));
const url = 'https://raw.githubusercontent.com/felixroos/dough-samples/main/tidal-drum-machines.json';
const response = await fetch(url, { signal: AbortSignal.timeout(15000) });
if (!response.ok) throw new Error(`Could not load drum index (HTTP ${response.status})`);
const index = await response.json();
const missing = Object.entries(kits).filter(([name, path]) => !index[name]?.includes(path));
if (missing.length) {
  for (const [name, path] of missing) console.error(`Missing ${name} at ${path}`);
  process.exitCode = 1;
} else {
  console.log(`Verified all ${Object.keys(kits).length} drum samples.`);
}
