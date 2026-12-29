import { test, expect, type Page } from '@playwright/test';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseMidi } from 'midi-file';
import type { TuneNote } from '../src/engine2/types';
import { hum } from '../src/listen/hum';
import { Engine2 } from '../src/engine2/engine';

/** Phrases in each section of the opening mood. */
const form = new Engine2('lofi').getPiece().sections.map(section => section.phrases.length);

/** Two bars of a well-known tune in G, sung a quarter tone sharp by a voice
 * with vibrato and unsteady timing, as a file for Chromium's microphone. */
function recording(): string {
  const rate = 48000;
  const sung = hum([59, 59, 60, 62, 62, 60, 59, 57].map((midi, beat) => ({ beat, beats: 1, midi })),
    { rate, bpm: 126, tuning: 0.4, jitter: 0.018, wander: 0.12, seed: 8 });
  const lead = rate * 0.6;
  const wav = Buffer.alloc(44 + (lead + sung.length + rate * 8) * 2);
  wav.write('RIFF', 0);
  wav.writeUInt32LE(wav.length - 8, 4);
  wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(rate, 24);
  wav.writeUInt32LE(rate * 2, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write('data', 36);
  wav.writeUInt32LE(wav.length - 44, 40);
  sung.forEach((value, i) => wav.writeInt16LE(Math.round(Math.max(-1, Math.min(1, value)) * 32767), 44 + (lead + i) * 2));
  const path = join(mkdtempSync(join(tmpdir(), 'thang-')), 'hum.wav');
  writeFileSync(path, wav);
  return path;
}

test.use({
  permissions: ['microphone'],
  launchOptions: {
    args: ['--mute-audio', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream',
      `--use-file-for-fake-audio-capture=${recording()}%noloop`],
  },
});

test.beforeEach(async ({ page }) => {
  await page.route(/^https:/, route => route.abort());
  await page.goto('./#v=1&m=lofi&s=4137&k=C&t=90&w=0');
  await page.getByRole('tab', { name: 'Hook' }).click();
});

const state = (page: Page) => page.evaluate(() => window.thang.runtime.snapshot());
const hook = (page: Page) => page.evaluate(() => window.thang.runtime.hook());
const notes = async (page: Page) => (await hook(page))?.map(n => [n.at, n.len, n.step]);

/** The middle of a cell on the roll. */
async function cell(page: Page, at: number, step: number, nudge = 0.5): Promise<[number, number]> {
  const box = (await page.locator('#roll').boundingBox())!;
  return [box.x + (at + nudge) * box.width / 32, box.y + (10 - step + 0.5) * box.height / 14];
}

async function drag(page: Page, from: [number, number], to: [number, number]) {
  await page.mouse.move(...from);
  await page.mouse.down();
  await page.mouse.move(...to, { steps: 6 });
  await page.mouse.up();
}

test('a hum becomes the hook in its own key, and the band enters with it at Peak', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.getByRole('button', { name: 'Hum a tune' }).click();
  await expect(page.locator('#hookStatus')).toContainText('Listening');
  await expect.poll(() => hook(page), { timeout: 14000 }).toBeTruthy();
  expect(await notes(page)).toEqual([2, 2, 3, 4, 4, 3, 2, 1].map((step, i) => [i * 4, 4, step]));
  await expect(page.locator('#playBtn')).toHaveAccessibleName(/Pause/);
  expect(await state(page)).toMatchObject({ sectionType: 'peak', phraseIndex: 0, key: { root: 'G' } });
  await expect(page.locator('#keyDisplay')).toContainText('G');
  await expect(page.locator('.move')).toHaveCount(form.reduce((sum, phrases) => sum + phrases));
  await expect(page.locator('.move[aria-pressed=true]')).toContainText('Your tune');
  // The microphone closes with the take.
  await page.getByRole('button', { name: 'Undo' }).click();
  expect(await hook(page)).toBeUndefined();
  expect((await state(page)).key.root).toBe('C');
  expect(errors).toEqual([]);
});

test('cancelling a hum closes the microphone and Play takes over from it', async ({ page }) => {
  await page.evaluate(() => {
    const open = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getUserMedia = async request => {
      const stream = await open(request);
      (window as unknown as { tracks: MediaStreamTrack[] }).tracks = stream.getTracks();
      return stream;
    };
  });
  const live = () => page.evaluate(() => (window as unknown as { tracks: MediaStreamTrack[] }).tracks.map(t => t.readyState));
  await page.locator('#humBtn').click();
  await expect(page.locator('#hookStatus')).toContainText('Listening');
  expect((await state(page)).status).toBe('listening');
  await expect(page.getByRole('button', { name: 'Done' })).toBeVisible();
  expect(await live()).toEqual(['live']);
  await page.keyboard.press('Escape');
  expect(await live()).toEqual(['ended']);
  expect((await state(page)).status).toBe('ready');
  await page.locator('#humBtn').click();
  await expect(page.locator('#hookStatus')).toContainText('Listening');
  await page.locator('#playBtn').click();
  await expect.poll(live).toEqual(['ended']);
  await expect.poll(async () => (await state(page)).status).toBe('playing');
  await expect(page.getByRole('button', { name: 'Hum a tune' })).toBeVisible();
  // Play can also win the race against a microphone that is still opening.
  await page.evaluate(() => {
    document.getElementById('humBtn')!.click();
    document.getElementById('playBtn')!.click();
  });
  await expect.poll(async () => (await state(page)).status).toBe('playing');
  await expect(page.getByRole('button', { name: 'Hum a tune' })).toBeVisible();
  await expect.poll(live).toEqual(['ended']);
  await page.locator('#humBtn').click();
  await expect(page.locator('#hookStatus')).toContainText('Listening');
  await page.getByRole('tab', { name: 'Moods' }).click();
  expect(await live()).toEqual(['ended']);
  expect(await hook(page)).toBeUndefined();
});

test('one button next to Play listens to a hum from anywhere', async ({ page }) => {
  const now = page.locator('#humNow');
  await page.getByRole('tab', { name: 'Mixer' }).click();
  await now.click();
  await expect(page.getByRole('tab', { name: 'Hook' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#hookStatus')).toContainText('Listening');
  await expect(now).toHaveAccessibleName('Stop');
  await now.click();
  await expect(now).toHaveAccessibleName('Hum');
  expect((await state(page)).status).toBe('ready');
  // And one key. With the keys of the tune open, H is a note until someone hums.
  await page.getByRole('tab', { name: 'Moods' }).click();
  await page.keyboard.down('h');
  await expect(page.locator('#hookStatus')).toContainText('Listening');
  // Held down, it repeats.
  await page.keyboard.down('h');
  await expect(now).toHaveAccessibleName('Stop');
  await page.keyboard.up('h');
  await page.keyboard.press('h');
  await expect(now).toHaveAccessibleName('Hum');
  await page.keyboard.press('h');
  await expect.poll(async () => (await state(page)).status).toBe('ready');
});

test('a blocked microphone explains itself and leaves the player usable', async ({ page }) => {
  await page.evaluate(() => {
    navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('no', 'NotAllowedError'));
  });
  await page.locator('#humBtn').click();
  await expect(page.locator('#hookStatus')).toContainText('microphone is blocked');
  expect((await state(page)).status).toBe('ready');
  await page.locator('#playBtn').click();
  await expect.poll(async () => (await state(page)).phrasePosition).toBeGreaterThan(0.02);
});

test('the roll draws, moves, stretches and deletes notes, and undoes each step', async ({ page }) => {
  await page.locator('#roll').scrollIntoViewIfNeeded();
  await page.mouse.click(...await cell(page, 0, 0));
  expect(await notes(page)).toEqual([[0, 2, 0]]);
  await drag(page, await cell(page, 4, 2), await cell(page, 9, 2));
  expect(await notes(page)).toEqual([[0, 2, 0], [4, 6, 2]]);
  await drag(page, await cell(page, 5, 2), await cell(page, 13, 6));
  expect(await notes(page)).toEqual([[0, 2, 0], [12, 6, 6]]);
  await drag(page, await cell(page, 17, 6, 0.9), await cell(page, 20, 6));
  expect(await notes(page)).toEqual([[0, 2, 0], [12, 9, 6]]);
  await page.mouse.click(...await cell(page, 14, 6));
  expect(await notes(page)).toEqual([[0, 2, 0]]);
  for (const expected of [[[0, 2, 0], [12, 9, 6]], [[0, 2, 0], [12, 6, 6]], [[0, 2, 0], [4, 6, 2]]]) {
    await page.locator('#hookPanel').press('ControlOrMeta+z');
    expect(await notes(page)).toEqual(expected);
  }
  // The keyboard cursor picks up on the row the pointer touched last.
  const roll = page.locator('#roll');
  await roll.focus();
  for (const key of ['Home', 'ArrowRight', 'ArrowRight', 'Enter', 'Shift+ArrowUp']) await roll.press(key);
  expect((await notes(page))![1]).toEqual([2, 2, 7]);
  await expect(roll.locator('[aria-live]')).toContainText('Bar 1, beat 1 and a half, C, note of 2 sixteenths');
  await roll.press('Delete');
  expect(await notes(page)).toEqual([[0, 2, 0], [4, 6, 2]]);
  await page.getByRole('button', { name: 'Clear' }).click();
  expect(await hook(page)).toBeUndefined();
  await expect(page.locator('#rollEmpty')).toBeVisible();
});

test('steps are taken back one by one, from band to band', async ({ page }) => {
  const undo = () => page.keyboard.press('ControlOrMeta+z');
  const take = () => page.evaluate(() => window.thang.runtime.take());
  const first = await take();
  await page.keyboard.press('n');
  const states = [await take()];
  for (const step of ['draw', 'r', 'r', 'draw']) {
    if (step === 'draw') await page.mouse.click(...await cell(page, states.length * 4, 2));
    else await page.keyboard.press(step);
    states.push(await take());
    expect(states[states.length - 1]).not.toEqual(states[states.length - 2]);
  }
  while (states.length > 1) {
    states.pop();
    await undo();
    expect(await take()).toEqual(states[states.length - 1]);
    await expect(page.locator('#news')).toHaveText('Taken back');
  }
  await undo();
  expect(await take()).toEqual(first);

  // A message takes back its own step, with everything that was built on it.
  await page.locator('#inventBtn').click();
  await page.mouse.click(...await cell(page, 30, 9));
  await page.locator('#toast').getByRole('button', { name: 'Undo' }).click();
  expect(await hook(page)).toBeUndefined();
  // Nothing is left of what was drawn on top.
  const { seed } = await take();
  await undo();
  expect((await take()).seed).not.toBe(seed);
});

test('every step can be taken back, whatever came in between', async ({ page }) => {
  const undo = () => page.keyboard.press('ControlOrMeta+z');
  await page.keyboard.press('b');
  for (const at of [0, 8, 16]) await page.mouse.click(...await cell(page, at, 2));
  expect(await notes(page)).toHaveLength(3);
  // Another step, taken back, does not use up the ones before it.
  await page.keyboard.press('r');
  await undo();
  expect(await notes(page)).toHaveLength(3);
  await undo();
  expect(await notes(page)).toHaveLength(2);
  await page.getByRole('tab', { name: 'Moods' }).click();
  await undo();
  expect(await notes(page)).toHaveLength(1);
  await page.getByRole('tab', { name: 'Hook' }).click();

  // The button in a message means what the message says.
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('thang.library.v1') ?? '[]').length);
  expect(await saved()).toBe(1);
  await page.locator('#libraryBtn').click();
  await page.getByRole('button', { name: 'Remove take' }).click();
  expect(await saved()).toBe(0);
  await page.mouse.click(...await cell(page, 24, 4));
  await page.locator('#toast').getByRole('button', { name: 'Undo' }).click();
  expect(await saved()).toBe(1);
  expect(await notes(page)).toHaveLength(2);
  await undo();
  expect(await notes(page)).toHaveLength(1);
  expect(await saved()).toBe(1);
});

test('nobody who goes by keyboard gets lost in Hook', async ({ page }) => {
  await page.locator('#inventBtn').click();
  const phrase = page.locator('#hookMap button').nth(3), grid = page.locator('#roll');
  // Without a hook there is no map, and nothing to clear.
  await page.locator('#clearHook').focus();
  await page.keyboard.press('Enter');
  await expect(phrase).toBeHidden();
  await expect(grid).toBeFocused();
  await page.locator('#toast').getByRole('button', { name: 'Undo' }).press('Enter');
  await expect(phrase).toBeVisible();
  await expect(grid).toBeFocused();
  await phrase.focus();
  await page.keyboard.press('ControlOrMeta+z');
  await expect(phrase).toBeHidden();
  await expect(grid).toBeFocused();
  // Another take draws a new map.
  await page.locator('#inventBtn').click();
  await phrase.focus();
  await page.keyboard.press('n');
  await expect(phrase).toBeFocused();
});

test('letters play notes only while Hook is open, and two bars can be caught from the running band', async ({ page }) => {
  await page.locator('#playBtn').click();
  await expect.poll(async () => (await state(page)).phrasePosition).toBeGreaterThan(0.05);
  await page.locator('#recordBtn').click();
  await expect(page.locator('#hookStatus')).toContainText('Play along');
  await page.evaluate(async () => {
    const position = () => window.thang.nowCycle() - window.thang.runtime.phraseStart();
    const bar = Math.ceil(position() + 0.1);
    const until = (at: number) => new Promise<void>(resolve => {
      const check = () => { if (position() >= bar + at / 16) resolve(); else setTimeout(check, 2); };
      check();
    });
    const send = (type: string, code: string) => document.body.dispatchEvent(new KeyboardEvent(type, { code, key: code, bubbles: true }));
    for (const [at, len, code] of [[0, 4, 'KeyA'], [4, 4, 'KeyD'], [8, 8, 'KeyG'], [16, 4, 'KeyF'], [20, 8, 'KeyS']] as const) {
      await until(at + 0.1);
      send('keydown', code);
      await until(at + len - 0.3);
      send('keyup', code);
    }
  });
  await expect.poll(() => hook(page)).toBeTruthy();
  const caught = (await hook(page)) as TuneNote[];
  expect(caught.map(n => n.step)).toEqual([0, 2, 4, 3, 1]);
  caught.forEach((n, i) => expect(Math.abs(n.at - [0, 4, 8, 16, 20][i])).toBeLessThanOrEqual(1));
  expect((await state(page))).toMatchObject({ playing: true, sectionType: 'peak' });
  // F plays a note here. Elsewhere it opens the immersive view.
  await page.keyboard.press('f');
  await expect(page.locator('body')).not.toHaveClass(/immersive/);
  await page.keyboard.press('t');
  await expect(page.locator('#moodSelector')).toBeVisible();
  await page.keyboard.press('f');
  await expect(page.locator('body')).toHaveClass(/immersive/);
});

test('free playing opens the device, ends by itself and starts the band', async ({ page }) => {
  await page.locator('#recordBtn').click();
  await expect(page.locator('#hookStatus')).toContainText('any speed');
  await expect.poll(async () => (await state(page)).status).toBe('listening');
  const send = (type: string, keys: string) => page.evaluate(([type, keys]) => {
    for (const key of keys) document.body.dispatchEvent(new KeyboardEvent(type, { code: 'Key' + key, key, bubbles: true }));
  }, [type, keys]);
  // Of two keys that go down together, the later one counts.
  for (const [keys, time] of [['A', 330], ['S', 330], ['FD', 660], ['A', 330], ['D', 330], ['G', 660]] as const) {
    await send('keydown', keys);
    await page.waitForTimeout(time - 40);
    await send('keyup', keys);
    await page.waitForTimeout(25);
  }
  await expect.poll(() => hook(page)).toBeTruthy();
  expect((await hook(page))!.map(n => n.step)).toEqual([0, 1, 2, 0, 2, 4]);
  await expect.poll(async () => (await state(page)).playing).toBe(true);
});

test('the hook follows the listener to other bands, new takes, reloads and the library', async ({ page }) => {
  await page.getByRole('button', { name: 'Suggest a hook' }).click();
  const mine = await hook(page);
  expect(mine!.length).toBeGreaterThan(3);
  await page.locator('#saveBtn').click();
  await page.keyboard.press('2');
  await expect(page.locator('#moodName')).toHaveText('Trance');
  expect(await hook(page)).toEqual(mine);
  await page.keyboard.press('n');
  expect(await hook(page)).toEqual(mine);
  await page.reload();
  expect(await hook(page)).toEqual(mine);
  await page.getByRole('tab', { name: 'Hook' }).click();
  await page.getByRole('button', { name: 'Clear' }).click();
  await page.locator('#libraryBtn').click();
  await expect(page.locator('.saved-hook')).toBeVisible();
  await page.locator('.open-take').click();
  expect(await hook(page)).toEqual(mine);
  await page.locator('.move').nth(form[0] + form[1] + 1).click();
  expect(await state(page)).toMatchObject({ sectionIndex: 2, phraseIndex: 1 });
});

test('jumps stay on the beat, and the band plays on at zero volume', async ({ page }) => {
  await page.locator('#playBtn').click();
  await expect.poll(async () => (await state(page)).phrasePosition).toBeGreaterThan(0.2);
  const offsets = await page.evaluate(async () => {
    const { runtime } = window.thang;
    const moves = [() => runtime.skipSection(), () => runtime.skipPhrase(), () => runtime.previousPhrase(),
      () => runtime.setRoot('F'), () => void runtime.varyPhrase(), () => runtime.seek(3)];
    const result: number[] = [];
    for (const move of moves) {
      const before = runtime.phraseStart();
      move();
      result.push((runtime.phraseStart() - before) * 4);
      await new Promise(resolve => setTimeout(resolve, 610 + result.length * 37));
    }
    return result;
  });
  for (const beats of offsets) expect(Math.abs(beats - Math.round(beats))).toBeLessThan(0.005);
  await page.locator('#muteBtn').click();
  await expect.poll(() => page.evaluate(() => {
    const node = window.thang.getMasterAnalyser()!;
    const data = new Float32Array(node.fftSize);
    node.getFloatTimeDomainData(data);
    return Math.max(...data.map(Math.abs));
  })).toBeLessThan(0.0001);
  const notes = await page.evaluateHandle(() => {
    const heard: number[] = [];
    window.thang.onNote(note => heard.push(note.time));
    return heard;
  });
  await expect.poll(() => notes.evaluate(heard => heard.length)).toBeGreaterThan(4);
});

test('an exported file contains the tune', async ({ page }) => {
  await page.goto('./#v=1&m=lofi&s=4137&k=G&t=160&w=0&h=045445846c47g47k46o45s44');
  await page.evaluate(() => window.thang.runtime.seek(2));
  await page.locator('#exportBtn').click();
  await page.locator('#length').selectOption('phrase');
  await page.locator('#formats input[value=midi]').check();
  const file = page.waitForEvent('download');
  await page.locator('#download').click();
  const midi = parseMidi(await readFile(await (await file).path()));
  const lead = midi.tracks.find(track => track.some(e => e.type === 'trackName' && e.text === 'Lead'))!;
  let tick = 0;
  const played: number[][] = [];
  for (const event of lead) {
    tick += event.deltaTime;
    if (event.type === 'noteOn') played.push([Math.round(tick / midi.header.ticksPerBeat! * 4), event.noteNumber]);
  }
  expect(played.slice(0, 8).map(([at]) => at)).toEqual([0, 4, 8, 12, 16, 20, 24, 28]);
  // Ode to Joy, relative to its first note.
  expect(played.slice(0, 8).map(([, pitch]) => pitch - played[0][1])).toEqual([0, 0, 1, 3, 3, 1, 0, -2]);
});
