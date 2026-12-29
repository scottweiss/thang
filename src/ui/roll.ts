import { HIGH_STEP, HOOK_STEPS, LOW_STEP, normalizeHook, type Hook } from '../engine2/hook';
import type { Tune, TuneNote } from '../engine2/types';
import type { Frame } from '../listen/pitch';

export const ROWS = HIGH_STEP - LOW_STEP + 1;

export interface RollActions {
  /** Step, or null when the finger lifts. */
  preview(step: number | null): void;
  commit(hook: Hook): void;
  name(step: number): string;
}

interface Drag {
  mode: 'create' | 'move' | 'resize';
  note: TuneNote;
  rest: Hook;
  grab: number;
  moved: boolean;
  stretched?: boolean;
}

export interface RollScene {
  ink: string;
  face: string;
  wall: string;
  /** Steps that belong to the chord of the moment. */
  chord: ReadonlySet<number>;
  /** What the band makes of the hook right now, and where it is, in sixteenths. */
  tune?: Tune;
  position?: number;
}

/** Two bars by fourteen steps. The pointer draws, drags, stretches and
 * removes notes. The keyboard does the same with a cursor. */
export class Roll {
  private canvas = document.createElement('canvas');
  private live = document.createElement('p');
  private ctx = this.canvas.getContext('2d')!;
  private hook: Hook = [];
  private draft?: Hook;
  private drag?: Drag;
  private hover?: { at: number; step: number };
  private cursor = { at: 0, step: 4 };
  private scene: RollScene = { ink: '#000000', face: '#000000', wall: '#ffffff', chord: new Set() };
  private frames?: readonly Frame[];
  private center = 60;
  private revealed = -Infinity;
  private width = 0;
  private height = 0;
  private reduced = matchMedia('(prefers-reduced-motion: reduce)');

  constructor(readonly element: HTMLElement, private actions: RollActions) {
    this.canvas.setAttribute('aria-hidden', 'true');
    this.live.className = 'visually-hidden';
    this.live.setAttribute('aria-live', 'polite');
    element.append(this.canvas, this.live);
    new ResizeObserver(() => this.resize()).observe(element);
    element.addEventListener('pointerdown', this.down);
    element.addEventListener('pointermove', this.move);
    element.addEventListener('pointerup', this.up);
    element.addEventListener('pointercancel', () => this.abandon());
    element.addEventListener('pointerleave', () => { this.hover = undefined; this.draw(); });
    element.addEventListener('keydown', this.key);
    element.addEventListener('focus', () => this.draw());
    element.addEventListener('blur', () => { this.actions.preview(null); this.draw(); });
  }

  set(hook: Hook | undefined, reveal = false): void {
    this.hook = hook ?? [];
    this.abandon();
    if (reveal && !this.reduced.matches) this.revealed = performance.now();
    this.draw();
  }

  show(scene: RollScene): void {
    this.scene = scene;
    this.draw();
  }

  /** The raw voice, while someone hums. It fades as the notes take over. */
  trace(frames?: readonly Frame[]): void {
    this.frames = frames;
    this.draw();
  }

  /** Whether notes are still arriving after a take. */
  get animating(): boolean {
    return performance.now() - this.revealed < 1500;
  }

  private resize(): void {
    const { clientWidth, clientHeight } = this.element;
    if (!clientWidth || !clientHeight) return;
    const scale = Math.min(3, devicePixelRatio);
    this.width = clientWidth;
    this.height = clientHeight;
    this.canvas.width = Math.round(clientWidth * scale);
    this.canvas.height = Math.round(clientHeight * scale);
    this.ctx.setTransform(scale, 0, 0, scale, 0, 0);
    this.draw();
  }

  private place(event: PointerEvent): { x: number; at: number; step: number } {
    const box = this.element.getBoundingClientRect();
    const x = (event.clientX - box.left - this.element.clientLeft) / this.width * HOOK_STEPS;
    const row = Math.floor((event.clientY - box.top - this.element.clientTop) / this.height * ROWS);
    return {
      x,
      at: Math.max(0, Math.min(HOOK_STEPS - 1, Math.floor(x))),
      step: Math.max(LOW_STEP, Math.min(HIGH_STEP, HIGH_STEP - row)),
    };
  }

  private noteAt(at: number, step: number): TuneNote | undefined {
    return this.hook.find(n => n.step === step && at >= n.at && at < n.at + n.len);
  }

  /** The last few pixels of a note stretch it. */
  private edge(note: TuneNote, x: number): boolean {
    const grip = Math.min(note.len * 0.4, 9 / this.width * HOOK_STEPS);
    return x > note.at + note.len - grip;
  }

  private down = (event: PointerEvent): void => {
    if (event.button || this.frames) return;
    const { x, at, step } = this.place(event);
    const note = this.noteAt(at, step);
    this.element.setPointerCapture(event.pointerId);
    this.drag = note
      ? { mode: this.edge(note, x) ? 'resize' : 'move', note: { ...note }, rest: this.hook.filter(n => n !== note), grab: at - note.at, moved: false }
      : { mode: 'create', note: { at, len: Math.min(2, HOOK_STEPS - at), step }, rest: this.hook, grab: 0, moved: true };
    this.cursor = { at, step };
    if (!note) this.draft = normalizeHook([...this.drag.rest, this.drag.note]);
    this.actions.preview(step);
    this.draw();
  };

  private move = (event: PointerEvent): void => {
    const { x, at, step } = this.place(event);
    const { drag } = this;
    if (!drag) {
      const note = this.noteAt(at, step);
      this.element.style.cursor = this.frames ? 'default' : note ? this.edge(note, x) ? 'ew-resize' : 'grab' : 'crosshair';
      if (event.pointerType !== 'touch' && (this.hover?.at !== at || this.hover.step !== step)) {
        this.hover = { at, step };
        this.draw();
      }
      return;
    }
    const { note } = drag;
    const before = { ...note };
    if (drag.mode === 'move') note.at = Math.max(0, Math.min(HOOK_STEPS - 1, at - drag.grab));
    else if (at !== note.at || drag.stretched || drag.mode === 'resize') {
      // A new note starts out as an eighth. From the first stretch it is exact.
      drag.stretched = true;
      note.len = Math.max(1, at + 1 - note.at);
    }
    if (drag.mode !== 'resize') note.step = step;
    if (note.at === before.at && note.len === before.len && note.step === before.step) return;
    drag.moved = true;
    this.draft = normalizeHook([...drag.rest, note]);
    if (note.step !== before.step) this.actions.preview(note.step);
    this.draw();
  };

  private up = (): void => {
    const { drag, draft } = this;
    if (!drag) return;
    this.actions.preview(null);
    this.drag = this.draft = undefined;
    this.hook = drag.moved ? draft! : drag.rest;
    this.draw();
    this.actions.commit(this.hook);
  };

  private abandon(): void {
    if (!this.drag) return;
    this.actions.preview(null);
    this.drag = this.draft = undefined;
    this.draw();
  }

  private key = (event: KeyboardEvent): void => {
    if (event.ctrlKey || event.metaKey || event.altKey || this.frames) return;
    const { cursor } = this;
    const note = this.noteAt(cursor.at, cursor.step);
    const change = (notes: TuneNote[]) => {
      this.hook = normalizeHook(notes);
      this.actions.commit(this.hook);
    };
    const rest = this.hook.filter(n => n !== note);
    switch (event.key) {
      case 'ArrowLeft': case 'ArrowRight': {
        const by = event.key === 'ArrowRight' ? 1 : -1;
        if (event.shiftKey && note) change([...rest, { ...note, len: Math.max(1, Math.min(HOOK_STEPS - note.at, note.len + by)) }]);
        else if (!event.shiftKey) cursor.at = Math.max(0, Math.min(HOOK_STEPS - 1, cursor.at + by));
        break;
      }
      case 'ArrowUp': case 'ArrowDown': {
        const step = Math.max(LOW_STEP, Math.min(HIGH_STEP, cursor.step + (event.key === 'ArrowUp' ? 1 : -1)));
        if (event.shiftKey && note && step !== note.step) {
          change([...rest, { ...note, step }]);
          this.tap(step);
        }
        if (note || !event.shiftKey) cursor.step = step;
        break;
      }
      case 'Home': cursor.at = 0; break;
      case 'End': cursor.at = HOOK_STEPS - 1; break;
      case 'Enter':
        if (event.repeat) break;
        if (note) change(rest);
        else {
          change([...rest, { at: cursor.at, len: Math.min(2, HOOK_STEPS - cursor.at), step: cursor.step }]);
          this.tap(cursor.step);
        }
        break;
      case 'Delete': case 'Backspace': if (note) change(rest); break;
      default: return;
    }
    event.preventDefault();
    this.live.textContent = this.describe();
    this.draw();
  };

  private tap(step: number): void {
    this.actions.preview(step);
    setTimeout(() => { if (!this.drag) this.actions.preview(null); }, 180);
  }

  private describe(): string {
    const { at, step } = this.cursor;
    const note = this.noteAt(at, step);
    const part = ['', ' and a quarter', ' and a half', ' and three quarters'][at % 4];
    return `Bar ${Math.floor(at / 16) + 1}, beat ${Math.floor(at % 16 / 4) + 1}${part}, ${this.actions.name(step)}`
      + (note ? `, note of ${note.len} sixteenth${note.len === 1 ? '' : 's'}` : ', empty');
  }

  private draw(): void {
    const { ctx, width: w, height: h, scene } = this;
    if (!w) return;
    const cell = w / HOOK_STEPS;
    const row = h / ROWS;
    const y = (step: number) => (HIGH_STEP - step) * row;
    ctx.clearRect(0, 0, w, h);
    for (let step = LOW_STEP; step <= HIGH_STEP; step++) {
      ctx.globalAlpha = scene.chord.has(step) ? 0.2 : 0.09;
      ctx.fillStyle = scene.ink;
      ctx.fillRect(0, y(step) + 1, w, row - 2);
    }
    // Beats are cut out of the rows, like the slits in the letters.
    const dot = 1 / Math.max(1, devicePixelRatio);
    for (let i = 1; i < HOOK_STEPS; i++) {
      const wide = i % 16 === 0 ? 5 : i % 4 === 0 ? 2 : Math.max(0.5, dot);
      // Half a dot of a hairline is nothing at all.
      ctx.clearRect(Math.round((i * cell - wide / 2) / dot) * dot, 0, wide, h);
    }
    ctx.globalAlpha = 1;

    const notes = this.draft ?? this.hook;
    const { tune, position } = scene;
    if (tune && position !== undefined && !this.drag && !this.frames) {
      // The band's current version of the tune, behind the original.
      const from = position < HOOK_STEPS ? 0 : HOOK_STEPS;
      ctx.strokeStyle = scene.ink;
      ctx.lineWidth = 1.5;
      for (const [line, alpha] of [[tune.lead, 0.75], [tune.answer, 0.45]] as const) {
        for (const n of line) {
          const left = Math.max(n.at, from) - from;
          const right = Math.min(n.at + n.len - from, HOOK_STEPS);
          if (right <= left || left >= HOOK_STEPS) continue;
          ctx.globalAlpha = alpha * (position >= n.at && position < n.at + n.len ? 1 : 0.55);
          this.pill(left * cell + 1.5, y(n.step) + 2.5, (right - left) * cell - 3, row - 5);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = scene.ink;
      ctx.fillRect((position - from) * cell - 1, 0, 2, h);
      ctx.globalAlpha = 1;
    }

    if (this.hover && !this.drag && !this.frames && !this.noteAt(this.hover.at, this.hover.step)) {
      ctx.globalAlpha = 0.3;
      ctx.fillStyle = scene.ink;
      this.pill(this.hover.at * cell + 1, y(this.hover.step) + 1.5, Math.min(2, HOOK_STEPS - this.hover.at) * cell - 2, row - 3);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    const since = performance.now() - this.revealed;
    const held = this.drag?.note;
    notes.forEach((n, i) => {
      const age = Math.min(1, Math.max(0, (since - 120 - i * 38) / 240));
      if (!age) return;
      const swell = 1 + 0.35 * Math.sin(Math.PI * age) * (since < 3000 ? 1 : 0);
      const active = held && n.at === held.at && n.step === held.step;
      const tall = (row - 3) * swell;
      ctx.globalAlpha = age;
      ctx.fillStyle = active ? scene.face : scene.ink;
      this.pill(n.at * cell + 1, y(n.step) + (row - tall) / 2, Math.max(3, n.len * cell - 2), tall);
      ctx.fill();
      // A grip, so it is clear that the end can be dragged.
      if (n.len * cell > 16) {
        ctx.fillStyle = scene.wall;
        ctx.fillRect((n.at + n.len) * cell - 7, y(n.step) + row * 0.28, 2, row * 0.44);
      }
    });
    ctx.globalAlpha = 1;

    if (this.frames) this.drawVoice(this.frames, row, 1);
    if (document.activeElement === this.element && this.element.matches(':focus-visible')) {
      ctx.strokeStyle = scene.ink;
      ctx.lineWidth = 3;
      ctx.strokeRect(this.cursor.at * cell + 1, y(this.cursor.step) + 1, cell - 2, row - 2);
    }
  }

  private pill(x: number, y: number, w: number, h: number): void {
    this.ctx.beginPath();
    this.ctx.roundRect(x, y, Math.max(1, w), Math.max(1, h), Math.min(4, w / 2, h / 2));
  }

  /** Pitch over time, kept in the middle of the grid whoever is singing. */
  private drawVoice(frames: readonly Frame[], row: number, alpha: number): void {
    const { ctx, width: w, height: h, scene } = this;
    const heard = frames.filter(f => f.clarity > 0.8 && f.level > -52);
    if (!heard.length) return;
    const pitches = heard.map(f => f.midi).sort((a, b) => a - b);
    const middle = pitches[pitches.length >> 1];
    this.center += (middle - this.center) * (Math.abs(middle - this.center) > 9 ? 1 : 0.08);
    const span = Math.max(6, frames[frames.length - 1].time + 0.4);
    const start = Math.max(0, heard[0].time - 0.25);
    const x = (time: number) => (time - start) / (span - start) * w;
    const y = (midi: number) => h / 2 - (midi - this.center) * row / 1.71;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.lineCap = ctx.lineJoin = 'round';
    for (const [width, strength] of [[13, 0.2], [5, 1]] as const) {
      ctx.beginPath();
      let last: Frame | undefined;
      for (const f of heard) {
        const joined = last && f.time - last.time < 0.06 && Math.abs(f.midi - last.midi) < 3;
        if (joined) ctx.lineTo(x(f.time), y(f.midi));
        else ctx.moveTo(x(f.time), y(f.midi));
        last = f;
      }
      ctx.globalAlpha = alpha * strength;
      ctx.strokeStyle = scene.ink;
      ctx.lineWidth = width;
      ctx.stroke();
    }
    const now = frames[frames.length - 1];
    const head = heard[heard.length - 1];
    if (now.time - head.time < 0.12) {
      ctx.globalAlpha = 1;
      ctx.fillStyle = scene.ink;
      ctx.beginPath();
      ctx.arc(x(head.time), y(head.midi), 8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
