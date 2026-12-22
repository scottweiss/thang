import type { Mood } from '../types';
import { Engine2Runtime, type RuntimeState } from '../engine2/runtime';
import { ENGINE2_MOODS, SECTION_ORDER } from '../engine2/engine';
import { decodeTake, encodeTake } from '../engine2/take';
import { setVolume } from '../strudel/bridge';
import { Dialogs, type Notify } from './dialogs';
import { byId, fillRange, formatTime, icon, iconButton, setButton } from './icons';
import { HookPanel } from './hook';
import { read, write, readLibrary, saveLibrary, savedTake, STORAGE } from './library';
import { Mixer } from './mixer';
import { Score } from './score';
import { MOODS, SHORTCUTS, moodKey, moodMark } from './moods';
import { Visualizer } from './visualizer';

const sections = SECTION_ORDER.map(name => name[0].toUpperCase() + name.slice(1));
const button = (id: string) => byId<HTMLButtonElement>(id);

function layout(): string {
  return `<header class="topbar">
    <h1><img src="${import.meta.env.BASE_URL}thang.svg" width="36" height="36" alt="">thang</h1>
    <nav aria-label="Player tools">
      ${iconButton('helpBtn', 'Keyboard shortcuts (?)', 'Keyboard', 21)}
      <button class="plain" id="libraryBtn">${icon('Library', 19)} Library</button>
      <button class="secondary" id="exportBtn">${icon('Download', 17)} Export</button>
    </nav>
  </header>
  <main>
    <section class="player" aria-label="Music player">
      <div class="landscape" id="landscape">
        <canvas id="visualizer" aria-hidden="true"></canvas>
        <div class="shade"></div>
        ${iconButton('expandBtn', 'Immersive view (F)', 'Maximize', 18)}
        <div class="now-playing">
          <div class="eyebrow"><span class="mode" id="mode">${icon('Endless', 19)} Endless</span>
            <span class="hairline"></span><span id="elapsedDisplay">00:00</span>
            <span class="equalizer" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
          </div>
          <div class="title-row">
            <h2 id="moodName"></h2>${iconButton('saveBtn', 'Save take (B)', 'Heart', 24)}
          </div>
          <div class="metadata">
            <button class="meta-button" id="tempoBtn" title="Set tempo and swing">${icon('Metronome', 17)}
              <span id="tempoDisplay"></span>${icon('ChevronDown', 14)}</button>
            <span class="v-rule"></span>
            <button class="meta-button" id="keyBtn" title="Change key">${icon('Piano', 17)}
              <span id="keyDisplay"></span>${icon('ChevronDown', 14)}</button>
            <span class="v-rule"></span>
            <button class="harmony" id="chordBtn" title="Show score (G)">${icon('Music2', 16)}<span id="chordDisplay"></span></button>
          </div>
        </div>
        <div class="timeline" role="group" aria-label="Jump to a section">
          ${sections.map((s, i) => `<button data-section="${i}" class="segment" aria-label="Jump to ${s}">
            <span class="segment-label">${s}<span class="phrase-count"></span></span>
            <span class="track-line"><span></span></span>
          </button>`).join('')}
        </div>
      </div>
      <div class="transport">
        <div class="take-tools">
          <button id="newBtn" class="secondary" title="Generate a new take (N)">${icon('Dices', 19)}<span>New take</span></button>
          ${iconButton('loopBtn', 'Loop section (L)', 'Repeat', 20)}
        </div>
        <div class="play-tools">
          ${iconButton('prevBtn', 'Previous phrase (←)', 'SkipBack', 20, true)}
          ${iconButton('playBtn', 'Play (Space)', 'Play', 25, true)}
          ${iconButton('nextBtn', 'Next phrase (→)', 'SkipForward', 20, true)}
        </div>
        <div class="volume">
          ${iconButton('muteBtn', 'Mute', 'Volume2', 20)}
          <input id="volume" min="0" max="100" type="range" aria-label="Master volume">
        </div>
      </div>
    </section>
    <div id="playbackIssue" role="status" hidden></div>
    <section class="deck" aria-label="Sound controls">
      <div class="deck-header">
        <div role="tablist" aria-label="Control panel">
          <button role="tab" id="moodTab" aria-controls="moodSelector" aria-selected="true">${icon('LayoutGrid', 17)} Moods</button>
          <button role="tab" id="mixTab" aria-controls="mixPanel" aria-selected="false" tabindex="-1">${icon('SlidersHorizontal', 18)} Mixer</button>
          <button role="tab" id="scoreTab" aria-controls="scorePanel" aria-selected="false" tabindex="-1">${icon('ListMusic', 18)} Score</button>
          <button role="tab" id="hookTab" aria-controls="hookPanel" aria-selected="false" tabindex="-1">${icon('AudioWaveform', 18)} Hook</button>
        </div>
        <button id="shuffleBtn" class="link-btn" aria-label="Random mood">${icon('Shuffle', 16)}<span>Random mood</span></button>
        <button id="tuneBtn" class="link-btn" aria-label="Tempo and swing" hidden>${icon('Metronome', 16)}<span>Tempo &amp; swing</span></button>
        <button id="varyBtn" class="link-btn" aria-label="Vary phrase" title="Recompose the current four bars (R)" hidden>${icon('Sparkles', 16)}<span>Vary phrase</span></button>
        <button id="inventBtn" class="link-btn" aria-label="Suggest a hook" title="Start from a tune the app makes up" hidden>${icon('Sparkles', 16)}<span>Suggest one</span></button>
      </div>
      <div id="mixCue" role="status" hidden><span></span><button class="link-btn"></button></div>
      <div class="mood-selector" id="moodSelector" role="tabpanel" aria-labelledby="moodTab">
        ${ENGINE2_MOODS.map(m => `<button class="mood-btn" data-mood="${m}" style="--art:${MOODS[m].accent}"
            aria-keyshortcuts="${moodKey(m)}" title="${MOODS[m].name} (${moodKey(m)})">
          <kbd aria-hidden="true">${moodKey(m)}</kbd>${moodMark(m)}<span>${MOODS[m].name}</span>
        </button>`).join('')}
      </div>
      <div id="mixPanel" role="tabpanel" aria-labelledby="mixTab" hidden></div>
      <div id="scorePanel" role="tabpanel" aria-labelledby="scoreTab" hidden></div>
      <div id="hookPanel" role="tabpanel" aria-labelledby="hookTab" hidden></div>
    </section>
  </main>
  <dialog id="modal" aria-labelledby="modalTitle">
    <div class="dialog-shell">
      <div class="dialog-heading"><h2 id="modalTitle"></h2>${iconButton('closeModal', 'Close', 'X', 20)}</div>
      <div id="modalContent"></div>
    </div>
  </dialog>
  <div id="toast" role="status" hidden><span></span><button class="link-btn">Undo</button></div>`;
}

function setupVolume() {
  const range = byId<HTMLInputElement>('volume');
  let previous = 80;
  const adjust = (amount: number) => {
    const level = Math.min(100, Math.max(0, amount));
    if (level > 0) previous = level;
    setVolume(level / 100);
    range.valueAsNumber = level;
    range.setAttribute('aria-valuetext', level + '%');
    fillRange(range);
    setButton(button('muteBtn'), level ? 'Mute' : 'Unmute', !level ? 'VolumeX' : level < 50 ? 'Volume1' : 'Volume2', 20);
    write('volume', String(level));
  };
  const initial = Number(read('volume') ?? 80);
  adjust(Number.isFinite(initial) ? initial : 80);
  range.oninput = () => adjust(range.valueAsNumber);
  button('muteBtn').onclick = () => adjust(range.valueAsNumber ? 0 : previous);
}

export function setupUI(app: HTMLElement, runtime: Engine2Runtime): void {
  app.innerHTML = layout();
  const canvas = byId<HTMLCanvasElement>('visualizer');
  const visualizer = new Visualizer(canvas);
  const segments = Array.from(app.querySelectorAll<HTMLButtonElement>('[data-section]'));
  const pads = Array.from(app.querySelectorAll<HTMLButtonElement>('.mood-btn'));
  const play = button('playBtn');
  const toast = byId('toast');
  let toastTimer = 0;
  let previous: RuntimeState | undefined;
  let recipe = '';
  let immersive = false;
  const notify: Notify = (text, undo) => {
    toast.querySelector('span')!.textContent = text;
    const action = toast.querySelector('button')!;
    action.hidden = !undo;
    action.onclick = () => { toast.hidden = true; undo?.(); };
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => { toast.hidden = true; }, undo ? 6500 : 2600);
  };

  function syncHeart() {
    const saved = readLibrary().some(item => item.recipe === recipe);
    const heart = button('saveBtn');
    heart.setAttribute('aria-pressed', String(saved));
    setButton(heart, saved ? 'Remove saved take (B)' : 'Save take (B)', 'Heart', 24, saved);
  }

  function changed() {
    recipe = encodeTake(runtime.take());
    if (location.hash && location.hash.slice(1) !== recipe) history.replaceState(null, '', location.pathname + location.search);
    write('last', recipe);
    syncHeart();
    mixer.render(runtime.snapshot(), true);
  }

  const dialogs = new Dialogs(runtime, changed, notify);
  const mixer = new Mixer(byId('mixPanel'), runtime, changed);
  const score = new Score(byId('scorePanel'), runtime);
  const hook = new HookPanel(byId('hookPanel'), runtime, changed, notify);
  setupVolume();

  function save() {
    const items = readLibrary();
    const existing = items.find(item => item.recipe === recipe);
    const count = items.filter(item => decodeTake(item.recipe)?.mood === runtime.snapshot().mood).length;
    const updated = existing ? items.filter(item => item !== existing) : [savedTake(runtime.take(), count), ...items];
    if (!saveLibrary(updated)) {
      notify('Storage unavailable. Use Export to copy a link.');
      return;
    }
    syncHeart();
    if (!existing) notify('Saved to your library');
    else notify('Removed from library', () => {
      saveLibrary([existing, ...readLibrary().filter(item => item.recipe !== existing.recipe)]);
      syncHeart();
    });
  }

  const tabs = ['moodTab', 'mixTab', 'scoreTab', 'hookTab'] as const;
  type Tab = typeof tabs[number];
  const actions: Record<Tab, string> = { moodTab: 'shuffleBtn', mixTab: 'tuneBtn', scoreTab: 'varyBtn', hookTab: 'inventBtn' };
  function selectPanel(selected: Tab) {
    if (immersive) expand();
    for (const id of tabs) {
      const tab = button(id);
      const active = id === selected;
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
      byId(tab.getAttribute('aria-controls')!).hidden = !active;
      byId(actions[id]).hidden = !active;
    }
    mixer.render(runtime.snapshot(), true);
    if (selected === 'scoreTab') score.render(runtime.snapshot());
    if (selected === 'hookTab') hook.render(runtime.snapshot());
    else hook.cancel();
  }

  function vary() {
    const undo = runtime.varyPhrase();
    changed();
    notify('New variation for these four bars', () => { undo(); changed(); });
  }

  function expand() {
    immersive = !immersive;
    document.body.classList.toggle('immersive', immersive);
    const btn = button('expandBtn');
    setButton(btn, immersive ? 'Exit immersive view (Esc)' : 'Immersive view (F)', immersive ? 'Minimize' : 'Maximize', 18);
    btn.focus({ preventScroll: true });
  }

  function fresh() {
    const old = runtime.take();
    runtime.regenerate();
    notify('New take generated', () => runtime.load(old));
  }

  function chooseMood(mood: Mood) {
    toast.hidden = true;
    runtime.setMood(mood);
  }

  play.onclick = () => runtime.toggle();
  button('newBtn').onclick = fresh;
  button('prevBtn').onclick = () => runtime.previousPhrase();
  button('nextBtn').onclick = () => runtime.skipPhrase();
  button('loopBtn').onclick = () => runtime.toggleLoop();
  button('expandBtn').onclick = expand;
  button('helpBtn').onclick = () => dialogs.shortcuts();
  button('tempoBtn').onclick = button('tuneBtn').onclick = () => dialogs.tune('tempo');
  button('keyBtn').onclick = () => dialogs.tune('key');
  button('saveBtn').onclick = save;
  button('libraryBtn').onclick = () => dialogs.library();
  button('exportBtn').onclick = () => dialogs.export();
  for (const id of tabs) button(id).onclick = () => selectPanel(id);
  button('chordBtn').onclick = () => {
    selectPanel('scoreTab');
    button('scoreTab').focus({ preventScroll: true });
    byId('scorePanel').querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest' });
  };
  button('varyBtn').onclick = vary;
  button('inventBtn').onclick = () => hook.invent();
  button('shuffleBtn').onclick = () => {
    const current = runtime.snapshot().mood;
    const choices = ENGINE2_MOODS.filter(m => m !== current);
    chooseMood(choices[Math.floor(Math.random() * choices.length)]);
  };
  for (const pad of pads) pad.onclick = () => chooseMood(pad.dataset.mood as Mood);
  segments.forEach((btn, i) => { btn.onclick = () => runtime.seek(i); });
  window.addEventListener('storage', e => { if (e.key === 'thang.' + STORAGE || !e.key) syncHeart(); });
  window.addEventListener('hashchange', () => {
    const linked = decodeTake(location.hash);
    if (linked) {
      runtime.load(linked);
      changed();
    }
  });

  // Chromium promotes a clicked button to :focus-visible as soon as a key
  // is pressed. Remember Tab navigation so Space can still start the music
  // after a pointer selected a mood, while keyboard users can press a button.
  let tabbing = false;
  document.addEventListener('pointerdown', () => { tabbing = false; });
  document.addEventListener('keydown', e => {
    const target = e.target as HTMLElement;
    if (e.key === 'Tab') tabbing = true;
    if (e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey || byId<HTMLDialogElement>('modal').open) return;
    if (e.key === 'Escape' && immersive) { expand(); return; }
    if (target.matches('input,textarea,select') || target.isContentEditable) return;
    if (e.key === ' ' && tabbing && target.closest('button') && target !== play) return;
    if (hook.key(e)) { e.preventDefault(); return; }
    if (e.repeat) {
      if (e.key === ' ') e.preventDefault();
      return;
    }
    if (target.getAttribute('role') === 'tab' && ['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) {
      e.preventDefault();
      const current = tabs.indexOf(target.id as Tab);
      const delta = e.key === 'ArrowRight' ? 1 : -1;
      const index = e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : (current + delta + tabs.length) % tabs.length;
      selectPanel(tabs[index]);
      button(tabs[index]).focus();
      return;
    }
    const key = e.key.toLowerCase();
    const moodIndex = key.length === 1 ? SHORTCUTS.indexOf(key) : -1;
    if (moodIndex >= 0) chooseMood(ENGINE2_MOODS[moodIndex]);
    else switch (key) {
      case ' ': runtime.toggle(); break;
      case 'c': case 'arrowright': runtime.skipPhrase(); break;
      case 'arrowleft': runtime.previousPhrase(); break;
      case 's': runtime.skipSection(); break;
      case 'n': fresh(); break;
      case 'l': runtime.toggleLoop(); break;
      case 'b': save(); break;
      case 'm': selectPanel(byId('mixPanel').hidden ? 'mixTab' : 'moodTab'); break;
      case 'g': selectPanel(byId('scorePanel').hidden ? 'scoreTab' : 'moodTab'); break;
      case 'r': vary(); break;
      case 't': selectPanel(byId('hookPanel').hidden ? 'hookTab' : 'moodTab'); break;
      case 'f': expand(); break;
      case '?': dialogs.shortcuts(); break;
      default: return;
    }
    e.preventDefault();
  });

  function updateTimeline(state: RuntimeState) {
    if (previous?.sectionIndex !== state.sectionIndex || previous?.mood !== state.mood || previous?.phraseIndex !== state.phraseIndex) {
      segments.forEach((btn, i) => {
        const active = i === state.sectionIndex;
        const section = runtime.sections()[i];
        btn.setAttribute('aria-pressed', String(active));
        btn.style.setProperty('--bars', String(section.shape.bars));
        btn.style.setProperty('--position', '0%');
        btn.querySelector('.phrase-count')!.textContent = active ? `${state.phraseIndex + 1}/${state.phrasesInSection}` : '';
      });
    }
    const progress = (state.phraseIndex + state.phrasePosition / 4) / state.phrasesInSection;
    segments[state.sectionIndex].style.setProperty('--position', `${Math.max(0.01, progress) * 100}%`);
  }

  runtime.onState(state => {
    const newTake = previous?.mood !== state.mood || previous?.seed !== state.seed || previous.generation !== state.generation;
    if (newTake) {
      toast.hidden = true;
      document.body.dataset.mood = state.mood;
      document.body.style.setProperty('--accent', MOODS[state.mood].accent);
      byId('moodName').textContent = MOODS[state.mood].name;
      document.title = `${MOODS[state.mood].name} · thang`;
      pads.forEach(btn => btn.setAttribute('aria-pressed', String(btn.dataset.mood === state.mood)));
      changed();
    }
    if (state.status !== previous?.status) {
      document.body.classList.toggle('playing', state.playing);
      if (state.playing) setButton(play, 'Pause (Space)', 'Pause', 25, true);
      else if (state.status === 'loading') setButton(play, 'Cancel loading', 'LoaderCircle', 25);
      else setButton(play, 'Play (Space)', 'Play', 25, true);
    }
    if (state.status !== previous?.status || state.fallback !== previous?.fallback) {
      const issue = byId('playbackIssue');
      issue.hidden = !state.fallback && state.status !== 'error';
      issue.textContent = state.status === 'error' ? 'Audio could not start. Press Play to retry.'
        : state.fallback ? 'Some samples were unavailable. Synths are filling in.' : '';
    }
    if (newTake || state.loopSection !== previous?.loopSection || state.sectionIndex !== previous?.sectionIndex) {
      button('loopBtn').setAttribute('aria-pressed', String(state.loopSection));
      setButton(button('loopBtn'), state.loopSection ? 'Return to endless play (L)' : 'Loop section (L)', 'Repeat', 20);
      const pass = state.generation ? ` · ${state.generation + 1}` : '';
      byId('mode').innerHTML = state.loopSection ? icon('Repeat', 16) + ' Looping ' + state.sectionType
        : icon('Endless', 19) + ' Endless' + pass;
    }
    if (newTake || previous?.key.root !== state.key.root) {
      byId('keyDisplay').textContent = `${state.key.root.replace('#', '♯').replace('b', '♭')} ${state.key.scaleType}`;
    }
    if (state.tempo !== previous?.tempo) byId('tempoDisplay').textContent = `${state.tempo} BPM`;
    if (state.chordChanged || newTake) {
      byId('chordDisplay').textContent = state.chords[Math.floor(state.phrasePosition)];
      button('chordBtn').title = `${state.chords.join('  →  ')} · Show score (G)`;
      button('chordBtn').setAttribute('aria-label', `${byId('chordDisplay').textContent}, show score`);
    }
    if (!previous || Math.floor(state.elapsed) !== Math.floor(previous.elapsed)) {
      byId('elapsedDisplay').textContent = formatTime(state.elapsed);
    }
    updateTimeline(state);
    mixer.render(state);
    if (!byId('scorePanel').hidden) score.render(state);
    hook.render(state);
    visualizer.update(state);
    previous = state;
  });
}
