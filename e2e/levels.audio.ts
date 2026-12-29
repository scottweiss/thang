import { test, expect, type Page } from '@playwright/test';
import { ENGINE2_MOODS } from '../src/engine2/engine';
import { PART_LEVEL } from '../src/engine2/levels';
import type { Role } from '../src/engine2/types';
import type { Mood } from '../src/types';
import { loudness } from './loudness';

test('the meter reads a reference tone correctly', () => {
  // EBU Tech 3341: a stereo 1 kHz sine at -23 dBFS peak reads -23 LUFS.
  const tone = Float32Array.from({ length: 48000 * 5 }, (_, i) => 10 ** (-23 / 20) * Math.sin(2 * Math.PI * 1000 * i / 48000));
  expect(loudness([tone, tone], 48000)).toBeCloseTo(-23, 1);
});

/** Four bars straight from the rack. The app's own export turns every file up
 * to full scale, which would hide exactly what this looks for. */
async function render(page: Page, mood: Mood, solo?: Role) {
  // A page can build Strudel's rack only once.
  await page.goto('./render.html');
  const audio = await page.evaluate(async ({ mood, solo }) => {
    const load = (path: string) => import(/* @vite-ignore */ `/thang/src/${path}.ts`);
    const [{ Engine2 }, { createRack, roleOf }, { renderAudio }, { MOOD_LEVEL }] =
      await Promise.all(['engine2/engine', 'strudel/rack', 'export/offline', 'engine2/levels'].map(load));
    const engine = new Engine2(mood, 90210);
    const { sections, tempo, voicing } = engine.getPiece();
    // Prefer the peak. A few parts rest there.
    const section = [2, 4, 1, 3, 0].find(i => !solo || sections[i].shape.activeRoles.has(solo));
    if (section === undefined || (solo && !voicing[solo])) return null;
    const rate = 44100;
    const cps = tempo / 240;
    const warmUp = Math.round((4 / cps + 0.036) * rate);
    const frames = Math.round(4 / cps * rate);
    const context = new OfflineAudioContext(2, warmUp + frames, rate);
    const { rack, repl } = await createRack(context);
    rack.setVolume(1);
    // Parts are written against each other, before the trim for the whole mood.
    rack.setLevel(solo ? 0 : MOOD_LEVEL[mood]);
    if (solo) rack.setMix({ levels: {}, muted: [], solo });
    if (!await rack.samples.prepare(solo ? { [solo]: voicing[solo] } : voicing)) throw new Error(`Samples missing for ${mood}`);
    const pattern = await repl.evaluate(engine.renderAt(section, 0), false);
    const events = pattern.queryArc(0, 4, { _cps: cps })
      .filter((hap: any) => hap.hasOnset() && (!solo || roleOf(hap) === solo))
      .sort((a: any, b: any) => Number(a.whole.begin) - Number(b.whole.begin));
    const buffer: AudioBuffer = await renderAudio(context, rack, [{ offset: 0, events }, { offset: 4, events }], cps, 0.03, false);
    return [0, 1].map(channel => {
      const bytes = new Uint8Array(buffer.getChannelData(channel).slice(warmUp).buffer);
      let text = '';
      for (let i = 0; i < bytes.length; i += 32768) text += String.fromCharCode(...bytes.subarray(i, i + 32768));
      return btoa(text);
    });
  }, { mood, solo });
  return audio && loudness(audio.map(channel => new Float32Array(Uint8Array.from(Buffer.from(channel, 'base64')).buffer)), 44100);
}

/** The mixer says 100 for every part of every mood. Hold it to that. */
for (const group of [0, 1, 2, 3]) test(`every part sits at its level with the fader at 100, moods ${group * 3 + 1} to ${group * 3 + 3}`, async ({ page }) => {
  test.setTimeout(150_000);
  for (const mood of ENGINE2_MOODS.slice(group * 3, group * 3 + 3)) {
    const row: string[] = [];
    for (const role of Object.keys(PART_LEVEL) as Role[]) {
      const level = await render(page, mood, role);
      if (level === null) continue;
      row.push(`${role} ${(level - PART_LEVEL[role]).toFixed(1)}`);
      expect.soft(Math.abs(level - PART_LEVEL[role]), `${mood} ${role} at ${level.toFixed(1)} LUFS`).toBeLessThan(4);
    }
    const mix = (await render(page, mood))!;
    console.log(`${mood.padEnd(10)} mix ${mix.toFixed(1)} LUFS   off by, LU: ${row.join('  ')}`);
    expect.soft(mix, `${mood} mix`).toBeGreaterThan(-19.5);
    expect.soft(mix, `${mood} mix`).toBeLessThan(-14);
  }
});
