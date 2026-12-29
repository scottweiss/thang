import { fromTake, decodeTake } from '../engine2/take';
import { MOOD_LEVEL } from '../engine2/levels';
import { gainFor } from '../engine2/mix';
import { createRack, roleOf } from '../strudel/rack';
import { MOODS } from '../ui/moods';
import { encodeMidi, type PhraseEvents } from './midi';
import { fadeTail, renderAudio, smoothLoop } from './offline';
import { encodeWav } from './wav';
import { yieldToPlayer } from './yield';
import type { RenderRequest } from './request';

async function render({ recipe, format, section, phrase }: RenderRequest): Promise<{ data: ArrayBuffer; fallback: boolean }> {
  const take = decodeTake(recipe);
  if (!take) throw new Error('Unable to open this take.');
  const engine = fromTake(take);
  const piece = engine.getPiece();
  const phrases = piece.sections.flatMap((s, i) =>
    s.phrases.map((_, j) => ({ i, j })).filter(p =>
      (section === undefined || p.i === section) && (phrase === undefined || p.j === phrase)));
  if (!phrases.length) throw new Error('Choose a section to render.');
  const audible = new Set(phrases.flatMap(({ i }) => [...piece.sections[i].shape.activeRoles])
    .filter(role => gainFor(take.mix, role) > 0));
  if (!audible.size) throw new Error('Unmute a part in this section before exporting.');
  const voicing = Object.fromEntries(Array.from(audible, role => [role, piece.voicing[role]]));
  const rate = 44100;
  const cps = take.tempo / 240;
  const bars = phrases.length * 4;
  const frames = Math.round(bars / cps * rate);
  const loop = phrase !== undefined;
  // Run a full warmup iteration for a four-bar loop. This brings the end
  // reverbs, sustained notes and negative hat nudge back over the splice.
  // Kick ducking schedules a control ten milliseconds before each hit.
  const preroll = Math.round(0.03 * rate);
  // Account for the 6 ms lookahead of the master DynamicsCompressorNode.
  const lead = preroll + Math.round(0.006 * rate) + (loop ? frames : 0);
  const tail = loop ? Math.round(0.02 * rate) : rate * 4;
  const ctx = new OfflineAudioContext(2, format === 'midi' ? 128 : frames + lead + tail, rate);
  const { rack, repl } = await createRack(ctx);
  rack.setMix(take.mix);
  rack.setVolume(1);
  rack.setLevel(MOOD_LEVEL[take.mood]);
  const samples = format === 'wav' ? rack.samples.prepare(voicing) : true;
  const score: PhraseEvents[] = [];
  for (const { i, j } of phrases) {
    // Compiling an entire take in one task can block live notes for >500 ms.
    await yieldToPlayer();
    const pattern = await repl.evaluate(engine.renderAt(i, j), false);
    if (!pattern) throw new Error('Unable to compile a phrase.');
    const events = pattern.queryArc(0, 4, { _cps: cps }).filter(h => h.hasOnset() && audible.has(roleOf(h)))
      .sort((a, b) => Number(a.whole.begin) - Number(b.whole.begin));
    score.push({ offset: score.length * 4, section: j === 0 || !score.length ? piece.sections[i].type : undefined, events });
  }
  if (format === 'midi') {
    const { noteToMidi } = await import('@strudel/web');
    return { data: encodeMidi(score, take.tempo, take.mix, MOODS[take.mood].name, noteToMidi).buffer, fallback: false };
  }
  const fallback = !(await samples);
  const timer = setInterval(() => parent.postMessage({ progress: ctx.currentTime / ctx.length * rate }, location.origin), 200);
  try {
    const audio = await renderAudio(ctx, rack, score, cps, preroll / rate, loop);
    if (loop) smoothLoop(audio, lead, frames);
    else fadeTail(audio);
    return { data: await encodeWav(audio, lead, loop ? frames : frames + tail), fallback };
  } finally {
    clearInterval(timer);
  }
}

// Strudel owns one global audio context. Give offline rendering a separate
// realm, so even cancelling a long render cannot touch the live transport.
if (parent !== window) {
  window.addEventListener('message', async function receive(event: MessageEvent<RenderRequest>) {
    if (event.source !== parent || event.origin !== location.origin || event.data?.type !== 'render') return;
    window.removeEventListener('message', receive);
    try {
      const result = await render(event.data);
      parent.postMessage(result, location.origin, [result.data]);
    } catch (e) {
      parent.postMessage({ error: e instanceof Error ? e.message : 'Export failed.' }, location.origin);
    }
  });
  parent.postMessage({ ready: true }, location.origin);
}
