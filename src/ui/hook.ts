import type { Engine2Runtime, RuntimeState } from '../engine2/runtime';
import { chordPitches, encodeHook, HIGH_STEP, HOOK_STEPS, inventHook, LOW_STEP, normalizeHook, stepPitch, type Hook } from '../engine2/hook';
import { spell } from '../engine2/harmony';
import { freshSeed } from '../engine2/random';
import type { Development, TuneNote } from '../engine2/types';
import type { NoteName } from '../types';
import { PitchTracker, type Frame } from '../listen/pitch';
import { quantize, transcribe, type SungNote } from '../listen/transcribe';
import { nowCycle } from '../strudel/bridge';
import { getScaleNotes, noteIndex } from '../theory/scales';
import type { Notify, Undo } from './dialogs';
import { byId, icon } from './icons';
import { Keys } from './keys';
import { MOODS } from './moods';
import { Roll } from './roll';

const MOVES: Record<Development, string> = {
  statement: 'Your tune', sequence: 'Shifted', mirror: 'Mirrored', echo: 'Answered', fragments: 'In pieces',
  halftime: 'Half speed', hint: 'A hint', climb: 'Climbing', return: 'Return',
};
/** Long enough to breathe between two halves of a tune. */
const SILENCE = 1.4;
const LONGEST = 15;
const within = (x: number, low: number) => Math.max(low, Math.min(1, x));

/** A tiny piano roll. Phrases share one range so their shapes compare. */
export function thumbnail(lines: readonly (readonly TuneNote[])[], steps: number, low = LOW_STEP - 2, high = HIGH_STEP + 2): string {
  const rects = lines.map((notes, i) => notes.map(({ at, len, step }) =>
    `<rect x="${at + 0.15}" y="${high - step}" width="${len - 0.3}" height="1.5" rx=".5"${i ? ' opacity=".55"' : ''}/>`).join('')).join('');
  return `<svg viewBox="0 0 ${steps} ${high - low + 1}" preserveAspectRatio="none" fill="currentColor" aria-hidden="true">${rects}</svg>`;
}

interface Before {
  hook?: Hook;
  root?: NoteName;
}

/** Everything about the listener's own tune: hear it, write it, and see what
 * the band does with it. */
export class HookPanel {
  private roll: Roll;
  private keys: Keys;
  private state?: RuntimeState;
  private received = 0;
  private hook?: Hook;
  private sections?: ReturnType<Engine2Runtime['sections']>;
  private active?: HTMLElement;
  private frame?: number;
  /** What the hook was before each change, and the key if that changed too. */
  private past: Before[] = [];
  private writing = false;

  /** Humming. */
  private microphone?: { close(): void };
  private frames: Frame[] = [];
  /** Playing in, by free time or against the running band. */
  private capture?: { along: boolean; notes: Map<string, SungNote>; done: SungNote[]; bar?: number; clock(): number };
  private busy: 'hum' | 'play' | undefined;
  /** Tells an answer that arrives late which take it belongs to. */
  private turn = 0;

  /** `sung` hears what the microphone hears: how loud, 0 to 1, and how high, -1 to 1. */
  constructor(private panel: HTMLElement, private runtime: Engine2Runtime, private changed: () => void, private notify: Notify,
    private remember: (undo: Undo) => void, private sung: (voice?: { level: number; pitch: number }) => void) {
    panel.innerHTML = `
      <div class="hook-bar">
        <button id="humBtn" class="key"></button>
        <button id="recordBtn" class="slab">${icon('Record', 17)}<span>Play it in</span></button>
        <p id="hookStatus" role="status"></p>
        <button id="midiBtn" class="slab" hidden>${icon('Plug', 16)}<span>Connect MIDI</span></button>
        <button id="clearHook" class="slab">${icon('Trash', 15)}<span>Clear</span></button>
      </div>
      <div class="hook-body">
        <div class="hook-editor">
          <div class="keys" id="keys" role="group" aria-label="Play notes"></div>
          <div class="roll" id="roll" role="application" tabindex="0" aria-label="Two-bar hook editor" aria-describedby="rollHelp">
            <p class="roll-empty" id="rollEmpty">Draw here, play the keys, or hum</p>
          </div>
          <div class="roll-beats" aria-hidden="true">${[1, 2].map(bar => [1, 2, 3, 4].map(beat =>
            `<span>${beat === 1 ? `Bar ${bar}` : beat}</span>`).join('')).join('')}</div>
        </div>
        <div class="hook-map" id="hookMap"></div>
      </div>
      <p class="visually-hidden" id="rollHelp">Arrow keys move the cursor. Enter adds or removes a note.
        Shift with the arrows stretches a note or moves it up and down.</p>`;
    this.roll = new Roll(byId('roll'), {
      preview: step => step === null ? runtime.release('roll') : void runtime.press('roll', step).catch(this.failed),
      commit: hook => this.write(hook),
      name: step => this.name(step),
    });
    this.keys = new Keys(byId('keys'), {
      press: (id, step, velocity = 0.8) => {
        this.strike(id, step);
        void runtime.press(id, step, velocity).catch(this.failed);
      },
      release: id => {
        this.lift(id);
        runtime.release(id);
      },
      stepOf: midi => this.stepOf(midi),
    });
    this.label();
    byId('humBtn').onclick = () => this.toggleHum();
    byId('recordBtn').onclick = () => this.busy === 'play' ? this.finishPlay() : void this.playIn();
    byId('clearHook').onclick = () => this.write([], { say: 'Hook cleared' });
    const midi = byId('midiBtn');
    midi.hidden = !('requestMIDIAccess' in navigator);
    midi.onclick = async () => {
      const report = (count: number) => {
        midi.querySelector('span')!.textContent = count ? 'MIDI connected' : 'No MIDI device';
        midi.toggleAttribute('data-on', count > 0);
      };
      try {
        report(await this.keys.connect(report));
      } catch {
        notify('MIDI access is blocked in this browser.');
      }
    };
    byId('hookMap').addEventListener('click', event => {
      const target = (event.target as Element).closest<HTMLElement>('[data-phrase]');
      if (target) runtime.seek(Number(target.dataset.part), Number(target.dataset.phrase));
    });
  }

  /** Offer a key to the instrument before it counts as a shortcut. */
  key(event: KeyboardEvent): boolean {
    if (this.panel.hidden) return false;
    if (event.key === 'Escape' && this.busy) {
      this.cancel();
      return true;
    }
    if (event.key.toLowerCase() === 'h' && this.busy === 'hum') {
      // It may still be down from the start.
      if (!event.repeat) this.finishHum();
      return true;
    }
    return this.keys.key(event);
  }

  toggleHum(): void {
    if (this.busy === 'hum') this.finishHum();
    else void this.hum();
  }

  invent(): void {
    this.write(inventHook(freshSeed()), { cue: true, say: 'Here is an idea. Drag its notes to make it yours' });
  }

  private name(step: number): string {
    const { root, scaleType } = this.runtime.snapshot().key;
    const degree = ((step % 7) + 7) % 7;
    return spell(getScaleNotes(root, scaleType)[degree], root, degree);
  }

  private stepOf(midi: number): number {
    const { root, scaleType } = this.runtime.snapshot().key;
    let best = 0;
    for (let step = -14; step <= 24; step++) {
      const miss = (s: number) => Math.abs(stepPitch(s, root, scaleType, 4) - midi);
      if (miss(step) < miss(best)) best = step;
    }
    return best;
  }

  /** Every change to the hook goes through here, so all of them undo. */
  private write(notes: Hook, { root, cue, say, reveal }: { root?: NoteName; cue?: boolean; say?: string; reveal?: boolean } = {}): void {
    // Undo restores the key only if this step changes it.
    const before = { hook: this.runtime.hook(), root: root && this.runtime.snapshot().key.root };
    if (!notes.length && !before.hook) return;
    this.past.push(before);
    if (this.past.length > 60) this.past.shift();
    this.apply(notes.length ? notes : undefined, { root, cue });
    this.hook = this.runtime.hook();
    this.roll.set(this.hook, reveal);
    this.changed();
    const undo = () => this.undo(before);
    if (say) this.notify(say, undo);
    else this.remember(undo);
  }

  /** Go back to before a change. Whatever was drawn since then goes with it. */
  private undo(step: Before): boolean | void {
    const at = this.past.indexOf(step);
    if (at < 0) return false;
    // That has to wait for the end of a recording.
    if (this.busy) return this.remember(() => this.undo(step));
    this.apply(step.hook, { root: this.past.splice(at).find(({ root }) => root)?.root });
    this.changed();
    return true;
  }

  private apply(hook: Hook | undefined, options: { root?: NoteName; cue?: boolean }): void {
    this.writing = true;
    this.runtime.setHook(hook, options);
    this.writing = false;
  }

  private failed = (): void => { this.say('Audio could not start. Try again.'); };

  private say(text: string): void {
    const status = byId('hookStatus');
    if (status.textContent !== text) status.textContent = text;
  }

  /** For whoever hums, who may be looking at the band and not at this panel. */
  private tell(text: string): void {
    this.say(text);
    const { top, bottom } = byId('hookStatus').getBoundingClientRect();
    if (top < 0 || bottom > innerHeight - 60) this.notify(text);
  }

  // Humming

  private async hum(): Promise<void> {
    this.cancel();
    const turn = ++this.turn;
    this.busy = 'hum';
    this.frames = [];
    this.controls();
    this.say('Opening the microphone…');
    let tracker: PitchTracker | undefined;
    const waiting: Float32Array[] = [];
    try {
      const microphone = await this.runtime.listen(samples => {
        if (!tracker) waiting.push(samples);
        else this.hear(tracker, samples);
      });
      if (turn !== this.turn) { microphone.close(); return; }
      this.microphone = microphone;
      tracker = new PitchTracker(microphone.sampleRate);
      for (const samples of waiting) this.hear(tracker, samples);
      this.tell('Listening. Hum two bars, then stop.');
      this.roll.trace(this.frames);
      this.wake();
    } catch (error) {
      if (turn !== this.turn) return;
      this.end();
      // Play or Stop got there first. That needs no explanation.
      if (error instanceof DOMException && error.name === 'AbortError') return;
      const name = error instanceof DOMException ? error.name : '';
      this.tell(name === 'NotAllowedError' ? 'The microphone is blocked. Allow it for this site, or use the keys.'
        : name === 'NotFoundError' ? 'No microphone found. Use the keys, or draw the tune.'
        : 'The microphone could not start. Use the keys, or draw the tune.');
    }
  }

  private hear(tracker: PitchTracker, samples: Float32Array): void {
    this.frames.push(...tracker.push(samples));
    const now = this.frames[this.frames.length - 1]?.time ?? 0;
    const heard = this.frames.filter(f => f.clarity > 0.8 && f.level > -52);
    const tone = heard[heard.length - 1], last = tone?.time ?? 0;
    const middle = heard.reduce((sum, f) => sum + f.midi, 0) / heard.length;
    this.sung(tone && now - last < 0.12 ? { level: within((tone.level + 52) / 32, 0), pitch: within((tone.midi - middle) / 6, -1) } : undefined);
    if ((heard.length > 40 && now - last > SILENCE) || now > LONGEST) this.finishHum();
  }

  private finishHum(): void {
    const { frames } = this;
    const { root, scaleType } = this.runtime.snapshot().key;
    this.end();
    const result = frames.length ? transcribe(frames, scaleType, root) : null;
    if (!result) {
      this.tell(frames.some(f => f.level > -50) ? 'I could not make out a tune. Try one clear line, on "da" or "mm".'
        : 'I could not hear anything. Move closer to the microphone and try again.');
      return;
    }
    this.debut(result.hook, result.root);
  }

  /** The payoff: the whole band, in the listener's key, playing their tune. */
  private debut(hook: Hook, root?: NoteName): void {
    this.write(hook, { root, cue: true, reveal: true, say: 'The band has your tune' });
    void this.runtime.start();
  }

  // Playing in

  private async playIn(): Promise<void> {
    this.cancel();
    const turn = ++this.turn;
    this.busy = 'play';
    this.controls();
    if (this.runtime.snapshot().playing) {
      // The band is the click track. Its bars are the tune's bars.
      this.capture = { along: true, notes: new Map(), done: [], clock: () => nowCycle() * 16 };
      this.say('Play along. Two bars are caught from your first note.');
    } else {
      this.capture = { along: false, notes: new Map(), done: [], clock: () => performance.now() / 1000 };
      this.say('Play two bars at any speed, then stop.');
      try {
        await this.runtime.listen();
      } catch (error) {
        if (turn !== this.turn) return;
        this.end();
        if (!(error instanceof DOMException && error.name === 'AbortError')) this.failed();
        return;
      }
    }
    this.wake();
  }

  /** A note played by hand, on any instrument. Counts while someone plays in.
   * `late` is how many milliseconds ago it was meant. */
  strike(id: string, step: number, late = 0): void {
    const { capture } = this;
    if (!capture) return;
    const start = capture.clock() - late / 1000 * (capture.along ? this.runtime.snapshot().tempo / 15 : 1);
    if (capture.along && capture.bar === undefined) {
      const origin = this.runtime.phraseStart() * 16;
      // A note just ahead of the bar line belongs to the bar.
      capture.bar = origin + Math.floor((start - origin + 1) / 16) * 16;
    }
    this.lift(id, start);
    // One voice: a new note ends the last.
    for (const other of [...capture.notes.keys()]) this.lift(other, start);
    capture.notes.set(id, { start, end: start, midi: step });
  }

  lift(id: string, end = this.capture?.clock() ?? 0): void {
    const note = this.capture?.notes.get(id);
    if (!note) return;
    this.capture!.notes.delete(id);
    this.capture!.done.push({ ...note, end });
  }

  private watchCapture(): void {
    const { capture } = this;
    if (!capture) return;
    const now = capture.clock();
    if (capture.bar !== undefined) {
      if (now >= capture.bar + HOOK_STEPS - 0.3) this.finishPlay();
    } else if (!capture.notes.size && capture.done.length > 1) {
      if (now - capture.done[capture.done.length - 1].end > SILENCE) this.finishPlay();
    }
    if (capture.done.length > HOOK_STEPS * 2) this.finishPlay();
  }

  private finishPlay(): void {
    const { capture } = this;
    if (!capture) return this.end();
    for (const id of [...capture.notes.keys()]) this.lift(id);
    const { bar } = capture;
    // One voice: of two keys that go down together, the later one counts.
    const done = capture.done.sort((a, b) => a.start - b.start)
      .filter(({ start }, i, all) => i === all.length - 1 || all[i + 1].start - start > 0.03);
    this.end();
    const placed = bar === undefined ? quantize(done.slice(0, HOOK_STEPS))
      : done.map(({ start, end, midi }) => {
        const at = Math.max(0, Math.round(start - bar));
        return { at, midi, len: Math.max(1, Math.round(end - bar) - at) };
      });
    const hook = normalizeHook(placed.map(({ at, len, midi }) => {
      let step = midi;
      while (step > HIGH_STEP) step -= 7;
      while (step < LOW_STEP) step += 7;
      return { at, len, step };
    }));
    if (hook.length < 2) this.say('That was too short for a hook. Play at least two notes.');
    else this.debut(hook);
  }

  // Shared

  cancel(): void {
    if (this.busy) this.end();
  }

  private end(): void {
    ++this.turn;
    this.busy = undefined;
    this.microphone?.close();
    this.microphone = undefined;
    this.capture = undefined;
    this.sung();
    this.roll.trace();
    this.runtime.endListening();
    this.controls();
  }

  /** The button in here, and the one next to Play. */
  private label(): void {
    const on = this.busy === 'hum';
    const here = byId('humBtn'), there = byId('humNow');
    here.innerHTML = on ? `${icon('Stop', 17)}<span>Done</span>` : `${icon('Microphone', 17)}<span>Hum a tune</span>`;
    there.innerHTML = on ? `${icon('Stop', 21)}<span>Stop</span>` : `${icon('Microphone', 21)}<span>Hum</span>`;
    there.setAttribute('aria-label', on ? 'Stop' : 'Hum');
    there.title = on ? 'That was the tune (H)' : 'Hum a tune and the whole band plays it (H)';
    for (const button of [here, there]) button.classList.toggle('live', on);
  }

  private controls(): void {
    const { busy } = this;
    const play = byId<HTMLButtonElement>('recordBtn');
    // Whoever hums wants to see the band listen. Whoever plays needs the keys,
    // and the way out above them.
    if (busy === 'hum') scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    else if (busy) for (const part of [byId('roll'), play]) part.scrollIntoView({ block: 'nearest' });
    this.label();
    play.innerHTML = busy === 'play' ? `${icon('Stop', 17)}<span>Done</span>` : `${icon('Record', 17)}<span>Play it in</span>`;
    play.classList.toggle('live', busy === 'play');
    this.panel.classList.toggle('busy', !!busy);
    const clear = byId('clearHook');
    if (clear === document.activeElement && !this.hook) byId('roll').focus({ preventScroll: true });
    clear.hidden = !this.hook || !!busy;
    byId('rollEmpty').hidden = !!this.hook || !!busy;
    if (!busy) {
      this.say(this.hook ? 'The band is built around this. It follows you into every mood.'
        : 'Two bars of your own, and the band builds everything around them.');
    }
  }

  private chord = new Set<number>();

  private drawScene(position?: number): void {
    const { state } = this;
    if (!state) return;
    const tune = this.sections?.[state.sectionIndex]?.phrases[state.phraseIndex]?.tune;
    const { ink, face, wall } = MOODS[state.mood];
    this.roll.show({ ink, face, wall, chord: this.chord, tune, position });
    const playing = tune && position !== undefined
      ? [...tune.lead, ...tune.answer].find(n => position >= n.at && position < n.at + n.len)?.step : undefined;
    this.keys.light(playing);
  }

  private wake(): void {
    this.frame ??= requestAnimationFrame(this.loop);
  }

  private loop = (): void => {
    this.frame = undefined;
    const { state } = this;
    if (!state || this.panel.hidden) return;
    this.watchCapture();
    const running = state.playing;
    // The transport reports some twenty times a second. Draw in between.
    const ahead = running ? Math.min(0.12, (performance.now() - this.received) / 1000) * state.tempo / 240 : 0;
    this.drawScene(running ? Math.min(63.99, (state.phrasePosition + ahead) * 16) : undefined);
    if (running || this.busy || this.roll.animating) this.wake();
  };

  render(state: RuntimeState): void {
    const previous = this.state;
    this.state = state;
    this.received = performance.now();
    // Play, Stop or a closed device also end a take.
    const { status } = state;
    if (this.busy && status !== previous?.status && (this.capture?.along ? status !== 'playing'
      : status === 'loading' || status === 'playing' || (this.microphone && status !== 'listening'))) this.end();
    const hook = this.runtime.hook();
    if (hook !== this.hook) {
      // Another take brings its own history.
      const same = (hook && encodeHook(hook)) === (this.hook && encodeHook(this.hook));
      if (!this.writing && !same) this.past = [];
      this.hook = hook;
      this.roll.set(hook);
    }
    if (this.panel.hidden) return;
    const sections = this.runtime.sections();
    const key = state.key.root !== previous?.key.root || state.key.scaleType !== previous?.key.scaleType;
    if (sections !== this.sections || !byId('hookMap').firstChild) {
      this.sections = sections;
      this.map();
      this.controls();
    }
    if (state.chordChanged || key || !this.chord.size) {
      const scale = getScaleNotes('C', state.key.scaleType).map(noteIndex);
      // Sevenths and ninths would light up nearly every row.
      const tones = chordPitches(state.currentChordDegree, state.currentChordQuality, scale).slice(0, 3);
      this.chord = new Set();
      for (let step = LOW_STEP; step <= HIGH_STEP; step++) {
        if (tones.includes(scale[((step % scale.length) + scale.length) % scale.length])) this.chord.add(step);
      }
      this.keys.label(step => this.name(step), this.chord);
    }
    const current = byId('hookMap').querySelector<HTMLElement>(`[data-part="${state.sectionIndex}"][data-phrase="${state.phraseIndex}"]`);
    if (current !== this.active) {
      this.active?.setAttribute('aria-pressed', 'false');
      current?.setAttribute('aria-pressed', 'true');
      this.active = current ?? undefined;
    }
    current?.style.setProperty('--position', `${state.phrasePosition / 4 * 100}%`);
    if (state.playing) this.wake();
    else this.drawScene();
  }

  /** One line per section. The shapes show what becomes of the tune. */
  private map(): void {
    const map = byId('hookMap');
    this.active = undefined;
    // This comes while someone may be on one of the phrases.
    const held = map.contains(document.activeElement) && (document.activeElement as HTMLElement).dataset;
    if (!this.hook) {
      if (held) byId('roll').focus({ preventScroll: true });
      map.innerHTML = `<div class="hook-intro"><h3>Make it about your tune</h3>
        <p>First a hint, then the whole thing at the Peak. After that the band shifts it, answers it, takes it apart and brings it home,
          with chords chosen to fit.</p>
        <p>Change the mood and a different band plays it. Links, saved takes and exports keep it.</p></div>`;
      return;
    }
    // Use the whole height, but do not blow up a tune that hardly moves.
    const steps = this.sections!.flatMap(s => s.phrases.flatMap(p => [...p.tune?.lead ?? [], ...p.tune?.answer ?? []].map(n => n.step)));
    const slack = Math.max(0, 9 - Math.max(...steps) + Math.min(...steps)) / 2;
    const range = [Math.min(...steps) - slack, Math.max(...steps) + slack] as const;
    map.innerHTML = this.sections!.map((section, i) => {
      const title = section.type[0].toUpperCase() + section.type.slice(1);
      const phrases = section.phrases.map(({ tune }, j) => tune ? `<button class="slab move" data-part="${i}" data-phrase="${j}" aria-pressed="false"
          aria-label="${title} phrase ${j + 1}, ${MOVES[tune.kind].toLowerCase()}">
          ${thumbnail([tune.lead, tune.answer], 64, ...range)}<span>${MOVES[tune.kind]}</span></button>` : '').join('');
      return `<div class="map-row"><h3>${title}</h3><div>${phrases}</div></div>`;
    }).join('');
    if (held) (map.querySelector<HTMLElement>(`[data-part="${held.part}"][data-phrase="${held.phrase}"]`) ?? byId('roll')).focus({ preventScroll: true });
  }
}
