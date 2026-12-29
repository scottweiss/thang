import { test, expect, type Page } from '@playwright/test';
import { AxeBuilder } from '@axe-core/playwright';
import { readFile } from 'node:fs/promises';
import type { Engine2Runtime } from '../src/engine2/runtime';
import type { NoteEvent } from '../src/strudel/rack';

declare global {
  interface Window {
    thang: {
      runtime: Engine2Runtime;
      getMasterAnalyser(): AnalyserNode | null;
      onNote(listener: (note: NoteEvent) => void): void;
      nowCycle(): number;
      heardSeconds(): number;
    };
  }
}

const original = '#v=1&m=downtempo&s=138895&k=F&t=82&w=10';

test.beforeEach(async ({ page }) => {
  // Keep playback tests reproducible even with no network or a cold cache.
  await page.route(/^https:/, route => route.abort());
  await page.goto('./' + original);
  await expect(page.locator('#moodName')).toHaveText('Downtempo');
});

async function peak(page: Page) {
  return page.evaluate(() => {
    const node = window.thang.getMasterAnalyser();
    if (!node) return 0;
    const data = new Float32Array(node.fftSize);
    node.getFloatTimeDomainData(data);
    return data.reduce((value, sample) => Math.max(value, Math.abs(sample)), 0);
  });
}

const state = (page: Page) => page.evaluate(() => window.thang.runtime.snapshot());

test('a new session starts fresh while a reload keeps this take and the library persists', async ({ page, context }) => {
  await page.keyboard.press('n');
  const first = (await state(page)).seed;
  await page.locator('#saveBtn').click();
  await page.reload();
  await expect(page.locator('#moodName')).toHaveText('Downtempo');
  expect((await state(page)).seed).toBe(first);
  const next = await context.newPage();
  await next.goto('./');
  await expect(next.locator('#moodName')).toHaveText('Downtempo');
  expect((await state(next)).seed).not.toBe(first);
  await next.locator('#libraryBtn').click();
  await next.locator('.open-take').click();
  expect((await state(next)).seed).toBe(first);
});

test('cancel, restart, paused seeking and stop each use the intended first bar', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.evaluate(() => {
    const rt = window.thang.runtime;
    rt.toggle();
    rt.toggle();
    rt.seek(1, 1);
    rt.toggle();
  });
  await expect.poll(() => peak(page)).toBeGreaterThan(0.002);
  expect(await state(page)).toMatchObject({ playing: true, sectionIndex: 1, phraseIndex: 1 });
  await page.locator('#playBtn').click();
  await page.locator('[data-section="2"]').click();
  await page.locator('#nextBtn').click();
  expect(await state(page)).toMatchObject({ status: 'paused', sectionIndex: 2, phraseIndex: 1, phrasePosition: 0 });
  await page.locator('#playBtn').click();
  await expect.poll(async () => (await state(page)).phrasePosition).toBeGreaterThan(0.04);
  await expect.poll(() => peak(page)).toBeGreaterThan(0.002);
  await page.evaluate(() => window.thang.runtime.stop());
  expect(await state(page)).toMatchObject({ status: 'ready', sectionIndex: 0, phraseIndex: 0, phrasePosition: 0, elapsed: 0 });
  await page.locator('#playBtn').click();
  await expect.poll(async () => (await state(page)).phrasePosition).toBeGreaterThan(0.02);
  expect(await state(page)).toMatchObject({ status: 'playing', sectionIndex: 0, phraseIndex: 0 });
  expect(errors).toEqual([]);
});

test('foreground recovery respects Pause and a closed audio device can be retried', async ({ page }) => {
  await page.locator('#playBtn').click();
  await expect.poll(() => peak(page)).toBeGreaterThan(0.002);
  const device = () => page.evaluate(() => window.thang.getMasterAnalyser()?.context.state);
  const foreground = () => page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await page.evaluate(() => (window.thang.getMasterAnalyser()!.context as AudioContext).suspend());
  await foreground();
  await expect.poll(device).toBe('running');
  await page.locator('#playBtn').click();
  await expect.poll(device).toBe('suspended');
  await foreground();
  expect(await device()).toBe('suspended');
  await page.evaluate(() => (window.thang.getMasterAnalyser()!.context as AudioContext).close());
  await expect(page.locator('#playbackIssue')).toContainText('retry');
  await page.locator('#playBtn').click();
  await expect.poll(device).toBe('running');
  await expect.poll(() => peak(page)).toBeGreaterThan(0.002);
  await expect.poll(async () => (await state(page)).phrasePosition).toBeGreaterThan(0.02);
});

test('first keypress plays the selected mood, even if sample hosts are offline', async ({ page }) => {
  await page.getByRole('button', { name: 'Waltz', exact: true }).click();
  await page.keyboard.press('Space');
  await expect(page.locator('#playBtn')).toHaveAccessibleName(/Pause/);
  expect((await state(page)).mood).toBe('avril');
  await expect.poll(() => peak(page)).toBeGreaterThan(0.003);
  await expect(page.locator('#playbackIssue')).toContainText('Synths');
  await page.locator('#muteBtn').click();
  await expect.poll(() => peak(page)).toBeLessThan(0.0001);
  await page.locator('#muteBtn').click();
  await expect.poll(() => peak(page)).toBeGreaterThan(0.001);
  await page.locator('#playBtn').click();
  await expect(page.locator('#playBtn')).toHaveAccessibleName(/Play/);
  await expect.poll(() => page.evaluate(() => window.thang.getMasterAnalyser()?.context.state)).toBe('suspended');
  const paused = await state(page);
  await page.waitForTimeout(230);
  expect((await state(page)).elapsed).toBe(paused.elapsed);
  await page.keyboard.press('Space');
  await expect.poll(async () => (await state(page)).elapsed).toBeGreaterThan(paused.elapsed);
  await expect.poll(() => peak(page)).toBeGreaterThan(0.001);
});

test('a live groove hands off to new music and preserves the mix', async ({ page }) => {
  await page.goto('./#v=1&m=dnb&s=1234&k=F&t=200&w=7&bass=77&p_pulse=LinnDrum');
  const before = await page.evaluate(() => window.thang.runtime.sections()[1].phrases);
  await page.getByRole('button', { name: 'Jump to Groove' }).click();
  for (let n = 0; n < 3; n++) await page.locator('#nextBtn').click();
  await page.locator('#playBtn').click();
  await expect.poll(() => peak(page)).toBeGreaterThan(0.002);
  await expect.poll(async () => (await state(page)).generation, { timeout: 15000 }).toBe(1);
  const after = await state(page);
  expect(after.sectionType).toBe('build');
  expect(after.key.root).toBe('F');
  expect(after.playing).toBe(true);
  expect(await page.evaluate(() => window.thang.runtime.sections()[1].phrases)).not.toEqual(before);
  expect(await page.evaluate(() => window.thang.runtime.take())).toMatchObject({
    mix: { levels: { bass: 77 } }, patches: { pulse: 'LinnDrum' }, tempo: 200, swing: 0.07,
  });
  await expect.poll(() => peak(page)).toBeGreaterThan(0.002);
  await expect(page.locator('#mode')).toHaveText(/Endless/);
  await page.locator('#prevBtn').click();
  expect(await state(page)).toMatchObject({ generation: 0, sectionType: 'groove', phraseIndex: 3, playing: true });
  await page.locator('#nextBtn').click();
  expect(await state(page)).toMatchObject({ generation: 1, sectionType: 'build', phraseIndex: 0, playing: true });
  await page.keyboard.press('l');
  await expect(page.locator('#mode')).toHaveText(/Looping build/);
  for (let n = 0; n < 2; n++) await page.keyboard.press('c');
  expect((await state(page)).sectionType).toBe('build');
  await page.keyboard.press('l');
  await page.keyboard.press('s');
  expect((await state(page)).sectionType).toBe('peak');
});

test('mixer, tuning, library, undo and reload preserve the same take', async ({ page }) => {
  await page.keyboard.press('w');
  await expect(page.locator('#moodName')).toHaveText('Drum & Bass');
  await page.getByRole('tab', { name: 'Mixer' }).click();
  await page.getByLabel('Drums instrument').selectOption('AkaiMPC60');
  await page.getByLabel('Lead instrument').selectOption('cello');
  await page.getByLabel('Bass level').press('ArrowLeft');
  await page.getByRole('button', { name: 'Solo Drums' }).click();
  await page.getByRole('button', { name: /Hear Drums/ }).click();
  expect((await state(page)).sectionType).toBe('build');
  await page.getByRole('button', { name: 'Solo Drums' }).click();
  await page.getByRole('button', { name: 'Mute Pad', exact: true }).or(page.getByRole('button', { name: 'Mute Chords', exact: true })).first().click();
  await page.locator('#tempoBtn').click();
  await page.locator('#bpm').press('End');
  await page.locator('#swing').press('End');
  await page.locator('#root').selectOption('C#');
  await page.locator('#done').click();
  await expect(page.locator('#keyDisplay')).toContainText('C♯');
  const saved = await page.evaluate(() => window.thang.runtime.take());
  expect(saved).toMatchObject({ mix: { levels: { bass: 99 } }, tempo: 200, swing: 0.35,
    patches: { pulse: 'AkaiMPC60', lead: 'cello' } });
  await page.locator('#saveBtn').click();
  await page.locator('#libraryBtn').click();
  await page.getByRole('button', { name: 'Rename take' }).click();
  const name = 'Night train <demo>';
  await page.getByLabel('Name', { exact: true }).fill(name);
  await page.locator('#rename').getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.locator('.open-take strong')).toHaveText(name);
  await page.keyboard.press('Escape');
  await page.locator('#newBtn').click();
  expect((await state(page)).seed).not.toBe(saved.seed);
  await page.getByRole('button', { name: 'Undo' }).click();
  expect(await page.evaluate(() => window.thang.runtime.take())).toEqual(saved);
  await page.keyboard.press('1');
  await page.locator('#libraryBtn').click();
  await page.locator('.open-take').click();
  await page.reload();
  await expect(page.locator('#saveBtn')).toHaveAttribute('aria-pressed', 'true');
  expect(await page.evaluate(() => window.thang.runtime.take())).toEqual(saved);
  await page.locator('#libraryBtn').click();
  await page.getByRole('button', { name: 'Remove take' }).click();
  await expect(page.locator('#saveBtn')).toHaveAttribute('aria-pressed', 'false');
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.locator('#saveBtn')).toHaveAttribute('aria-pressed', 'true');
});

test('a solo for a missing role cannot silence an entire linked take', async ({ page }) => {
  await page.goto('./#v=1&m=ambient&s=4&k=C&t=70&w=0&solo=pulse');
  await expect(page.locator('#moodName')).toHaveText('Ambient');
  expect(await page.evaluate(() => window.thang.runtime.take().mix.solo)).toBeUndefined();
  await page.locator('#playBtn').click();
  await expect.poll(() => peak(page)).toBeGreaterThan(0.001);
});

test('a saved solo resting in the intro offers a cue and a fully muted mix can be restored', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  const link = './#v=1&m=disco&s=19&k=C&t=175&w=0&solo=lead';
  await page.goto(link);
  const cue = page.locator('#mixCue');
  await expect(cue).toContainText('Intro is silent in this mix.');
  await cue.getByRole('button', { name: /Hear Lead in Peak/ }).click();
  await expect(cue).toBeHidden();
  expect((await state(page)).sectionType).toBe('peak');
  expect(await page.evaluate(() => window.thang.runtime.take().mix.solo)).toBe('lead');
  await page.locator('[data-section="3"]').click();
  await expect(cue.getByRole('button')).toContainText('Hear Lead in Groove');
  await page.goto(link + '&lead=0');
  await expect(cue).toContainText('All parts are silent.');
  await cue.getByRole('button', { name: /Open mixer/ }).click();
  await expect(page.getByRole('tab', { name: 'Mixer' })).toBeFocused();
  await page.locator('[data-action="reset"]').click();
  await expect(cue).toBeHidden();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test('a silent section reports the mixer issue and solo synth renders need no samples', async ({ page }) => {
  const remote: string[] = [];
  page.on('request', request => { if (request.url().startsWith('https:')) remote.push(request.url()); });
  await page.goto('./#v=1&m=downtempo&s=19&k=C&t=175&w=0&solo=lead');
  await page.locator('#exportBtn').click();
  await page.locator('#length').selectOption('phrase');
  await page.locator('#download').click();
  await expect(page.locator('#renderStatus')).toContainText(/unmute/i);
  await page.keyboard.press('Escape');
  await page.getByRole('tab', { name: 'Mixer' }).click();
  await page.getByRole('button', { name: 'Solo Bass' }).click();
  await page.locator('#exportBtn').click();
  await page.locator('#length').selectOption('phrase');
  const file = page.waitForEvent('download', { timeout: 25000 });
  await page.locator('#download').click();
  await file;
  await expect(page.locator('#renderStatus')).toContainText('File ready');
  expect(remote).toHaveLength(0);
});

test('can cancel a render, download actual multitrack MIDI and an exact length PCM loop', async ({ page }) => {
  await page.goto('./#v=1&m=avril&s=1&k=C&t=150&w=0');
  await page.locator('#playBtn').click();
  await expect.poll(() => peak(page)).toBeGreaterThan(0.002);
  await page.locator('#exportBtn').click();
  await page.locator('#download').click();
  await page.keyboard.press('Escape');
  await expect(page.locator('iframe')).toHaveCount(0);
  await page.locator('#exportBtn').click();
  for (const format of ['midi', 'wav']) {
    if (format === 'wav') await page.locator('#length').selectOption('phrase');
    await page.locator(`#formats input[value="${format}"]`).check();
    const file = page.waitForEvent('download', { timeout: 25000 });
    await page.locator('#download').click();
    const download = await file;
    expect(download.suggestedFilename()).toMatch(/^thang-waltz-150bpm-/);
    const data = await readFile(await download.path());
    if (format === 'midi') {
      expect(data.toString('ascii', 0, 4)).toBe('MThd');
      expect(data.includes('Waltz')).toBe(true);
      expect(data.readUInt16BE(8)).toBe(1);
      expect(data.readUInt16BE(10)).toBeGreaterThanOrEqual(4);
      expect(data.includes('Bass')).toBe(true);
      expect(data.includes('Lead')).toBe(true);
    } else {
      expect(data.toString('ascii', 0, 4)).toBe('RIFF');
      expect(data.readUInt16LE(22)).toBe(2);
      expect(data.readUInt32LE(24)).toBe(44100);
      expect(data.length).toBe(44 + 4 * 44100 * 16 * 60 / 150);
      expect(data.subarray(44).some(x => x !== 0)).toBe(true);
    }
    await expect(page.locator('iframe')).toHaveCount(0);
    expect((await state(page)).playing).toBe(true);
  }
});

test('live WAV freezes at Export and uses the actual mix before the monitor volume', async ({ page }) => {
  await page.locator('#exportBtn').click();
  await expect(page.locator('option[value=recent]')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await page.locator('#muteBtn').click();
  await page.locator('#playBtn').click();
  await expect.poll(async () => (await state(page)).elapsed).toBeGreaterThan(1.4);
  await expect.poll(() => peak(page)).toBeLessThan(0.0001);
  await page.locator('#exportBtn').click();
  const range = page.locator('#length');
  const midi = page.locator('#formats input[value=midi]');
  await midi.check();
  await range.selectOption('recent');
  await expect(midi).toBeDisabled();
  await expect(page.locator('#formatHelp')).toContainText('live changes');
  const getWav = async () => {
    const file = page.waitForEvent('download');
    await page.locator('#download').click();
    const download = await file;
    expect(download.suggestedFilename()).toMatch(/^thang-live-.*\.wav$/);
    return readFile(await download.path());
  };
  const first = await getWav();
  const rate = await page.evaluate(() => window.thang.getMasterAnalyser()!.context.sampleRate);
  expect(first.readUInt32LE(24)).toBe(rate);
  expect(first.readUInt32LE(44)).toBe(0);
  expect(first.readUInt32LE(first.length - 4)).toBe(0);
  expect(first.subarray(44).some(x => x !== 0)).toBe(true);
  await page.waitForTimeout(300);
  expect((await getWav()).equals(first)).toBe(true);
  await range.selectOption('all');
  await expect(midi).toBeChecked();
  await page.keyboard.press('Escape');
  await page.locator('#playBtn').click();
  await page.locator('#exportBtn').click();
  await range.selectOption('recent');
  expect((await getWav()).length).toBeGreaterThan(first.length);
});

test('an unavailable live capture worklet leaves playback and score export usable', async ({ page }) => {
  await page.addInitScript(() => {
    const add = Worklet.prototype.addModule;
    Worklet.prototype.addModule = function (url, options) {
      if (String(url).includes('recent.worklet')) return Promise.reject(new Error('Worklet unavailable'));
      return add.call(this, url, options);
    };
  });
  await page.reload();
  await page.locator('#playBtn').click();
  await expect.poll(() => peak(page)).toBeGreaterThan(0.002);
  await page.locator('#exportBtn').click();
  await expect(page.locator('option[value=recent]')).toHaveCount(0);
  await expect(page.locator('#download')).toBeEnabled();
  await expect(page.locator('#formats input[value=midi]')).toBeEnabled();
});

for (const width of [1280, 390, 320]) {
  test(`player, editor and dialogs are accessible at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 320 ? 568 : 800 });
    await page.getByRole('tab', { name: 'Moods' }).click();
    await expect(page.locator('[data-mood].mood-btn')).toHaveCount(12);
    for (const stage of ['moods', 'mixTab', 'scoreTab', 'hookTab', 'inventBtn', 'keyBtn', 'exportBtn', 'expandBtn']) {
      if (stage !== 'moods') await page.locator('#' + stage).click();
      const size = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(size).toBeLessThanOrEqual(width);
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map(v => [v.id, v.nodes.map(n => n.target)])).toEqual([]);
      if (stage === 'expandBtn') await page.locator('#expandBtn').click();
      if (stage === 'keyBtn' || stage === 'exportBtn') await page.keyboard.press('Escape');
    }
  });
}

test('endless playback still advances when page timers and animation are throttled', async ({ page }) => {
  const late: string[] = [];
  page.on('console', message => {
    if (message.text().includes('skip query: too late')) late.push(message.text());
  });
  await page.addInitScript(() => {
    // Simulate the background-tab restrictions that affect ordinary JS
    // timers, without requiring the headless browser to expose native tabs.
    const interval = window.setInterval.bind(window);
    Object.defineProperty(window, 'setInterval', {
      value: (fn: TimerHandler, delay = 0, ...args: unknown[]) => interval(fn, Math.max(1000, delay), ...args),
    });
    Object.defineProperty(document, 'hidden', { get: () => true });
  });
  await page.goto('./?throttled#v=1&m=trance&s=813&k=D&t=200&w=0');
  expect(await page.evaluate(() => document.hidden)).toBe(true);
  await page.evaluate(() => window.thang.runtime.seek(4, 3));
  await page.locator('#playBtn').click();
  await expect.poll(async () => (await state(page)).generation, { timeout: 16000 }).toBe(1);
  await expect.poll(() => peak(page)).toBeGreaterThan(0.002);
  expect(late).toHaveLength(0);
});

test('the score cues four bars, varies only those bars and restores undo and saved edits', async ({ page }) => {
  await page.locator('#chordBtn').click();
  await expect(page.getByRole('tab', { name: 'Score' })).toHaveAttribute('aria-selected', 'true');
  const selected = page.locator('#phrase-2-1');
  const original = await selected.innerText();
  const neighbor = await page.locator('#phrase-2-0').innerText();
  await selected.click();
  expect(await state(page)).toMatchObject({ sectionIndex: 2, phraseIndex: 1 });
  await expect(selected).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Vary phrase' }).click();
  expect(await selected.innerText()).not.toEqual(original);
  expect(await page.locator('#phrase-2-0').innerText()).toBe(neighbor);
  await page.getByRole('button', { name: 'Undo' }).click();
  expect(await selected.innerText()).toEqual(original);
  await page.keyboard.press('r');
  const replacement = await selected.innerText();
  await page.keyboard.press('b');
  await page.keyboard.press('n');
  await page.locator('#libraryBtn').click();
  await page.locator('.open-take').click();
  expect(await selected.innerText()).toEqual(replacement);
  await expect(selected).toHaveClass(/edited/);
  await page.locator('[data-section="4"]').click();
  await page.keyboard.press('s');
  await expect(page.locator('.score-footer')).toContainText('Pass 2');
  await expect(page.locator('.phrase.edited')).toHaveCount(0);
});

test('keyboard navigation and rapid changes do not steal the transport', async ({ page }) => {
  await page.keyboard.press('Tab');
  await page.keyboard.press('Space');
  await expect(page.locator('#modalTitle')).toHaveText('How to play');
  await expect(page.locator('#modalContent')).toContainText('Keyboard shortcuts');
  await page.keyboard.press('Escape');
  await page.locator('#moodTab').focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#mixTab')).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#scoreTab')).toBeFocused();
  await page.keyboard.press('Home');
  await expect(page.locator('#moodTab')).toBeFocused();
  await page.keyboard.press('2');
  await page.locator('#playBtn').click();
  await page.keyboard.press('4');
  await page.keyboard.press('w');
  await page.keyboard.press('7');
  await expect.poll(async () => (await state(page)).playing).toBe(true);
  expect((await state(page)).mood).toBe('avril');
  await expect.poll(() => peak(page)).toBeGreaterThan(0.002);
  await page.keyboard.press('f');
  await page.locator('#volume').focus();
  await page.keyboard.press('Escape');
  await expect(page.locator('#exportBtn')).toBeVisible();
});
