import { decodeTake, encodeTake, type Take } from '../engine2/take';
import type { Engine2Runtime } from '../engine2/runtime';
import { renderTake } from '../export/request';
import { encodeWav, softenEdges } from '../export/wav';
import { recentMix } from '../strudel/bridge';
import type { NoteName } from '../types';
import { noteIndex } from '../theory/scales';
import { HOOK_STEPS } from '../engine2/hook';
import { thumbnail } from './hook';
import { byId, fillRange, icon, iconButton } from './icons';
import { MOODS, moodMark } from './moods';
import { readLibrary, saveLibrary, type Saved } from './library';

const NOTES: NoteName[] = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];

export type Notify = (message: string, undo?: () => void) => void;

export class Dialogs {
  private dialog = byId<HTMLDialogElement>('modal');
  private body = byId('modalContent');
  private cancel?: () => void;

  constructor(private runtime: Engine2Runtime, private changed: () => void, private notify: Notify) {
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

  private show(title: string, html: string) {
    byId('modalTitle').textContent = title;
    this.body.innerHTML = html;
    if (!this.dialog.open) this.dialog.showModal();
  }

  shortcuts() {
    const shortcuts = [
      ['Play or pause', 'Space'], ['Previous / next phrase', '← →'], ['Next section', 'S'],
      ['Loop section', 'L'], ['Generate new take', 'N'], ['Save take', 'B'],
      ['Mixer / moods', 'M'], ['Score / moods', 'G'], ['Hook / moods', 'T'], ['Vary current phrase', 'R'],
      ['Toggle immersive view', 'F'], ['Close view', 'Esc'], ['Show shortcuts', '?'],
    ];
    this.show('Keyboard shortcuts', `<dl class="hotkeys">${shortcuts.map(([name, key]) =>
      `<div><dt>${name}</dt><dd><kbd>${key}</kbd></dd></div>`).join('')}</dl>
      <p class="footnote">Use the keys marked on each mood to switch directly. C also skips to the next phrase.
      While Hook is open, A to ' and Z X C play notes instead.</p>`);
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
          `<option value="${root}" ${noteIndex(take.root) === noteIndex(root) ? 'selected' : ''}>${root.replace('#', '♯').replace('b', '♭')} ${scaleType}</option>`
        ).join('')}</select>
      </div>
      <div class="tune-label"><label for="swing">Swing</label><output id="swingText"></output></div>
      <input type="range" id="swing" min="0" max="35" value="${Math.round(take.swing * 100)}">
      <div class="dialog-actions"><button class="secondary" id="tap">Tap tempo</button>
        <button class="primary" id="done">Done</button></div></div>`);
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

  library() {
    const items = readLibrary();
    this.show('Saved takes', items.length
      ? '<p class="footnote">Saved in this browser. Open a take to play it or share its link.</p><div id="savedList"></div>'
      : `<div class="empty-state">${icon('Heart', 32)}<h3>No saved takes yet</h3><p>Use the heart next to a mood to save the music and your mix in this browser.</p></div>`);
    for (const item of items) {
      const take = decodeTake(item.recipe)!;
      const row = document.createElement('div');
      row.className = 'saved-row';
      row.style.setProperty('--art', MOODS[take.mood].accent);
      row.innerHTML = `<button class="open-take">${moodMark(take.mood)}<span><strong></strong>
        <small>${MOODS[take.mood].name} · ${take.root} · ${take.tempo} BPM</small></span>${take.hook ? `<i class="saved-hook" title="Built on your hook">${thumbnail([take.hook], HOOK_STEPS)}</i>` : ''}</button>
        ${iconButton('', 'Rename take', 'Pencil', 16)}${iconButton('', 'Remove take', 'Trash2', 16)}`;
      row.querySelector('strong')!.textContent = item.name;
      const [open, edit, remove] = row.querySelectorAll('button');
      edit.removeAttribute('id');
      remove.removeAttribute('id');
      open.onclick = () => {
        this.runtime.load(take);
        this.changed();
        this.dialog.close();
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
        this.notify('Take removed', () => {
          saveLibrary([item, ...readLibrary().filter(saved => saved.recipe !== item.recipe)]);
          this.changed();
        });
      };
      byId('savedList').append(row);
    }
  }

  private rename(item: Saved) {
    this.show('Rename take', `<form id="rename">
      <label for="name">Name</label>
      <input id="name" required maxlength="60" autocomplete="off">
      <div class="dialog-actions"><button type="button" class="secondary" id="back">Cancel</button>
      <button type="submit" class="primary">Save</button></div></form>`);
    const name = byId<HTMLInputElement>('name');
    name.value = item.name;
    name.select();
    byId('back').onclick = () => this.library();
    byId('rename').onsubmit = e => {
      e.preventDefault();
      if (!name.value.trim()) return;
      const items = readLibrary().map(i => i.recipe === item.recipe ? { ...i, name: name.value.trim() } : i);
      if (saveLibrary(items)) this.library();
      else {
        this.dialog.close();
        this.notify('Could not rename this take.');
      }
    };
  }

  export() {
    // Capture both the take and selection now. They can advance while the dialog is open.
    const take = this.runtime.take();
    const state = this.runtime.snapshot();
    const recent = recentMix();
    const seconds = recent ? recent.length / recent.sampleRate : 0;
    const when = new Date().toISOString().slice(0, 19).replaceAll(':', '-');
    if (recent) softenEdges(recent);
    const recipe = encodeTake(take);
    const link = location.origin + location.pathname + '#' + recipe;
    const count = this.runtime.sections().reduce((sum, s) => sum + s.shape.bars, 0);
    const info = `${MOODS[take.mood].name} · ${take.root} ${state.key.scaleType} · ${take.tempo} BPM`;
    this.show('Export take', `<p class="footnote">${info}</p>
      <button class="copy-link secondary" id="copy">${icon('Link2')} Copy endless playback link</button>
      <input id="copyText" hidden readonly aria-label="Playback link">
      <div class="or"><span>or download</span></div>
      <label for="length">Range</label>
      <select id="length">
        <option value="all">Full arrangement · ${count} bars</option>
        <option value="section">Current section · ${state.sectionType} · ${state.phrasesInSection * 4} bars</option>
        <option value="phrase">Current loop · 4 bars</option>
        ${recent ? `<option value="recent">Live mix · last ${Number(seconds.toFixed(seconds < 1 ? 2 : 1))} s</option>` : ''}
      </select>
      <fieldset id="formats"><legend>Format</legend>
        <label><input type="radio" name="format" value="wav" checked>${icon('Waves')} WAV audio</label>
        <label><input type="radio" name="format" value="midi">${icon('Piano')} MIDI tracks</label>
      </fieldset>
      <p class="footnote" id="formatHelp">Stereo, 44.1 kHz, 16-bit. Includes your current mix.</p>
      <button id="download" class="primary wide">${icon('Download')} Download WAV</button>
      <div id="renderStatus" role="status"></div>`);
    const copy = byId('copy');
    copy.onclick = async () => {
      try {
        await navigator.clipboard.writeText(link);
        copy.innerHTML = icon('Check') + ' Link copied';
      } catch {
        const field = byId<HTMLInputElement>('copyText');
        field.value = link;
        field.hidden = false;
        field.select();
      }
    };
    const download = byId<HTMLButtonElement>('download');
    const length = byId<HTMLSelectElement>('length');
    const formats = byId<HTMLFieldSetElement>('formats');
    const status = byId('renderStatus');
    const selected = () => formats.querySelector<HTMLInputElement>('input:checked')!.value as 'midi' | 'wav';
    const midi = formats.querySelector<HTMLInputElement>('[value=midi]')!;
    const wavRadio = formats.querySelector<HTMLInputElement>('[value=wav]')!;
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
        ? `What played just before you opened Export, including live changes. Stereo, ${recent.sampleRate / 1000} kHz, 16-bit.`
        : wav ? 'Stereo, 44.1 kHz, 16-bit. Includes your current mix.'
        : 'Separate MIDI tracks with tempo, dynamics and section markers.';
    };
    formats.onchange = length.onchange = refresh;
    const abort = new AbortController();
    let url = '';
    this.cancel = () => {
      abort.abort();
      if (url) URL.revokeObjectURL(url);
    };
    download.onclick = async () => {
      download.disabled = formats.disabled = length.disabled = true;
      download.innerHTML = icon('LoaderCircle') + ' Rendering…';
      status.textContent = 'Playback continues. Close this window to cancel.';
      const format = selected();
      const live = length.value === 'recent' && recent;
      const section = length.value === 'all' ? undefined : state.sectionIndex;
      const phrase = length.value === 'phrase' ? state.phraseIndex : undefined;
      try {
        const result = live ? { data: await encodeWav(live), fallback: false }
          : await renderTake({ type: 'render', recipe, format, section, phrase }, abort.signal, p => {
            download.innerHTML = icon('LoaderCircle') + ` Rendering ${Math.floor(p * 100)}%`;
          });
        if (abort.signal.aborted) return;
        if (url) URL.revokeObjectURL(url);
        url = URL.createObjectURL(new Blob([result.data], { type: format === 'wav' ? 'audio/wav' : 'audio/midi' }));
        const a = document.createElement('a');
        a.href = url;
        a.download = live ? `thang-live-${when}Z.wav` : filename(take, format, section === undefined ? '' : state.sectionType, phrase);
        a.textContent = 'Download again';
        refresh();
        status.textContent = result.fallback ? 'Used synthesized sounds for unavailable samples. ' : 'File ready. ';
        status.append(a);
        a.click();
      } catch (error) {
        if (!abort.signal.aborted) {
          refresh();
          status.textContent = error instanceof Error ? error.message : 'Could not render this take.';
        }
      } finally {
        download.disabled = formats.disabled = length.disabled = false;
      }
    };
  }
}

function filename(take: Take, format: string, section: string, phrase?: number): string {
  const suffix = (section && '-' + section) + (phrase === undefined ? '' : '-' + (phrase + 1));
  const mood = MOODS[take.mood].name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  return `thang-${mood}-${take.tempo}bpm-${take.seed.toString(36)}-${take.generation + 1}${suffix}.${format === 'wav' ? 'wav' : 'mid'}`;
}
