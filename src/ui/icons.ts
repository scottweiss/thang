import {
  createElement, AudioWaveform, CircleDot, Mic, Square, Usb, Check, ChevronDown, Dices, Download,
  Heart, Infinity as Endless, Keyboard, ListMusic, Sparkles, Library, Link2, LoaderCircle, Maximize, Metronome,
  Minimize, Minus, Music2, Pause, Pencil, Piano, Play, Plus, Repeat, RotateCcw,
  Shuffle, SkipBack, SkipForward, SlidersHorizontal, LayoutGrid, Trash2, Volume1, Volume2, VolumeX,
  Waves, X,
} from 'lucide';

const ICONS = {
  AudioWaveform, CircleDot, Mic, Square, Usb, Check, ChevronDown, Dices, Download, Heart, Endless, Keyboard,
  ListMusic, Sparkles, Library, Link2, LoaderCircle, Maximize, Metronome, Minimize, Minus, Music2,
  Pause, Pencil, Piano, Play, Plus, Repeat, RotateCcw, Shuffle, SkipBack, SkipForward, SlidersHorizontal,
  LayoutGrid, Trash2, Volume1, Volume2, VolumeX, Waves, X,
};

export type Icon = keyof typeof ICONS;

export function icon(name: Icon, size = 18, fill = false): string {
  return createElement(ICONS[name], {
    'aria-hidden': 'true', width: size, height: size, 'stroke-width': 1.85,
    fill: fill ? 'currentColor' : 'none',
  }).outerHTML;
}

export function iconButton(id: string, label: string, symbol: Icon, size = 19, fill = false): string {
  return `<button type="button" class="icon-btn" id="${id}" aria-label="${label}" title="${label}">${icon(symbol, size, fill)}</button>`;
}

export function setButton(button: HTMLButtonElement, label: string, symbol: Icon, size = 19, fill = false) {
  if (button.title === label) return;
  button.title = label;
  button.setAttribute('aria-label', label);
  button.innerHTML = icon(symbol, size, fill);
}

export function byId<T extends HTMLElement = HTMLElement>(id: string) {
  return document.getElementById(id) as T;
}

export function fillRange(range: HTMLInputElement): void {
  const min = Number(range.min);
  const pct = 100 * (range.valueAsNumber - min) / (Number(range.max) - min);
  range.style.setProperty('--fill', `${pct}%`);
}

export function formatTime(elapsed: number): string {
  const pad = (value: number) => String(Math.floor(value)).padStart(2, '0');
  const hours = Math.floor(elapsed / 3600);
  return `${hours ? hours + ':' : ''}${pad(elapsed / 60 % 60)}:${pad(elapsed % 60)}`;
}
