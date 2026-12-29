import type { Engine2Runtime, RuntimeState } from '../engine2/runtime';
import { activeRoles, defaultMix, gainFor, type Mix } from '../engine2/mix';
import { DRUM_KITS, PATCHES, type DrumKit, type Patch } from '../engine2/patches';
import type { Role } from '../engine2/types';
import { byId, fillRange, icon } from './icons';
import { MOODS } from './moods';
import { PARTS, soundOf } from './names';
import { lineup } from './stage/cast';
import { MANNERS } from './stage/player';

/** One strip under each member of the band, in the order they stand. */
export class Mixer {
  private current = '';

  constructor(private panel: HTMLElement, private runtime: Engine2Runtime, private changed: () => void) {
    panel.addEventListener('input', e => {
      const range = e.target;
      if (range instanceof HTMLInputElement) this.level(range.dataset.level as Role, range.valueAsNumber);
    });
    panel.addEventListener('change', e => {
      const select = e.target;
      if (!(select instanceof HTMLSelectElement)) return;
      const role = select.dataset.patch as Role;
      const patches = { ...runtime.take().patches };
      if (!select.value) delete patches[role];
      else if (role === 'pulse') patches.pulse = select.value as DrumKit;
      else patches[role] = select.value as Patch;
      runtime.setPatches(patches);
      this.changed();
    });
    panel.addEventListener('click', e => {
      const btn = (e.target as Element).closest('button');
      if (!btn) return;
      const role = btn.dataset.track as Role;
      if (btn.dataset.action === 'solo') this.solo(role);
      else if (btn.dataset.action === 'mute') this.mute(role);
      else if (btn.dataset.action === 'reset') {
        runtime.setMix(defaultMix());
        runtime.setPatches({});
        this.changed();
      }
    });
  }

  level(role: Role, percent: number): void {
    const { mix } = this.runtime.take();
    this.runtime.setMix({ ...mix, levels: { ...mix.levels, [role]: percent } });
    this.changed();
  }

  /** Whoever plays goes quiet. Whoever is quiet plays, whatever the reason was. */
  toggle(role: Role): void {
    const { mix } = this.runtime.take();
    if (gainFor(mix, role)) return this.mute(role);
    const levels = { ...mix.levels };
    if (!levels[role]) delete levels[role];
    this.runtime.setMix({ levels, muted: mix.muted.filter(r => r !== role) });
    this.changed();
  }

  mute(role: Role): void {
    const { mix } = this.runtime.take();
    const muted = mix.muted.includes(role) ? mix.muted.filter(r => r !== role) : [...mix.muted, role];
    this.runtime.setMix({ ...mix, muted, solo: mix.solo === role ? undefined : mix.solo });
    this.changed();
  }

  solo(role: Role): void {
    const { mix } = this.runtime.take();
    const solo = mix.solo === role ? undefined : role;
    this.runtime.setMix({ ...mix, solo, muted: mix.muted.filter(r => r !== solo) });
    this.changed();
  }

  /** A saved solo can be silent for the first 16 bars. Explain why even
   * when the mixer is closed, without silently changing the saved mix. */
  private showCue(state: RuntimeState, mix: Mix, roles: Role[]) {
    const sections = this.runtime.sections();
    const audible = roles.filter(role => gainFor(mix, role) > 0);
    const plays = (index: number) => audible.some(role => sections[index].shape.activeRoles.has(role));
    const cue = byId('mixCue');
    const over = plays(state.sectionIndex);
    if (over && cue.contains(document.activeElement)) byId('playBtn').focus({ preventScroll: true });
    cue.hidden = over;
    if (over) return;
    const next = sections.map((_, i) => (state.sectionIndex + 1 + i) % sections.length).find(plays);
    const action = cue.querySelector('button')!;
    const part = mix.solo ? PARTS[mix.solo] : 'your mix';
    const title = (index: number) => sections[index].type[0].toUpperCase() + sections[index].type.slice(1);
    // Screen readers say it again whenever it is written, even with every step of a slider.
    const put = (element: Element, text: string) => { if (element.textContent !== text) element.textContent = text; };
    put(cue.querySelector('span')!, next === undefined ? 'All parts are silent.' : `${title(state.sectionIndex)} is silent in this mix.`);
    action.hidden = next === undefined && !this.panel.hidden;
    put(action, next === undefined ? 'Open mixer' : `Hear ${part} in ${title(next)}`);
    action.onclick = () => {
      if (next !== undefined) this.runtime.seek(next);
      else {
        byId('mixTab').click();
        byId('mixTab').focus();
      }
    };
  }

  render(state: RuntimeState, force = false): void {
    if (!force && !state.sectionChanged) return;
    const voicing = this.runtime.originalVoicing();
    const { mix, patches } = this.runtime.take();
    this.showCue(state, mix, activeRoles(voicing));
    if (this.panel.hidden) return;
    const roles = lineup(voicing);
    const active = this.runtime.sections()[state.sectionIndex].shape.activeRoles;
    // Before the first note the whole band is there.
    const early = state.status === 'ready' && !state.sectionIndex && !state.phraseIndex;
    const id = `${state.mood}:${state.seed}`;
    if (id !== this.current) {
      this.current = id;
      const held = this.panel.contains(document.activeElement) && document.activeElement!.getAttribute('aria-label');
      this.panel.style.setProperty('--strips', roles.map(role => `minmax(118px, ${MANNERS[role].room}fr)`).join(' '));
      this.panel.innerHTML = roles.map(role => {
        const title = PARTS[role];
        const kit = voicing.pulse?.kick?.bank as DrumKit;
        const options = role === 'pulse' ? Object.entries(DRUM_KITS)
          : Object.entries(PATCHES).map(([value, patch]) => [value, patch.name]);
        return `<div class="track" data-role="${role}">
          <h3>${title}</h3>
          <p><span></span><output aria-live="off"></output></p>
          <select data-patch="${role}" aria-label="${title} instrument">
            <optgroup label="${MOODS[state.mood].name}"><option value="">${soundOf(role, voicing, {})}</option></optgroup>
            <optgroup label="${role === 'pulse' ? 'Drum machines' : 'Instruments'}">
              ${options.filter(([value]) => role !== 'pulse' || value !== kit)
                .map(([value, name]) => `<option value="${value}">${name}</option>`).join('')}
            </optgroup>
          </select>
          <input type="range" aria-label="${title} level" min="0" max="150" data-level="${role}">
          <div class="switches">
            <button class="slab" data-action="mute" data-track="${role}" aria-label="Mute ${title}">Mute</button>
            <button class="slab" data-action="solo" data-track="${role}" aria-label="Solo ${title}">Solo</button>
          </div>
        </div>`;
      }).join('') + `<div class="panel-foot">
        <p>You can also ${matchMedia('(hover: none)').matches ? 'tap someone on stage to mute them, or double-tap for a solo.'
          : 'click someone on stage to mute them, or drag them up and down to set the level.'}</p>
        <button class="slab" data-action="reset" aria-label="Reset mix">${icon('Reset', 15)}<span>Reset mix</span></button></div>`;
      if (held) (this.panel.querySelector<HTMLElement>(`[aria-label="${held}"]`) ?? this.panel.querySelector('select')!).focus({ preventScroll: true });
    }
    for (const role of roles) {
      const row = this.panel.querySelector<HTMLElement>(`[data-role="${role}"]`)!;
      const range = row.querySelector('input')!;
      const level = mix.levels[role] ?? 100;
      if (range.valueAsNumber !== level) range.valueAsNumber = level;
      fillRange(range);
      range.setAttribute('aria-valuetext', level + '%');
      row.querySelector('output')!.textContent = level + '%';
      row.querySelector('[data-action="mute"]')!.setAttribute('aria-pressed', String(mix.muted.includes(role)));
      row.querySelector('[data-action="solo"]')!.setAttribute('aria-pressed', String(mix.solo === role));
      const audible = gainFor(mix, role) > 0;
      row.classList.toggle('silent', !audible);
      row.querySelector('span')!.textContent = mix.solo === role ? 'Solo' : mix.muted.includes(role) ? 'Muted'
        : !audible ? 'Silent' : active.has(role) || early ? 'On stage' : 'Waiting';
      const patch = patches[role];
      row.querySelector('select')!.value = role === 'pulse' && patch === voicing.pulse?.kick?.bank ? '' : patch ?? '';
    }
  }
}
