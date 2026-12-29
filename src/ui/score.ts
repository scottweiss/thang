import type { Engine2Runtime, RuntimeState } from '../engine2/runtime';
import type { Section } from '../engine2/types';
import { phraseChords } from '../engine2/harmony';

/** A compact lead sheet. The same chord symbols drive the player readout,
 * the selection and each bar, including when the arrangement changes. */
export class Score {
  private sections?: Section[];
  private root = '';
  private active?: HTMLButtonElement;
  private bar = -1;

  constructor(private panel: HTMLElement, private runtime: Engine2Runtime) {
    panel.addEventListener('click', event => {
      const button = (event.target as Element).closest<HTMLButtonElement>('[data-phrase]');
      if (button) runtime.seek(Number(button.dataset.part), Number(button.dataset.phrase));
    });
  }

  render(state: RuntimeState) {
    const sections = this.runtime.sections();
    if (this.sections !== sections || this.root !== state.key.root) {
      const focus = this.panel.contains(document.activeElement) ? (document.activeElement as HTMLElement).id : '';
      const { edits } = this.runtime.take();
      this.root = state.key.root;
      this.sections = sections;
      this.active = undefined;
      let bar = 1;
      const rows = sections.map((section, i) => {
        const title = section.type[0].toUpperCase() + section.type.slice(1);
        const phrases = section.phrases.map((phrase, j) => {
          const chords = phraseChords(phrase, state.key);
          const changed = edits[`${i}${j}`] !== undefined;
          const start = bar;
          bar += phrase.bars;
          const notes = chords.map((chord, n) => `<span>${chord === chords[n - 1] ? '–' : chord}</span>`).join('');
          return `<button class="slab phrase${changed ? ' edited' : ''}" id="phrase-${i}-${j}" data-part="${i}" data-phrase="${j}"
            aria-label="${title} phrase ${j + 1}, bars ${start} to ${bar - 1}, ${chords.join(', ')}${changed ? ', varied' : ''}"
            aria-pressed="false">
            <small>${start}</small>${notes}
          </button>`;
        }).join('');
        return `<div class="score-part" style="--bars:${section.shape.bars}"><h3>${title}</h3><div>${phrases}</div></div>`;
      }).join('');
      this.panel.innerHTML = `<div class="score-sheet">${rows}</div><div class="panel-foot score-footer">
        <p>Pass ${state.generation + 1}, ${bar - 1} bars. Select four bars to cue them. Variations last for this pass.</p></div>`;
      if (focus) document.getElementById(focus)?.focus({ preventScroll: true });
    }
    const id = `phrase-${state.sectionIndex}-${state.phraseIndex}`;
    if (this.active?.id !== id) {
      this.active?.setAttribute('aria-pressed', 'false');
      this.active?.querySelector('[aria-current]')?.removeAttribute('aria-current');
      this.active = document.getElementById(id) as HTMLButtonElement;
      this.active.setAttribute('aria-pressed', 'true');
      this.bar = -1;
    }
    const current = Math.floor(state.phrasePosition);
    if (this.bar !== current) {
      this.active.querySelector('[aria-current]')?.removeAttribute('aria-current');
      this.active.querySelectorAll('span')[current]?.setAttribute('aria-current', 'true');
      this.bar = current;
    }
  }
}
