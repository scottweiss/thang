import { decodeTake, encodeTake, LONGEST_WORD, wordOf, type Take } from '../engine2/take';
import type { Engine2Runtime } from '../engine2/runtime';
import { renderTake } from '../export/request';
import { encodeWav, softenEdges } from '../export/wav';
import { recentMix } from '../strudel/bridge';
import type { NoteName } from '../types';
import { noteIndex } from '../theory/scales';
import { HOOK_STEPS } from '../engine2/hook';
import { thumbnail } from './hook';
import { byId, fillRange, icon, iconButton } from './icons';
import { MOODS, scheme } from './moods';
import { bandName, noteName } from './names';
import type { Stage } from './stage/stage';
import { readLibrary, saveLibrary, type Saved } from './library';

const NOTES: NoteName[] = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];

/** Takes a step back. Returns false if there is no way back any more, and true
 * if it takes someone to say that it is done. */
export type Undo = () => boolean | void;
export type Notify = (message: string, undo?: Undo) => void;

export class Dialogs {
  private dialog = byId<HTMLDialogElement>('modal');
  private body = byId('modalContent');
  private cancel?: () => void;

  constructor(private runtime: Engine2Runtime, private changed: () => void, private notify: Notify, private stage: Stage,
    private open: (take: Take, name: string) => void) {
    this.dialog.addEventListener('click', event => {
      if (event.target === this.dialog) this.dialog.close();
    });
    byId('closeModal').onclick = () => this.dialog.close();
    this.dialog.addEventListener('close', () => {
      this.cancel?.();
      this.cancel = undefined;
      this.body.replaceChildren();
    });
  }

  private show(title: string, html: string, kind = '') {
    byId('modalTitle').textContent = title;
    this.dialog.className = kind;
    this.body.innerHTML = html;
    if (!this.dialog.open) this.dialog.showModal();
  }

  help() {
    const keys = [
      ['Play or pause', 'Space'], ['Previous / next phrase', '← →'], ['Next section', 'S'],
      ['Loop section', 'L'], ['Generate new take', 'N'], ['Hum a tune', 'H'], ['Save take', 'B'],
      ['Mixer / moods', 'M'], ['Score / moods', 'G'], ['Hook / moods', 'T'], ['Vary current phrase', 'R'],
      ['Undo the last step', /Mac/.test(navigator.platform) ? '⌘ Z' : 'Ctrl Z'],
      ['Toggle immersive view', 'F'], ['Close view', 'Esc'], ['Show shortcuts', '?'],
    ];
    const touch = matchMedia('(hover: none)').matches;
    this.show('How to play', `<p>Hum a tune, and the whole band plays it.</p>
      <p>The band is the mixer. ${touch ? 'Tap someone to mute them, double-tap for a solo. Their levels are in the Mixer.'
        : `Click someone to mute them, double-click for a solo, or drag them up and down to set the level.
        With the keyboard, that is Tab and the arrow keys.`}</p>
      <p>The big letters are a keyboard. ${touch ? 'Slide a finger across them while the band plays. ' : ''}Under Share
        they can say something else, like a name.</p>${touch ? '' : `
      <h3>Keyboard shortcuts</h3>
      <dl class="hotkeys">${keys.map(([name, key]) =>
        `<div><dt>${name}</dt><dd><kbd>${key}</kbd></dd></div>`).join('')}</dl>
      <p class="footnote">Use the keys marked on each mood to switch directly. C also skips to the next phrase.
      While Hook is open, A to ' and Z X C play notes instead.</p>`}`, touch ? '' : 'wide');
  }

  tune(focus: 'key' | 'tempo') {
    const take = this.runtime.take();
    const { scaleType } = this.runtime.snapshot().key;
    this.show('Tempo & key', `<div class="tune">
      <div class="tune-label"><label for="bpm">Tempo</label>
        <div class="stepper">${iconButton('slower', 'One BPM slower', 'Minus', 16)}
        <output id="bpmText"></output>${iconButton('faster', 'One BPM faster', 'Plus', 16)}</div>
      </div>
      <input type="range" id="bpm" min="50" max="200" value="${take.tempo}">
      <div class="tune-label"><label for="root">Key</label>
        <select id="root">${NOTES.map(root =>
          `<option value="${root}" ${noteIndex(take.root) === noteIndex(root) ? 'selected' : ''}>${noteName(root)} ${scaleType}</option>`
        ).join('')}</select>
      </div>
      <div class="tune-label"><label for="swing">Swing</label><output id="swingText"></output></div>
      <input type="range" id="swing" min="0" max="35" value="${Math.round(take.swing * 100)}">
      <div class="dialog-actions"><button class="slab" id="tap">Tap tempo</button>
        <button class="key" id="done">Done</button></div></div>`);
    const bpm = byId<HTMLInputElement>('bpm');
    const swing = byId<HTMLInputElement>('swing');
    const root = byId<HTMLSelectElement>('root');
    const update = () => {
      fillRange(bpm);
      fillRange(swing);
      byId('bpmText').textContent = bpm.value + ' BPM';
      byId('swingText').textContent = swing.value + '%';
    };
    update();
    const setTempo = (n: number) => {
      bpm.valueAsNumber = n;
      this.runtime.setTempo(bpm.valueAsNumber);
      this.changed();
      update();
    };
    byId('slower').onclick = () => setTempo(bpm.valueAsNumber - 1);
    byId('faster').onclick = () => setTempo(bpm.valueAsNumber + 1);
    bpm.oninput = () => setTempo(bpm.valueAsNumber);
    swing.oninput = update;
    swing.onchange = () => {
      this.runtime.setSwing(swing.valueAsNumber / 100);
      this.changed();
    };
    root.onchange = () => {
      this.runtime.setRoot(root.value as NoteName);
      this.changed();
    };
    const taps: number[] = [];
    byId('tap').onclick = () => {
      const time = performance.now();
      if (time - taps[taps.length - 1] > 1600) taps.length = 0;
      taps.push(time);
      if (taps.length > 6) taps.shift();
      if (taps.length > 1 && time !== taps[0]) setTempo(Math.round(60000 * (taps.length - 1) / (time - taps[0])));
      byId('tap').textContent = taps.length === 1 ? 'Tap again' : 'Tap tempo';
    };
    byId('done').onclick = () => this.dialog.close();
    (focus === 'key' ? root : bpm).focus();
  }

  /** `back` was just renamed. */
  library(back?: string) {
    const items = readLibrary();
    this.show('Saved takes', items.length
      ? '<p class="footnote">Saved in this browser. Open a take to play it or share its link.</p><div id="savedList"></div>'
      : `<div class="empty-state">${icon('Heart', 44)}<h3>Nobody here yet</h3><p>Press the heart next to a band's name to keep the band, its music and your mix in this browser.</p></div>`, 'wide');
    for (const item of items) {
      const take = decodeTake(item.recipe)!;
      const row = document.createElement('div');
      row.className = 'saved-row';
      row.style.cssText = scheme(take.mood);
      row.innerHTML = `<button class="open-take"><i class="photo" aria-hidden="true"></i><span class="plate"><strong></strong>
        <small></small></span>${take.hook ? `<i class="saved-hook" title="Built on your hook">${thumbnail([take.hook], HOOK_STEPS)}</i>` : ''}</button>
        ${iconButton('', 'Rename take', 'Pencil', 16)}${iconButton('', 'Remove take', 'Trash', 16)}`;
      row.querySelector('strong')!.textContent = item.name;
      row.querySelector('small')!.textContent = [take.word?.toUpperCase(), MOODS[take.mood].name, noteName(take.root), `${take.tempo} BPM`]
        .filter(Boolean).join(' · ');
      this.stage.photograph(take, () => row.isConnected).then(picture => row.querySelector('.photo')!.append(picture), () => {});
      const [open, edit, remove] = row.querySelectorAll('button');
      edit.removeAttribute('id');
      remove.removeAttribute('id');
      edit.setAttribute('aria-label', `Rename take ${item.name}`);
      remove.setAttribute('aria-label', `Remove take ${item.name}`);
      open.onclick = () => {
        this.dialog.close();
        this.open(take, item.name);
      };
      edit.onclick = () => this.rename(item);
      remove.onclick = () => {
        if (!saveLibrary(readLibrary().filter(saved => saved.recipe !== item.recipe))) {
          this.dialog.close();
          this.notify('Could not change saved takes in this browser.');
          return;
        }
        this.changed();
        this.dialog.close();
        this.notify(`${item.name} left your library`, () => {
          saveLibrary([item, ...readLibrary().filter(saved => saved.recipe !== item.recipe)]);
          this.changed();
          return true;
        });
      };
      byId('savedList').append(row);
      if (item.recipe === back) edit.focus();
    }
  }

  private rename(item: Saved) {
    this.show('Rename take', `<form id="rename">
      <label for="name">Name</label>
      <input id="name" required maxlength="60" autocomplete="off">
      <div class="dialog-actions"><button type="button" class="slab" id="back">Cancel</button>
      <button type="submit" class="key">Save</button></div></form>`);
    const name = byId<HTMLInputElement>('name');
    name.value = item.name;
    name.select();
    byId('back').onclick = () => this.library(item.recipe);
    byId('rename').onsubmit = e => {
      e.preventDefault();
      if (!name.value.trim()) return;
      const items = readLibrary().map(i => i.recipe === item.recipe ? { ...i, name: name.value.trim() } : i);
      if (saveLibrary(items)) this.library(item.recipe);
      else {
        this.dialog.close();
        this.notify('Could not rename this take.');
      }
    };
  }

  share() {
    // Capture both the take and selection now. They can advance while the dialog is open.
    const take = this.runtime.take();
    const { word: before } = take;
    const state = this.runtime.snapshot();
    const recent = recentMix();
    const seconds = recent ? recent.length / recent.sampleRate : 0;
    const when = new Date().toISOString().slice(0, 19).replaceAll(':', '-');
    if (recent) softenEdges(recent);
    const recipe = encodeTake(take);
    const count = this.runtime.sections().reduce((sum, s) => sum + s.shape.bars, 0);
    const { name: mood, wall } = MOODS[take.mood], band = bandName(take.seed);
    const poster = this.stage.poster(take);
    // Phones have a sheet with everybody you could send a link to.
    const send = matchMedia('(pointer: coarse)').matches && 'share' in navigator;
    this.show('Share', `<div class="sharing">
      ${poster ? `<i class="poster" style="background:${wall}" aria-hidden="true"></i>` : ''}
      <div>
        <p class="${poster ? 'visually-hidden' : 'footnote'}">${band} playing ${mood}, ${noteName(take.root)} ${state.key.scaleType}, ${take.tempo} BPM</p>
        <label for="word">Put a name on it</label>
        <input id="word" maxlength="${LONGEST_WORD + 1}" placeholder="${mood}" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="done" aria-describedby="wordHelp">
        <p class="footnote" id="wordHelp" aria-live="polite"></p>
        <button class="key wide" id="copy">${icon('Link')} ${send ? 'Send the link' : 'Copy endless playback link'}</button>
        <input id="copyText" hidden readonly aria-label="Playback link">
        ${poster ? `<button class="slab wide" id="poster" disabled>${icon('Poster')} Save their poster</button>` : ''}
        <h3>Or download</h3>
        <label for="length">Range</label>
        <select id="length">
          <option value="all">Full arrangement · ${count} bars</option>
          <option value="section">Current section · ${state.sectionType} · ${state.phrasesInSection * 4} bars</option>
          <option value="phrase">Current phrase · 4 bars</option>
          ${recent ? `<option value="recent">Live mix · last ${Number(seconds.toFixed(seconds < 1 ? 2 : 1))} s</option>` : ''}
        </select>
        <fieldset id="formats"><legend>Format</legend>
          <label><input type="radio" name="format" value="wav" checked>WAV audio</label>
          <label><input type="radio" name="format" value="midi">MIDI tracks</label>
        </fieldset>
        <p class="footnote" id="formatHelp">Stereo, 44.1 kHz, 16-bit. Includes your current mix.</p>
        <button id="download" class="slab wide">${icon('Download')} Download WAV</button>
        <div id="renderStatus" role="status"></div>
        <p id="shareStatus" class="visually-hidden" role="status"></p>
      </div></div>`, 'share');
    const abort = new AbortController();
    /** The buttons that have done their work, and what they said before. */
    const offers = new Map<HTMLElement, string>();
    const done = (button: HTMLElement, text: string) => {
      if (!offers.has(button)) offers.set(button, button.innerHTML);
      button.innerHTML = `${icon('Check')} ${text}`;
      byId('shareStatus').textContent = text;
    };

    // The letters behind this window and the ones on the poster follow every key.
    const field = byId<HTMLInputElement>('word'), help = byId('wordHelp');
    const explain = () => {
      const text = field.value.trim() && !take.word ? 'The letters come in A to Z, 0 to 9 and ! ? & + ♥.'
        : `The big letters, ${poster ? 'the poster ' : ''}and the link will say it. <3 makes a heart.`;
      if (help.textContent !== text) help.textContent = text;
    };
    field.value = before ?? '';
    explain();
    let drawing = false;
    const hang = async (next?: Promise<HTMLCanvasElement>): Promise<HTMLCanvasElement | void> => {
      drawing = true;
      try {
        for (;;) {
          const { word } = take;
          const picture = await next;
          if (!picture || abort.signal.aborted) return;
          const frame = this.body.querySelector('.poster')!;
          frame.replaceChildren(shrink(picture, frame.clientWidth * devicePixelRatio));
          byId<HTMLButtonElement>('poster').disabled = false;
          if (word === take.word) return picture;
          next = this.stage.poster(take);
        }
      } catch {
        // The graphics are gone. The last poster stays.
      } finally {
        drawing = false;
      }
    };
    let hung = hang(poster);
    field.oninput = () => {
      const word = wordOf(field.value);
      explain();
      if (word === take.word) return;
      take.word = word;
      explain();
      // Whatever was copied or saved has the name before.
      offers.forEach((offer, button) => { button.innerHTML = offer; });
      offers.clear();
      byId('shareStatus').textContent = '';
      byId('copyText').hidden = true;
      this.runtime.setWord(word);
      this.changed();
      if (poster && !drawing) hung = hang(this.stage.poster(take));
    };
    field.onkeydown = event => {
      if (event.key !== 'Enter' || event.isComposing) return;
      // The rest of this keystroke would press the button.
      event.preventDefault();
      byId('copy').focus();
    };
    // On a phone the keyboard would cover all of this.
    if (matchMedia('(hover: hover)').matches) field.focus();

    const copy = byId('copy');
    copy.onclick = async () => {
      const url = `${location.origin}${location.pathname}#${encodeTake(take)}`;
      if (send) {
        try {
          await navigator.share({ title: `${take.word ?? band} · thang`, url });
          return;
        } catch (error) {
          if (error instanceof DOMException && error.name === 'AbortError') return;
        }
      }
      try {
        await navigator.clipboard.writeText(url);
        done(copy, 'Link copied');
      } catch {
        const text = byId<HTMLInputElement>('copyText');
        text.value = url;
        text.hidden = false;
        text.select();
      }
    };
    if (poster) {
      const button = byId<HTMLButtonElement>('poster');
      button.onclick = async () => {
        const picture = await hung;
        if (picture && await savePicture(picture, `thang-${slug(take.word ?? '') || slug(band)}.png`)) done(button, 'Poster saved');
      };
    }
    const download = byId<HTMLButtonElement>('download');
    const length = byId<HTMLSelectElement>('length');
    const formats = byId<HTMLFieldSetElement>('formats');
    const status = byId('renderStatus');
    const selected = () => formats.querySelector<HTMLInputElement>('input:checked')!.value as 'midi' | 'wav';
    const midi = formats.querySelector<HTMLInputElement>('[value=midi]')!;
    const wavRadio = formats.querySelector<HTMLInputElement>('[value=wav]')!;
    /** The foot of the dialog is out of sight in a low window. */
    const report = (...news: (string | Node)[]) => {
      status.replaceChildren(...news);
      status.scrollIntoView({ block: 'nearest' });
    };
    let restoreMidi = false;
    const refresh = () => {
      const live = length.value === 'recent';
      if (live && !midi.disabled) {
        restoreMidi = midi.checked;
        wavRadio.checked = true;
      } else if (!live && midi.disabled && restoreMidi) midi.checked = true;
      midi.disabled = live;
      const wav = selected() === 'wav';
      download.innerHTML = icon('Download') + (wav ? ' Download WAV' : ' Download MIDI');
      status.replaceChildren();
      byId('formatHelp').textContent = live && recent
        ? `What played just before you opened Share, including live changes. Stereo, ${recent.sampleRate / 1000} kHz, 16-bit.`
        : wav ? 'Stereo, 44.1 kHz, 16-bit. Includes your current mix.'
        : 'Separate MIDI tracks with tempo, dynamics and section markers.';
    };
    formats.onchange = length.onchange = refresh;
    let url = '';
    this.cancel = () => {
      abort.abort();
      if (url) URL.revokeObjectURL(url);
      if (take.word !== before) {
        this.notify(`${take.word?.toUpperCase() ?? mood} has the stage`, () => {
          this.runtime.setWord(before);
          this.changed();
          return true;
        });
      }
    };
    download.onclick = async () => {
      download.disabled = formats.disabled = length.disabled = true;
      download.innerHTML = icon('Loading') + ' Rendering…';
      report(`${this.runtime.snapshot().playing ? 'Playback continues. ' : ''}Close this window to cancel.`);
      const format = selected();
      const live = length.value === 'recent' && recent;
      const section = length.value === 'all' ? undefined : state.sectionIndex;
      const phrase = length.value === 'phrase' ? state.phraseIndex : undefined;
      try {
        const result = live ? { data: await encodeWav(live), fallback: false }
          : await renderTake({ type: 'render', recipe, format, section, phrase }, abort.signal, p => {
            download.innerHTML = icon('Loading') + ` Rendering ${Math.floor(p * 100)}%`;
          });
        if (abort.signal.aborted) return;
        if (url) URL.revokeObjectURL(url);
        url = URL.createObjectURL(new Blob([result.data], { type: format === 'wav' ? 'audio/wav' : 'audio/midi' }));
        const a = document.createElement('a');
        a.href = url;
        a.download = live ? `thang-live-${when}Z.wav` : filename(take, format, section === undefined ? '' : state.sectionType, phrase);
        a.textContent = 'Download again';
        refresh();
        report(result.fallback ? 'Used synthesized sounds for unavailable samples. ' : 'File ready. ', a);
        a.click();
      } catch (error) {
        if (!abort.signal.aborted) {
          refresh();
          report(error instanceof Error ? error.message : 'Could not render this take.');
        }
      } finally {
        download.disabled = formats.disabled = length.disabled = false;
        // Whatever is switched off lets go of the focus.
        if (this.dialog.open && document.activeElement === document.body) download.focus();
      }
    };
  }
}

const slug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Browsers leave ragged edges when a picture has to get much smaller at once. */
function shrink(picture: HTMLCanvasElement, width: number): HTMLCanvasElement {
  if (picture.width <= 2 * width) return picture;
  const small = document.createElement('canvas');
  small.width = picture.width / 2;
  small.height = picture.height / 2;
  small.getContext('2d')!.drawImage(picture, 0, 0, small.width, small.height);
  return shrink(small, width);
}

/** True once it is somewhere safe. */
async function savePicture(picture: HTMLCanvasElement, name: string): Promise<boolean> {
  const blob = await new Promise<Blob | null>(resolve => picture.toBlob(resolve));
  const file = new File([blob!], name, { type: 'image/png' });
  // Phones keep pictures in an album, and the share sheet knows the way there.
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    return navigator.share({ files: [file] }).then(() => true, () => false);
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
  return true;
}

function filename(take: Take, format: string, section: string, phrase?: number): string {
  const suffix = (section && '-' + section) + (phrase === undefined ? '' : '-' + (phrase + 1));
  return `thang-${slug(MOODS[take.mood].name)}-${take.tempo}bpm-${take.seed.toString(36)}-${take.generation + 1}${suffix}.${format === 'wav' ? 'wav' : 'mid'}`;
}
