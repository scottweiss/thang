import type { Hap } from '@strudel/web';
import type { AudioRack } from '../strudel/rack';
import type { PhraseEvents } from './midi';

interface Scheduled {
  time: number;
  event: Hap;
}

/** Schedule in short batches on one continuous graph. Creating a worklet for
 * every note before rendering would process hundreds of silent oscillators
 * for most of a song. Suspend on the audio clock, well before each batch's
 * first onset, so even negatively nudged hats land on time. */
export async function renderAudio(
  ctx: OfflineAudioContext, rack: AudioRack, phrases: PhraseEvents[],
  cps: number, leadIn: number, loop: boolean,
): Promise<AudioBuffer> {
  const events: Scheduled[] = [];
  const bars = phrases.length * 4;
  const duration = ctx.length / ctx.sampleRate;
  // Render a full lead-in for a loop and a little of the following downbeat.
  for (let pass = 0; pass < (loop ? 3 : 1); pass++) {
    for (const { offset, events: notes } of phrases) {
      for (const event of notes) {
        const time = leadIn + (offset + pass * bars + Number(event.whole.begin)) / cps;
        if (time < duration + 0.04) events.push({ time, event });
      }
    }
  }
  let index = 0;
  const queueUntil = async (until: number) => {
    while (index < events.length && events[index].time < until) {
      const { event, time } = events[index++];
      await rack.play(event, time, Number(event.duration) / cps, cps);
    }
  };

  // Some older Web Audio implementations only support a single render.
  if (typeof ctx.suspend !== 'function' || typeof ctx.resume !== 'function') {
    await queueUntil(Infinity);
    return ctx.startRendering();
  }
  const batch = 0.8;
  const lookahead = 0.1;
  let boundary = batch;
  await queueUntil(boundary + lookahead);
  const nextPause = () => index < events.length && boundary < duration - 0.01
    ? ctx.suspend(boundary) : undefined;
  let pause = nextPause();
  const audio = ctx.startRendering();
  while (pause) {
    await pause;
    boundary += batch;
    await queueUntil(boundary + lookahead);
    pause = nextPause();
    await ctx.resume();
  }
  return audio;
}

/** Sustain and reverb cross the boundary. Blend a few milliseconds of the
 * next downbeat over the first one so free-running oscillator phases can't
 * introduce a step, without shifting the grid or shortening the loop. */
export function smoothLoop(buffer: AudioBuffer, start: number, frames: number): void {
  const length = Math.min(Math.round(buffer.sampleRate * 0.012), frames, buffer.length - start - frames);
  if (length < 2) return;
  for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
    const data = buffer.getChannelData(channel);
    for (let i = 0; i < length; i++) {
      const fade = 0.5 - 0.5 * Math.cos(Math.PI * i / (length - 1));
      data[start + i] = fade * data[start + i] + (1 - fade) * data[start + frames + i];
    }
  }
}

/** Fade just the last 100 ms of the four-second tail. Long ambient releases
 * can still carry energy there. A four-bar loop uses the splice instead. */
export function fadeTail(buffer: AudioBuffer): void {
  const length = Math.min(Math.round(buffer.sampleRate * 0.1), buffer.length);
  if (length < 2) return;
  for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
    const data = buffer.getChannelData(channel);
    for (let i = 0; i < length; i++) {
      data[buffer.length - length + i] *= 0.5 + 0.5 * Math.cos(Math.PI * i / (length - 1));
    }
  }
}
