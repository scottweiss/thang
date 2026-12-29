import type { Engine2Runtime, RuntimeState } from '../engine2/runtime';
import { activeRoles, defaultMix, gainFor, type Mix } from '../engine2/mix';
import { DRUM_KITS, PATCHES, type DrumKit, type Patch } from '../engine2/patches';
import type { Instrument, Role } from '../engine2/types';
import { byId, fillRange, icon } from './icons';

const NAMES: Record<Role, string> = {
  bass: 'Bass', chord: 'Chords', lead: 'Lead', pad: 'Pad', pulse: 'Drums', arp: 'Arpeggio', color: 'Details',
};
const SOUNDS: Record<string, string> = {
  gm_acoustic_bass: 'Upright bass', gm_epiano1: 'Electric piano', gm_epiano2: 'Reed piano',
  gm_slap_bass_1: 'Slap bass', gm_electric_guitar_jazz: 'Jazz guitar', gm_clavinet: 'Clavinet',
  gm_string_ensemble_1: 'Strings', gm_string_ensemble_2: 'String section', gm_voice_oohs: 'Choir',
  gm_alto_sax: 'Alto sax', gm_piano: 'Grand piano', gm_music_box: 'Music box',
  gm_orchestral_harp: 'Harp', gm_fretless_bass: 'Fretless bass', gm_brass_section: 'Brass',
  gm_muted_trumpet: 'Muted trumpet', gm_drawbar_organ: 'Organ', gm_electric_bass_finger: 'Electric bass',
  gm_electric_guitar_clean: 'Clean guitar', gm_electric_guitar_muted: 'Muted guitar',
  gm_acoustic_guitar_nylon: 'Nylon guitar', gm_choir_aahs: 'Choir', gm_synth_strings_1: 'Synth strings',
};
function voiceName(voice: Instrument): string {
  const sound = voice.sound;
  if (sound === 'supersaw') return voice.spread === 0 ? 'Reese bass' : voice.unison === 5 ? 'Wide saw' : 'Warm pad';
  if (sound === 'sine') return voice.fmIndex ? voice.fmH === 3.5 ? 'FM glass' : 'FM synth' : 'Sub bass';
  if (sound === 'sawtooth') return voice.lpenv === 4 ? 'Plucked synth' : voice.lpq ? 'Acid synth' : 'Sawtooth';
  const name = sound.replace(/^gm_/, '').replaceAll('_', ' ');
  return SOUNDS[sound] ?? name[0].toUpperCase() + name.slice(1);
}

export class Mixer {
  private current = '';

  constructor(private panel: HTMLElement, private runtime: Engine2Runtime, private changed: () => void) {
    panel.addEventListener('input', e => {
      const range = e.target;
      if (!(range instanceof HTMLInputElement)) return;
      const role = range.dataset.level as Role;
      const { mix } = runtime.take();
      runtime.setMix({ ...mix, levels: { ...mix.levels, [role]: range.valueAsNumber } });
      this.changed();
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
      const { mix } = runtime.take();
      if (btn.dataset.action === 'solo') {
        const solo = mix.solo === role ? undefined : role;
        runtime.setMix({ ...mix, solo, muted: mix.muted.filter(r => r !== solo) });
      } else if (btn.dataset.action === 'mute') {
        const muted = mix.muted.includes(role) ? mix.muted.filter(r => r !== role) : [...mix.muted, role];
        runtime.setMix({ ...mix, muted, solo: mix.solo === role ? undefined : mix.solo });
      } else if (btn.dataset.action === 'reset') {
        runtime.setMix(defaultMix());
        runtime.setPatches({});
      }
      this.changed();
    });
  }

  /** A saved solo can be silent for the first 16 bars. Explain why even
   * when the mixer is closed, without silently changing the saved mix. */
  private showCue(state: RuntimeState, mix: Mix, roles: Role[]) {
    const sections = this.runtime.sections();
    const audible = roles.filter(role => gainFor(mix, role) > 0);
    const plays = (index: number) => audible.some(role => sections[index].shape.activeRoles.has(role));
    const cue = byId('mixCue');
    cue.hidden = plays(state.sectionIndex);
    if (cue.hidden) return;
    const next = sections.map((_, i) => (state.sectionIndex + 1 + i) % sections.length).find(plays);
    const action = cue.querySelector('button')!;
    const part = mix.solo ? NAMES[mix.solo] : 'your mix';
    const title = (index: number) => sections[index].type[0].toUpperCase() + sections[index].type.slice(1);
    cue.querySelector('span')!.textContent = next === undefined ? 'All parts are silent.'
      : `${title(state.sectionIndex)} is silent in this mix.`;
    action.hidden = next === undefined && !this.panel.hidden;
    action.textContent = next === undefined ? 'Open mixer →' : `Hear ${part} in ${title(next)} →`;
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
    const roles = activeRoles(voicing);
    const { mix, patches } = this.runtime.take();
    this.showCue(state, mix, roles);
    if (this.panel.hidden) return;
    const active = this.runtime.sections()[state.sectionIndex].shape.activeRoles;
    const id = `${state.mood}:${state.seed}`;
    if (id !== this.current) {
      this.current = id;
      this.panel.innerHTML = roles.map(role => {
        const title = NAMES[role];
        const kit = voicing.pulse?.kick?.bank as DrumKit;
        const original = role === 'pulse' ? DRUM_KITS[kit] : voiceName(voicing[role]!);
        const options = role === 'pulse' ? Object.entries(DRUM_KITS)
          : Object.entries(PATCHES).map(([value, patch]) => [value, patch.name]);
        const patch = `<label class="patch-select">
          <select data-patch="${role}" aria-label="${title} instrument">
            <option value="">${original} · Default</option>
            <optgroup label="${role === 'pulse' ? 'Drum machines' : 'Instruments'}">
              ${options.filter(([value]) => role !== 'pulse' || value !== kit)
                .map(([value, name]) => `<option value="${value}">${name}</option>`).join('')}
            </optgroup>
          </select>${icon('ChevronDown', 14)}
        </label>`;
        return `<div class="track" data-role="${role}">
          <span class="track-name"><i></i>${title}</span>${patch}
          <input type="range" aria-label="${title} level" min="0" max="150" data-level="${role}">
          <output></output>
          <button data-action="mute" data-track="${role}" title="Mute ${title}" aria-label="Mute ${title}">M</button>
          <button data-action="solo" data-track="${role}" title="Solo ${title}" aria-label="Solo ${title}">S</button>
        </div>`;
      }).join('') + `<div class="mixer-footer">
        <small>A lit dot marks a part in this section.</small>
        <button class="link-btn" data-action="reset">${icon('RotateCcw', 14)} Reset mix</button></div>`;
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
      row.classList.toggle('silent', !gainFor(mix, role));
      row.classList.toggle('present', active.has(role));
      row.querySelector('.track-name')!.setAttribute('title', active.has(role) ? 'Active in this section' : 'Enters in another section');
      const patch = patches[role];
      row.querySelector('select')!.value = role === 'pulse' && patch === voicing.pulse?.kick?.bank ? '' : patch ?? '';
    }
  }
}
