import { readFile } from 'node:fs/promises';
import { test, expect, type Page } from '@playwright/test';

const original = '#v=1&m=downtempo&s=138895&k=F&t=82&w=10';

test.beforeEach(async ({ page }) => {
  await page.route(/^https:/, route => route.abort());
  await page.goto('./' + original);
  await expect(page.locator('#moodName')).toHaveText('Downtempo');
});

const state = (page: Page) => page.evaluate(() => window.thang.runtime.snapshot());
const mix = (page: Page) => page.evaluate(() => window.thang.runtime.take().mix);
const member = (page: Page, role: string) => page.locator(`.thang[data-role=${role}]`);
/** What somebody plays by hand, as it sounds. */
const byHand = (page: Page) => page.evaluateHandle(() => {
  const heard: number[] = [];
  window.thang.onNote(note => { if (note.live) heard.push(note.midi); });
  return heard;
});

test('everyone on stage is a control for their own part', async ({ page }) => {
  const drums = member(page, 'pulse'), bass = member(page, 'bass');
  await expect(drums).toHaveAccessibleName('Drums');
  await expect(drums).toHaveAttribute('aria-pressed', 'true');

  await drums.click();
  await expect(drums).toHaveAttribute('aria-pressed', 'false');
  expect((await mix(page)).muted).toEqual(['pulse']);
  await drums.click();
  await expect(drums).toHaveAttribute('aria-pressed', 'true');

  await bass.dblclick();
  expect(await mix(page)).toMatchObject({ solo: 'bass', muted: [] });
  await expect(drums).toHaveAttribute('aria-pressed', 'false');
  await expect(bass).toHaveAttribute('aria-pressed', 'true');
  // Calling someone back ends the solo that kept them quiet.
  await drums.click();
  expect((await mix(page)).solo).toBeFalsy();
  await expect(drums).toHaveAttribute('aria-pressed', 'true');
  await bass.dblclick();
  expect((await mix(page)).solo).toBe('bass');
  await bass.dblclick();
  expect(await mix(page)).toMatchObject({ muted: [] });
  expect((await mix(page)).solo).toBeFalsy();

  await bass.focus();
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowUp');
  expect((await mix(page)).levels.bass).toBe(110);
  await expect(bass).toContainText('110%');

  const box = (await bass.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height - 12);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height + 60, { steps: 6 });
  await page.mouse.up();
  const { levels, muted } = await mix(page);
  expect(levels.bass).toBeLessThan(100);
  // Letting go after a drag is not a click.
  expect(muted).toEqual([]);
});

test('the letters of the name are keys', async ({ page }) => {
  const stage = (await page.locator('#stage').boundingBox())!;
  const heard = () => page.evaluate(() => {
    const node = window.thang.getMasterAnalyser();
    if (!node) return 0;
    const data = new Float32Array(node.fftSize);
    node.getFloatTimeDomainData(data);
    return data.reduce((value, sample) => Math.max(value, Math.abs(sample)), 0);
  });
  await page.mouse.move(stage.x + stage.width * 0.4, stage.y + stage.height - 24);
  await page.mouse.down();
  await expect.poll(heard).toBeGreaterThan(0.001);
  // Slide over to the next letters without letting go.
  await page.mouse.move(stage.x + stage.width * 0.7, stage.y + stage.height - 24, { steps: 12 });
  await expect.poll(heard).toBeGreaterThan(0.001);
  await page.mouse.up();
  await expect.poll(heard).toBeLessThan(0.0005);
  // Nobody pressed Play, and nothing was written down.
  expect(await state(page)).toMatchObject({ playing: false, elapsed: 0 });
  expect(await page.evaluate(() => location.hash)).toBe(original);
});

test('a run across the letters plays every one of them', async ({ page }) => {
  const { x, y, width, height } = (await page.locator('#stage').boundingBox())!;
  const run = await byHand(page);
  await page.mouse.move(x + 60, y + height - 24);
  await page.mouse.down();
  // The first press opens the audio device.
  await expect.poll(() => run.evaluate(heard => heard.length)).toBe(1);
  await page.mouse.move(x + width - 60, y + height - 24, { steps: 90 });
  await page.mouse.up();
  await expect.poll(() => run.evaluate(heard => heard.length)).toBe('Downtempo'.length);
});

test('a finger may run across the letters at a slant, or scroll the page', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  /** Where a finger goes from the first letter, in steps. Returns the letters it plays. */
  const swipe = (across: number, down: number, steps: number) => page.locator('#stage').evaluate(async (stage, [across, down, steps]) => {
    const played: string[] = [];
    const { runtime } = window.thang;
    const { press } = runtime;
    runtime.press = async id => { played.push(id); };
    const box = stage.getBoundingClientRect();
    const send = (type: string, i: number) => stage.dispatchEvent(new PointerEvent(type, {
      bubbles: true, pointerType: 'touch', pointerId: 7, clientX: box.left + 30 + across * i, clientY: box.bottom - 50 + down * i,
    }));
    send('pointerdown', 0);
    for (let i = 1; i <= steps; i++) send('pointermove', i);
    await new Promise(done => setTimeout(done, 200));
    send('pointerup', steps);
    runtime.press = press;
    return played;
  }, [across, down, steps]);
  // The lower line of the letters is TEMPO.
  await expect(page.locator('#stage > svg')).toHaveCount(2);
  expect(await swipe(6, 0.6, 55)).toEqual(['letter4', 'letter5', 'letter6', 'letter7', 'letter8']);
  expect(await swipe(1, -6, 12)).toEqual([]);
  expect(await swipe(0, 0, 1)).toEqual(['letter4']);
});

test.describe('with a finger', () => {
  test.use({ hasTouch: true, viewport: { width: 820, height: 1180 } });

  /** Sent as they happen. Waiting for the page would slow the finger down. */
  async function finger(page: Page) {
    const screen = await page.context().newCDPSession(page);
    return (type: 'touchStart' | 'touchMove' | 'touchEnd', x?: number, y?: number) =>
      screen.send('Input.dispatchTouchEvent', { type, touchPoints: x === undefined ? [] : [{ x, y: y! }] });
  }

  test('a run may slope, and a tap may slip', async ({ page }) => {
    const { x, y, height } = (await page.locator('#stage').boundingBox())!;
    const heard = await byHand(page), touch = await finger(page);
    const count = () => heard.evaluate(notes => notes.length), clear = () => heard.evaluate(notes => { notes.length = 0; });
    // Downhill by twelve degrees
    const path = Array.from({ length: 40 }, (_, i) => [x + 50 + i * 9, y + height - 95 + i * 1.9] as const);
    await page.mouse.move(...path[0]);
    await page.mouse.down();
    await expect.poll(count).toBe(1);
    for (const at of path) await page.mouse.move(...at);
    await page.mouse.up();
    await page.waitForTimeout(100);
    const wanted = await heard.jsonValue();
    expect(wanted.length).toBeGreaterThan(3);
    await clear();
    void touch('touchStart', ...path[0]);
    for (const at of path) {
      await page.waitForTimeout(8);
      void touch('touchMove', ...at);
    }
    await touch('touchEnd');
    await expect.poll(() => heard.jsonValue()).toEqual(wanted);

    await clear();
    void touch('touchStart', path[0][0], path[0][1]);
    await page.waitForTimeout(30);
    void touch('touchMove', path[0][0] + 1, path[0][1] + 6);
    await page.waitForTimeout(50);
    await touch('touchEnd');
    await expect.poll(count).toBe(1);
  });

  test('a run counts while the wall is still changing', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    const heard = await byHand(page), touch = await finger(page);
    const letters = async () => (await page.locator('#stage').boundingBox())!;
    // The first note opens the audio device, and a notice about it comes.
    const first = await letters();
    await page.mouse.move(first.x + 50, first.y + first.height - 60);
    await page.mouse.down();
    await expect(page.locator('#playbackIssue')).toBeVisible();
    await expect.poll(() => heard.evaluate(notes => notes.length)).toBe(1);
    await page.mouse.up();
    const { x, y, height } = await letters();
    const path = Array.from({ length: 40 }, (_, i) => [x + 50 + i * 17, y + height - 40] as const);
    await page.locator('.mood-btn[data-mood=blockhead]').tap();
    await page.waitForTimeout(150);
    void touch('touchStart', ...path[0]);
    for (const at of path) {
      await page.waitForTimeout(8);
      void touch('touchMove', ...at);
    }
    await touch('touchEnd');
    await expect.poll(() => heard.evaluate(notes => notes.length)).toBeGreaterThan(3);
  });

  test('a message can be answered while the controls are away', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const name = page.locator('#bandName'), touch = await finger(page);
    const first = (await name.textContent())!;
    for (const id of ['expandBtn', 'playBtn', 'newBtn']) await page.locator('#' + id).tap();
    await expect(name).not.toHaveText(first);
    await expect(page.locator('body')).toHaveClass(/resting/);
    const undo = (await page.locator('#toast button').boundingBox())!;
    await touch('touchStart', undo.x + undo.width / 2, undo.y + undo.height / 2);
    await page.waitForTimeout(100);
    await touch('touchEnd');
    await expect(name).toHaveText(first);
  });
});

test('a long note is over for the eyes when it is over for the ears', async ({ page }) => {
  type Note = { time: number; duration: number; live: boolean };
  type Heard = { written: Note[] };
  await page.evaluate(() => { location.hash = '#v=1&m=ambient&s=4242&k=C&t=70&w=10'; });
  await expect(page.locator('#moodName')).toHaveText('Ambient');
  await page.evaluate(() => {
    const written: Note[] = [];
    window.thang.onNote(note => written.push(note));
    Object.assign(window, { written });
  });
  /** Seconds until the last of the band's notes that have begun is over. */
  const rest = () => page.evaluate(() => {
    const now = window.thang.heardSeconds();
    const { written } = window as unknown as Heard;
    return Math.max(0, ...written.filter(note => !note.live && note.time <= now).map(note => note.time + note.duration - now));
  });
  await page.locator('#playBtn').click();
  await expect.poll(rest, { timeout: 20_000 }).toBeGreaterThan(3);
  await page.keyboard.press('Space');
  await expect.poll(async () => (await state(page)).playing).toBe(false);
  // A letter sets the clock going again, but not the notes of the band.
  await page.mouse.click(400, (await page.locator('#stage').boundingBox())!.height - 24);
  await page.waitForFunction(() => (window as unknown as Heard).written.some(note => note.live));
  expect(await rest()).toBeLessThan(0.5);
});

test('a message is there to see, also on a small phone', async ({ page }) => {
  await page.addInitScript(() => {
    AudioContext.prototype.resume = () => Promise.reject(new Error('blocked'));
    AudioContext.prototype.createGain = () => { throw new Error('blocked'); };
  });
  for (const [width, height] of [[1280, 720], [390, 664], [667, 375], [320, 568]]) {
    await page.setViewportSize({ width, height });
    await page.reload();
    await expect(page.locator('#moodName')).toHaveText('Downtempo');
    const place = () => page.locator('#playBtn').evaluate(button => Math.round(button.getBoundingClientRect().top + scrollY));
    const before = await place();
    await page.locator('#playBtn').click();
    const issue = page.locator('#playbackIssue');
    await expect(issue).toContainText('retry');
    const covered = () => issue.evaluate(element => {
      const { left, right, top, bottom } = element.getBoundingClientRect();
      return [0.05, 0.5, 0.95].some(k => document.elementFromPoint(left + (right - left) * k, (top + bottom) / 2) !== element);
    });
    await expect.poll(covered, `${width} by ${height}`).toBe(false);
    // The letters make room for it, so that the button to try again stays under the finger.
    expect(await place(), `${width} by ${height}`).toBe(before);
  }
});

test('paused music stays paused, and playing by hand keeps its place', async ({ page }) => {
  const { x, y, width, height } = (await page.locator('#stage').boundingBox())!;
  const device = () => page.evaluate(() => window.thang.getMasterAnalyser()?.context.state);
  await page.evaluate(() => window.thang.runtime.setTempo(200));
  await page.keyboard.press('Space');
  await expect.poll(async () => (await state(page)).phrasePosition).toBeGreaterThan(1);
  await page.keyboard.press('Space');
  await expect.poll(device).toBe('suspended');
  const paused = await state(page);
  // A click on the wall is just a click on the wall.
  await page.mouse.click(x + width / 2, y + 75);
  await page.waitForTimeout(200);
  expect(await device()).toBe('suspended');
  await page.mouse.click(x + width / 2, y + height - 24);
  await expect.poll(device).toBe('running');
  expect(await state(page)).toMatchObject({ playing: false, elapsed: paused.elapsed, phrasePosition: paused.phrasePosition });
  await page.keyboard.press('Space');
  await expect.poll(async () => (await state(page)).elapsed).toBeGreaterThan(paused.elapsed);
  // From the bar line before
  expect(Math.floor((await state(page)).phrasePosition)).toBe(Math.floor(paused.phrasePosition));
});

test('a click counts while the wall is still changing', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const middle = async (selector: string) => {
    const box = (await page.locator(selector).boundingBox())!;
    return [box.x + box.width / 2, box.y + box.height / 2] as const;
  };
  const trance = await middle('[data-mood=trance].mood-btn'), disco = await middle('[data-mood=disco].mood-btn'), play = await middle('#playBtn');
  await page.mouse.click(...trance);
  await page.waitForTimeout(150);
  await page.mouse.click(...disco);
  await expect(page.locator('#moodName')).toHaveText('Disco');
  await page.waitForTimeout(150);
  await page.mouse.click(...play);
  await expect.poll(async () => (await state(page)).status).toBe('playing');
  // A key does not wait for the wall either.
  const { x, y, width, height } = (await page.locator('#stage').boundingBox())!;
  const heard = await byHand(page);
  await page.mouse.click(...trance);
  await page.waitForTimeout(150);
  await page.mouse.click(x + width * 0.1, y + height - 24);
  await expect.poll(() => heard.evaluate(notes => notes.length)).toBe(1);
});

test('the letters can say a name, and a link takes it along', async ({ page }) => {
  await page.evaluate(() => {
    navigator.clipboard.writeText = async text => { document.body.dataset.copied = text; };
  });
  const title = page.locator('#moodName'), toast = page.locator('#toast');
  await page.locator('#exportBtn').click();
  const field = page.getByLabel('Put a name on it');
  await expect(field).toHaveAttribute('placeholder', 'Downtempo');
  await field.fill('Zoë <3 Tom');
  await expect(title).toHaveText('Zoe ♥ Tom');
  await field.fill('🎉');
  await expect(title).toHaveText('Downtempo');
  await expect(page.locator('#wordHelp')).toContainText('A to Z');
  const copy = page.locator('#copy');
  await field.fill('Pia');
  await copy.click();
  await expect(copy).toContainText('Link copied');
  // That was the link without this name. Enter is for the end of a word.
  await field.fill('olga');
  await expect(copy).toContainText('Copy endless playback link');
  await field.press('Enter');
  await expect(copy).toBeFocused();
  await expect(copy).toContainText('Copy endless playback link');
  await copy.click();
  await expect(copy).toContainText('Link copied');
  await page.keyboard.press('Escape');
  await expect(toast).toContainText('OLGA has the stage');
  await expect(page).toHaveTitle('Olga · thang');
  // It stays for the next band and the next mood, and one step takes it back.
  await page.keyboard.press('n');
  await page.keyboard.press('2');
  await expect(title).toHaveText('Olga');
  await page.locator('#exportBtn').click();
  await expect(field).toHaveValue('Olga');
  await field.fill('');
  await page.keyboard.press('Escape');
  await expect(toast).toContainText('Trance has the stage');
  await page.keyboard.press('ControlOrMeta+z');
  await expect(title).toHaveText('Olga');

  const link = (await page.locator('body').getAttribute('data-copied'))!;
  await page.goto('about:blank');
  await page.goto(link);
  await expect(title).toHaveText('Olga');
  expect(await state(page)).toMatchObject({ mood: 'downtempo', seed: 138895, word: 'Olga' });
});

test('the whole band is there until the music starts', async ({ page }) => {
  await page.getByRole('tab', { name: 'Mixer' }).click();
  const status = () => page.locator('.track p span').allTextContents();
  expect(new Set(await status())).toEqual(new Set(['On stage']));
  await page.locator('#playBtn').click();
  await expect.poll(status).toContain('Waiting');
});

test('another band can be sent back, and called in again', async ({ page }) => {
  const name = page.locator('#bandName'), toast = page.locator('#toast');
  const first = (await name.textContent())!;
  await page.keyboard.press('2');
  await expect(page.locator('#moodName')).toHaveText('Trance');
  const second = (await name.textContent())!;
  await expect(toast).toContainText(`Please welcome ${second}, playing Trance`);
  await page.keyboard.press('ControlOrMeta+z');
  await expect(page.locator('#moodName')).toHaveText('Downtempo');
  await expect(name).toHaveText(first);
  await toast.getByRole('button', { name: 'Undo' }).click();
  await expect(page.locator('#moodName')).toHaveText('Trance');
  await expect(name).toHaveText(second);
  // A step of a band that has left can not be taken back.
  await page.keyboard.press('r');
  await page.evaluate(() => window.thang.runtime.regenerate());
  const third = (await name.textContent())!;
  await expect(toast).toBeHidden();
  await page.keyboard.press('ControlOrMeta+z');
  await expect(name).toHaveText(third);
});

for (const [width, height] of [[1280, 720], [390, 844]]) {
  test(`the tabs stay under the finger at ${width} by ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const place = () => page.getByRole('tab').evaluateAll(all => all.map(tab => {
      const { x, y } = tab.getBoundingClientRect();
      return [Math.round(x), Math.round(y)];
    }));
    const before = await place();
    for (const id of ['mixTab', 'scoreTab', 'hookTab', 'moodTab']) {
      const tab = page.locator('#' + id);
      await tab.click();
      expect(await place()).toEqual(before);
      // What it opens is there to see.
      const panel = page.locator('#' + await tab.getAttribute('aria-controls'));
      await expect(panel).toBeInViewport({ ratio: 0.5 });
    }
  });
}

test('every take has its own band, and a link brings the same one back', async ({ page }) => {
  const name = page.locator('#bandName');
  const band = await name.textContent();
  const names = new Set([band]);
  for (let i = 0; i < 4; i++) {
    await page.keyboard.press('n');
    names.add(await name.textContent());
  }
  expect(names.size).toBeGreaterThan(3);
  await page.goto('about:blank');
  await page.goto('./' + original);
  await expect(name).toHaveText(band!);
  await expect(page.locator('#bandMood')).toHaveText('are asleep');
  await page.locator('#playBtn').click();
  await expect(page.locator('#bandMood')).not.toHaveText('are asleep');
});

test('the clay comes alive where a browser can draw it', async ({ page }) => {
  test.setTimeout(150_000);
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await expect(page.locator('#stage')).toHaveClass(/plain/);
  await page.locator('#exportBtn').click();
  await expect(page.locator('#copy')).toBeVisible();
  await expect(page.locator('#poster')).toHaveCount(0);
  // This browser draws with the processor, which the player avoids. Hide that from it.
  await page.addInitScript(() => {
    const { getContext } = HTMLCanvasElement.prototype;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, options?: object) {
      return getContext.call(this, type, { ...options, failIfMajorPerformanceCaveat: false });
    } as typeof getContext;
    const { getExtension } = WebGL2RenderingContext.prototype;
    WebGL2RenderingContext.prototype.getExtension = function (this: WebGL2RenderingContext, name: string) {
      return name === 'WEBGL_debug_renderer_info' ? null : getExtension.call(this, name);
    } as typeof getExtension;
  });
  await page.reload();
  await expect(page.locator('#stage')).not.toHaveClass(/plain/);
  const pictures = () => page.locator('.mood-btn canvas').evaluateAll(all => all.map(canvas => {
    const { width, height } = canvas as HTMLCanvasElement;
    const { data } = (canvas as HTMLCanvasElement).getContext('2d')!.getImageData(0, 0, width, height);
    return data.filter((value, i) => i % 4 === 3 && value > 200).length / (width * height);
  }));
  // One asleep and one awake for every mood, and none of them empty.
  await expect.poll(async () => (await pictures()).filter(share => share > 0.04).length, { timeout: 120_000 }).toBe(24);

  // The drummer stands on the letters, in more colors than the wall behind them.
  const { x, y, width, height } = (await member(page, 'pulse').boundingBox())!;
  const painted = async () => {
    const shot = await page.screenshot({ clip: { x, y, width, height: height * 0.8 } });
    return page.evaluate(async source => {
      const image = new Image();
      image.src = source;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = image.width;
      canvas.height = image.height;
      const context = canvas.getContext('2d')!;
      context.drawImage(image, 0, 0);
      const { data } = context.getImageData(0, 0, image.width, image.height);
      return data.filter((value, i) => i % 4 === 1 && Math.abs(value - data[1]) > 30).length / (image.width * image.height);
    }, `data:image/png;base64,${shot.toString('base64')}`);
  };
  await expect.poll(painted, { timeout: 20_000 }).toBeGreaterThan(0.2);

  // Every band has a poster.
  await page.locator('#exportBtn').click();
  const download = page.waitForEvent('download');
  await page.locator('#poster').click({ timeout: 60_000 });
  const file = await download;
  expect(file.suggestedFilename()).toBe('thang-puddles-of-the-north.png');
  const png = await readFile(await file.path());
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1800, 2250]);
  expect(png.length).toBeGreaterThan(300_000);
  expect(errors).toEqual([]);
});
