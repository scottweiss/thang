import { test, expect, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { parseMidi } from 'midi-file';
import { Engine2, ENGINE2_MOODS, SECTION_ORDER } from '../src/engine2/engine';
import { encodeTake, takeOf } from '../src/engine2/take';

function monitor(page: Page, where: () => string) {
  const issues: string[] = [];
  page.on('pageerror', error => issues.push(error.message));
  page.on('requestfailed', request => issues.push(`${request.url()} ${request.failure()?.errorText}`));
  page.on('console', message => {
    if (message.type() === 'error' || /skip query|skip hap|cannot schedule|sample unavailable/i.test(message.text())) {
      issues.push(`${where()} · ${message.text().slice(0, 200)}`);
    }
  });
  return issues;
}

/** Opt-in, networked signal check. Exercise the real transport, sample
 * decoders, effects and master bus. The headless browser's speakers are muted. */
for (const group of [0, 1, 2]) test(`all sections produce live audio with the online instruments, moods ${group * 4 + 1} to ${group * 4 + 4}`, async ({ page }) => {
  test.setTimeout(240_000);
  const readings: string[] = [];
  let current = 'startup';
  const issues = monitor(page, () => current);

  const takes = ENGINE2_MOODS.map((mood, index) => takeOf(new Engine2(mood, 0x7a81 + index))).slice(group * 4, group * 4 + 4);
  await page.goto('./#' + encodeTake(takes[0]));
  await page.locator('#playBtn').click();
  await expect(page.locator('#playBtn')).toHaveAccessibleName(/Pause/);
  for (const [index, take] of takes.entries()) {
    if (index) await page.evaluate(t => window.thang.runtime.load(t), take);
    await page.waitForLoadState('networkidle');
    for (const [section, name] of SECTION_ORDER.entries()) {
      current = `${take.mood} ${name}`;
      const reading = await page.evaluate(async section => {
        const { runtime, getMasterAnalyser } = window.thang;
        if (section) runtime.seek(section);
        const node = getMasterAnalyser()!;
        const samples = new Float32Array(node.fftSize);
        const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
        // Get past the old lookahead and any seek release.
        const start = performance.now();
        while (runtime.snapshot().phrasePosition < 0.1 && performance.now() - start < 5000) await wait(50);
        await wait(250);
        let peak = 0;
        let power = 0;
        const count = 50;
        for (let i = 0; i < count; i++) {
          await wait(50);
          node.getFloatTimeDomainData(samples);
          for (const sample of samples) {
            peak = Math.max(peak, Math.abs(sample));
            power += sample * sample;
          }
        }
        const { sectionType, playing, fallback } = runtime.snapshot();
        return { sectionType, playing, fallback, peak, rms: 10 * Math.log10(power / (count * samples.length)) };
      }, section);
      const label = `${take.mood} ${name}`;
      const row = `${label}   ${take.tempo} BPM   ${reading.rms.toFixed(1)} dBFS RMS   ${reading.peak.toFixed(3)} peak`;
      console.log(row);
      readings.push(row);
      expect.soft(reading, label).toMatchObject({ sectionType: name, playing: true, fallback: false });
      expect.soft(reading.peak, label).toBeGreaterThan(0.001);
      expect.soft(reading.peak, label).toBeLessThan(1);
      expect.soft(Number.isFinite(reading.rms), label).toBe(true);
    }
  }
  await test.info().attach('levels', { body: readings.join('\n'), contentType: 'text/plain' });
  expect(issues).toEqual([]);
});

test('full WAV and MIDI exports leave the live player free to start the next pass', async ({ page }) => {
  test.setTimeout(360_000);
  let current = 'starting playback';
  const issues = monitor(page, () => current);
  await page.goto('./#v=1&m=trance&s=4137&k=B&t=134&w=0');
  await page.evaluate(() => window.thang.runtime.seek(4, 3));
  await page.locator('#playBtn').click();
  await expect(page.locator('#playBtn')).toHaveAccessibleName(/Pause/);
  await page.locator('#exportBtn').click();
  const render = async (format: 'wav' | 'midi') => {
    current = format;
    await page.locator(`#formats input[value="${format}"]`).check();
    const file = page.waitForEvent('download', { timeout: 300_000 });
    await page.locator('#download').click();
    const data = await readFile(await (await file).path());
    await expect(page.locator('#renderStatus')).toContainText('File ready');
    return data;
  };

  const wav = await render('wav');
  const rate = 44100;
  const bars = new Engine2('trance', 4137).getPiece().sections.reduce((sum, section) => sum + section.shape.bars, 0);
  const frames = Math.round(bars * 240 / 134 * rate);
  expect(wav.length).toBe(44 + (frames + 4 * rate) * 4);
  expect(wav.readUInt32LE(wav.length - 4)).toBe(0);
  let peak = 0;
  let silence = 0;
  let longestSilence = 0;
  for (let i = 44; i < 44 + frames * 4; i += 4) {
    const level = Math.max(Math.abs(wav.readInt16LE(i)), Math.abs(wav.readInt16LE(i + 2)));
    peak = Math.max(peak, level);
    silence = level > 2 ? 0 : silence + 1;
    longestSilence = Math.max(longestSilence, silence);
  }
  expect(peak / 32768).toBeGreaterThan(0.5);
  expect(peak / 32768).toBeLessThan(0.892);
  expect(longestSilence).toBeLessThan(rate);

  const midi = parseMidi(await render('midi'));
  const [meta, ...instruments] = midi.tracks;
  expect(meta.flatMap(event => event.type === 'marker' ? [event.text] : [])).toEqual(SECTION_ORDER);
  expect(instruments).toHaveLength(6);
  for (const track of instruments) {
    const held = new Set<number>();
    for (const event of track) {
      if (event.type === 'noteOn') {
        expect(held.has(event.noteNumber)).toBe(false);
        held.add(event.noteNumber);
      }
      if (event.type === 'noteOff') expect(held.delete(event.noteNumber)).toBe(true);
    }
    expect(held.size).toBe(0);
    expect(track.reduce((sum, event) => sum + event.deltaTime, 0)).toBe(bars * 4 * midi.header.ticksPerBeat!);
  }
  await page.keyboard.press('Escape');
  await expect.poll(() => page.evaluate(() => window.thang.runtime.snapshot().generation)).toBeGreaterThan(0);
  await expect(page.locator('#playBtn')).toHaveAccessibleName(/Pause/);
  await page.waitForFunction(() => window.thang.runtime.snapshot().elapsed > 34, undefined, { timeout: 45_000 });
  await page.locator('#exportBtn').click();
  await page.locator('#length').selectOption('recent');
  const live = await render('wav');
  expect(live.length).toBe(44 + 4 * 30 * live.readUInt32LE(24));
  expect(live.subarray(44).some(byte => byte !== 0)).toBe(true);
  expect(issues).toEqual([]);
});
