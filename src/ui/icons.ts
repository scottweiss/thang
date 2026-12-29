/** Solid shapes that go with the letters, on a 24 by 24 grid. */
const ICONS = {
  Play: '<path d="M6 3.2v17.6L21 12z"/>',
  Pause: '<path d="M4.5 3.5h5.6v17H4.5zM13.9 3.5h5.6v17h-5.6z"/>',
  Loading: '<path d="M12 4a8 8 0 1 1-8 8" class="line"/>',
  Previous: '<path d="M4 4h3.4v16H4zM20.5 3.6v16.8L9.4 12z"/>',
  Next: '<path d="M20 4h-3.4v16H20zM3.5 3.6v16.8L14.6 12z"/>',
  Loop: '<path d="M4 12v-2a4 4 0 0 1 4-4h6.5M20 12v2a4 4 0 0 1-4 4H9.5" class="line"/><path d="M14 1v10l7.4-5zM10 13v10l-7.4-5z"/>',
  Dice: '<path d="M6 2h12a4 4 0 0 1 4 4v12a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V6a4 4 0 0 1 4-4zM7.4 5.4a2 2 0 1 0 0 4 2 2 0 1 0 0-4zM16.6 5.4a2 2 0 1 0 0 4 2 2 0 1 0 0-4zM12 10a2 2 0 1 0 0 4 2 2 0 1 0 0-4zM7.4 14.600000000000001a2 2 0 1 0 0 4 2 2 0 1 0 0-4zM16.6 14.600000000000001a2 2 0 1 0 0 4 2 2 0 1 0 0-4z"/>',
  Heart: '<path d="M12 20 4.7 12.7A4.7 4.7 0 0 1 11.3 6l.7.7.7-.7a4.7 4.7 0 0 1 6.6 6.7z" class="line"/>',
  Loved: '<path d="M12 21.5 3.6 13A6 6 0 0 1 12 4.5 6 6 0 0 1 20.4 13z"/>',
  Loud: '<path d="M2.5 8.5H7l6-5v17l-6-5H2.5zM15.5 8.5h2.7v7h-2.7zM20 5.5h2.7v13H20z"/>',
  Quiet: '<path d="M2.5 8.5H7l6-5v17l-6-5H2.5zM15.5 8.5h2.7v7h-2.7z"/>',
  Silent: '<path d="M2.5 8.5H7l6-5v17l-6-5H2.5z"/><path d="m16.5 9.5 5 5m0-5-5 5" class="line"/>',
  Grow: '<path d="M3 3h8.2L3 11.2zM21 21h-8.2l8.2-8.2zM21 3v8.2L12.8 3zM3 21v-8.2l8.2 8.2z"/>',
  Shrink: '<path d="M10.5 10.5H2.3l8.2-8.2zM13.5 13.5h8.2l-8.2 8.2zM13.5 10.5V2.3l8.2 8.2zM10.5 13.5v8.2l-8.2-8.2z"/>',
  Close: '<path d="m5 5 14 14M19 5 5 19" class="line"/>',
  Minus: '<path d="M4 12h16" class="line"/>',
  Plus: '<path d="M4 12h16M12 4v16" class="line"/>',
  Pencil: '<path d="m2.8 21.2 1.4-6.4L14.5 4.5l5 5L9.2 19.8zM15.9 3.1l1.2-1.2a2 2 0 0 1 2.8 0l2.2 2.2a2 2 0 0 1 0 2.8l-1.2 1.2z"/>',
  Trash: '<path d="M8.5 2h7v2.5h6V8h-19V4.5h6zM4 9.8h16L18.7 22H5.3zM9 12.5V19h1.8v-6.5zM13.2 12.5V19H15v-6.5z"/>',
  Microphone: '<path d="M12 1.8a4.2 4.2 0 0 1 4.2 4.2v5a4.2 4.2 0 0 1-8.4 0V6A4.2 4.2 0 0 1 12 1.8z"/><path d="M4.5 11.5a7.5 7.5 0 0 0 15 0M12 19v3.5" class="line thin"/>',
  Record: '<circle cx="12" cy="12" r="7.5"/>',
  Stop: '<path d="M5 5h14v14H5z"/>',
  Download: '<path d="M9 2.5h6v7h5.5L12 17.8 3.5 9.5H9zM3.5 19h17v3h-17z"/>',
  Check: '<path d="m4.5 12.5 5 5L20 6.5" class="line"/>',
  Link: '<path d="M9.5 14.5a4 4 0 0 0 5.7 0l4-4a4 4 0 0 0-5.7-5.7l-1.2 1.2M14.5 9.5a4 4 0 0 0-5.7 0l-4 4a4 4 0 0 0 5.7 5.7l1.2-1.2" class="line thin"/>',
  Poster: '<path d="M4 1.5h16v21H4zM9 6.2a2 2 0 1 0 0 4 2 2 0 1 0 0-4zM15 6.2a2 2 0 1 0 0 4 2 2 0 1 0 0-4zM7.5 13.2v1.6a4.5 4.5 0 0 0 9 0v-1.6z"/>',
  Plug: '<path d="M12 2.5a9.5 9.5 0 1 1 0 19 9.5 9.5 0 1 1 0-19zM6.6 11.2a1.5 1.5 0 1 0 0 3 1.5 1.5 0 1 0 0-3zM17.4 11.2a1.5 1.5 0 1 0 0 3 1.5 1.5 0 1 0 0-3zM8.2 6.7a1.5 1.5 0 1 0 0 3 1.5 1.5 0 1 0 0-3zM15.8 6.7a1.5 1.5 0 1 0 0 3 1.5 1.5 0 1 0 0-3z"/>',
  Reset: '<path d="M5.5 7.5A8 8 0 1 1 4 12.5" class="line"/><path d="M2.5 2.5v8.3h8.3z"/>',
};

export type Icon = keyof typeof ICONS;

export function icon(name: Icon, size = 18): string {
  return `<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;
}

export function iconButton(id: string, label: string, symbol: Icon, size = 20, style = ''): string {
  return `<button type="button" class="slab ${style}" id="${id}" aria-label="${label}" title="${label}">${icon(symbol, size)}</button>`;
}

export function setButton(button: HTMLButtonElement, label: string, symbol: Icon, size = 20) {
  if (button.title === label) return;
  button.title = label;
  button.setAttribute('aria-label', label);
  button.innerHTML = icon(symbol, size);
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
