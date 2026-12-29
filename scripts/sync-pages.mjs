// GitHub Pages serves docs/, which also contains the project's design notes.
// Publish a successful build first, then prune only files we generated before.
import { copyFile, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';

const site = new URL('../docs/', import.meta.url);
const build = new URL('../dist/', import.meta.url);
const manifest = new URL('.thang-assets.json', site);
const previous = await readFile(manifest, 'utf8').then(JSON.parse, error => {
  if (error.code === 'ENOENT') return [];
  throw error;
});
const assets = (await readdir(new URL('assets/', build))).sort();

await mkdir(new URL('assets/', site), { recursive: true });
for (const file of [...assets.map(name => 'assets/' + name), 'thang.svg', 'card.png', 'render.html', 'index.html']) {
  await copyFile(new URL(file, build), new URL(file, site));
}
for (const name of previous) {
  if (typeof name === 'string' && /^[\w.-]+-[\w-]{8}\.(js|css|woff2?)$/.test(name) && !assets.includes(name)) {
    await rm(new URL('assets/' + name, site), { force: true });
  }
}
await writeFile(manifest, JSON.stringify(assets, null, 2) + '\n');
