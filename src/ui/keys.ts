import { HIGH_STEP, LOW_STEP } from '../engine2/hook';

/** The home row plays the scale up from the tonic. Z X C lead up to it.
 * Physical positions, so the shape under the hand is the same everywhere. */
const CODES: Record<string, number> = {
  KeyZ: -3, KeyX: -2, KeyC: -1, KeyA: 0, KeyS: 1, KeyD: 2, KeyF: 3, KeyG: 4, KeyH: 5,
  KeyJ: 6, KeyK: 7, KeyL: 8, Semicolon: 9, Quote: 10,
};
const CAPS = Object.fromEntries(Object.entries(CODES).map(([code, step]) =>
  [step, code === 'Semicolon' ? ';' : code === 'Quote' ? "'" : code.slice(3)]));

export interface Player {
  press(id: string, step: number, velocity?: number): void;
  release(id: string): void;
  /** The scale step closest to an absolute pitch in the current key. */
  stepOf(midi: number): number;
}

/** One column of keys that lines up with the rows of the roll. A finger can
 * slide across them, and the computer keyboard or a MIDI device play too. */
export class Keys {
  private buttons = new Map<number, HTMLButtonElement>();
  private pointers = new Map<number, number>();
  private down = new Map<string, number>();
  private midi?: MIDIAccess;

  constructor(element: HTMLElement, private player: Player) {
    for (let step = HIGH_STEP; step >= LOW_STEP; step--) {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.step = String(step);
      // The roll next door is the keyboard stop. These keys have letters.
      button.tabIndex = -1;
      button.innerHTML = `<span></span><kbd aria-hidden="true">${CAPS[step]}</kbd>`;
      this.buttons.set(step, button);
      element.append(button);
    }
    element.addEventListener('pointerdown', event => {
      if (event.button) return;
      const step = this.under(event);
      if (step === undefined) return;
      // Let a sliding finger reach the neighbors.
      (event.target as Element).releasePointerCapture?.(event.pointerId);
      this.pointers.set(event.pointerId, step);
      this.play(`pointer${event.pointerId}`, step);
    });
    window.addEventListener('pointermove', event => {
      const last = this.pointers.get(event.pointerId);
      if (last === undefined) return;
      const step = this.under(event);
      if (step === undefined || step === last) return;
      this.pointers.set(event.pointerId, step);
      this.play(`pointer${event.pointerId}`, step);
    });
    for (const type of ['pointerup', 'pointercancel'] as const) {
      window.addEventListener(type, event => {
        if (this.pointers.delete(event.pointerId)) this.stop(`pointer${event.pointerId}`);
      });
    }
    // A click with no pointer comes from a screen reader or from Enter.
    element.addEventListener('click', event => {
      const step = (event.target as Element).closest<HTMLElement>('[data-step]')?.dataset.step;
      if (event.detail || step === undefined) return;
      this.play('click', Number(step));
      setTimeout(() => this.stop('click'), 260);
    });
    window.addEventListener('keyup', event => this.stop(event.code));
    window.addEventListener('blur', () => this.silence());
  }

  private under(event: PointerEvent): number | undefined {
    const step = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>('[data-step]')?.dataset.step;
    return step === undefined ? undefined : Number(step);
  }

  private play(id: string, step: number, velocity?: number): void {
    this.lift(id);
    this.down.set(id, step);
    this.buttons.get(step)?.classList.add('down');
    this.player.press(id, step, velocity);
  }

  private lift(id: string): void {
    const step = this.down.get(id);
    if (step === undefined) return;
    this.down.delete(id);
    if (![...this.down.values()].includes(step)) this.buttons.get(step)?.classList.remove('down');
  }

  private stop(id: string): void {
    if (!this.down.has(id)) return;
    this.lift(id);
    this.player.release(id);
  }

  silence(): void {
    this.pointers.clear();
    for (const id of [...this.down.keys()]) this.stop(id);
  }

  /** True when the key belongs to the instrument and not to a shortcut. */
  key(event: KeyboardEvent): boolean {
    const step = CODES[event.code];
    if (step === undefined) return false;
    if (!event.repeat && !this.down.has(event.code)) this.play(event.code, step);
    return true;
  }

  label(names: (step: number) => string, chord: ReadonlySet<number>): void {
    for (const [step, button] of this.buttons) {
      const name = names(step);
      const text = button.firstElementChild!;
      if (text.textContent !== name) text.textContent = name;
      button.classList.toggle('home', step % 7 === 0);
      button.classList.toggle('chord', chord.has(step));
    }
  }

  /** The step the band is playing. */
  light(step?: number): void {
    for (const [own, button] of this.buttons) button.classList.toggle('lit', own === step);
  }

  async connect(changed: (devices: number) => void): Promise<number> {
    this.midi ??= await navigator.requestMIDIAccess();
    const { midi } = this;
    const bind = () => {
      const inputs = [...midi.inputs.values()].filter(input => input.state === 'connected');
      for (const input of inputs) input.onmidimessage = this.message;
      return inputs.length;
    };
    midi.onstatechange = () => changed(bind());
    return bind();
  }

  private message = ({ data }: MIDIMessageEvent): void => {
    if (!data) return;
    const [status, note, velocity] = data;
    const id = `midi${status & 15}-${note}`;
    if ((status & 0xf0) === 0x90 && velocity) this.play(id, this.player.stepOf(note), velocity / 127);
    else if ((status & 0xf0) === 0x80 || (status & 0xf0) === 0x90) this.stop(id);
  };
}
