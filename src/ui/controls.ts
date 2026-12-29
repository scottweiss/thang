import type { Mood } from '../types';
import { Engine2Runtime, type RuntimeState } from '../engine2/runtime';
import { ENGINE2_MOODS, SECTION_ORDER } from '../engine2/engine';
import { patchVoicing } from '../engine2/patches';
import { decodeTake, encodeTake } from '../engine2/take';
import type { Role, Section } from '../engine2/types';
import { setVolume } from '../strudel/bridge';
import { Dialogs, type Notify, type Undo } from './dialogs';
import { byId, fillRange, formatTime, icon, iconButton, setButton } from './icons';
import { HookPanel } from './hook';
import { read, write, readLibrary, saveLibrary, savedTake, STORAGE } from './library';
import { Mixer } from './mixer';
import { Score } from './score';
import { MOODS, SHORTCUTS, moodKey, scheme } from './moods';
import { bandName, noteName, PARTS, soundOf } from './names';
import { sign } from './stage/lettering';
import { Stage, type Part } from './stage/stage';
import { wipe } from './wipe';

const sections = SECTION_ORDER.map(name => name[0].toUpperCase() + name.slice(1));
const button = (id: string) => byId<HTMLButtonElement>(id);
/** What the band is up to, after its name. */
const MOODY: Record<RuntimeState['status'], string> = {
  ready: 'are asleep', loading: 'are waking up', playing: '', paused: 'are taking a nap', listening: 'are all ears', error: 'lost the power',
};

function layout(): string {
  return `<header class="topbar">
    <h1 aria-label="thang">${sign('thang', 25, 5, 118)}</h1>
    <nav aria-label="Player tools">
      <button class="slab" id="helpBtn" aria-label="How to play (?)" title="How to play (?)">?</button>
      <button class="slab" id="libraryBtn">Library</button>
      <button class="slab" id="exportBtn" title="Send a link, save the poster or download the music">Share</button>
      ${iconButton('expandBtn', 'Immersive view (F)', 'Grow', 16)}
    </nav>
  </header>
  <main>
    <section class="stage" id="stage" aria-label="Stage">
      <h2 id="moodName"></h2>
      <div class="bill">${iconButton('saveBtn', 'Save take (B)', 'Heart', 22, 'plain')}
        <p><strong id="bandName"></strong> <span id="bandMood"></span></p></div>
    </section>
    <div class="desk">
    <section class="console" aria-label="Music player">
      <div class="timeline" role="group" aria-label="Jump to a section">
        ${sections.map((s, i) => `<button data-section="${i}" class="slab segment" aria-label="Jump to ${s}">
          <span>${s}</span><small></small></button>`).join('')}
      </div>
      <div class="transport" role="group" aria-label="Transport">
        ${iconButton('playBtn', 'Play (Space)', 'Play', 30, 'key')}
        ${iconButton('prevBtn', 'Previous phrase (←)', 'Previous', 21)}
        ${iconButton('nextBtn', 'Next phrase (→)', 'Next', 21)}
        ${iconButton('loopBtn', 'Loop section (L)', 'Loop', 22)}
        <button id="newBtn" class="slab" title="Another take, another band (N)">${icon('Dice', 21)}<span>New take</span></button>
        <button id="humNow" class="slab"></button>
      </div>
      <div class="readout">
        <p class="status"><span id="mode">Endless</span><span id="elapsedDisplay">00:00</span></p>
        <button class="slab" id="tempoBtn" title="Set tempo and swing"><span id="tempoDisplay"></span></button>
        <button class="slab" id="keyBtn" title="Change key"><span id="keyDisplay"></span></button>
        <button class="slab" id="chordBtn" title="Show score (G)"><span id="chordDisplay"></span></button>
        <div class="slab volume">
          ${iconButton('muteBtn', 'Mute', 'Loud', 20, 'plain')}
          <input id="volume" min="0" max="100" type="range" aria-label="Master volume">
        </div>
      </div>
    </section>
    <div class="notices" role="status">
      <p id="playbackIssue" hidden></p>
      <div id="mixCue" hidden><span></span><button class="link"></button></div>
    </div>
    <section class="deck" aria-label="Sound controls">
      <div role="tablist" aria-label="Control panel">
        <button class="slab" role="tab" id="moodTab" aria-controls="moodSelector" aria-selected="true">Moods</button>
        <button class="slab" role="tab" id="mixTab" aria-controls="mixPanel" aria-selected="false" tabindex="-1">Mixer</button>
        <button class="slab" role="tab" id="scoreTab" aria-controls="scorePanel" aria-selected="false" tabindex="-1">Score</button>
        <button class="slab" role="tab" id="hookTab" aria-controls="hookPanel" aria-selected="false" tabindex="-1">Hook</button>
      </div>
      <button id="shuffleBtn" class="slab action" aria-label="Random mood">${icon('Dice', 17)}<span>Random mood</span></button>
      <button id="tuneBtn" class="slab action" aria-label="Tempo and swing" hidden>Tempo &amp; swing</button>
      <button id="varyBtn" class="slab action" aria-label="Vary phrase" title="Recompose the current four bars (R)" hidden>${icon('Dice', 17)}<span>Vary phrase</span></button>
      <button id="inventBtn" class="slab action" aria-label="Suggest a hook" title="Start from a tune the app makes up" hidden>${icon('Dice', 17)}<span>Suggest a hook</span></button>
      <div class="mood-selector" id="moodSelector" role="tabpanel" aria-labelledby="moodTab">
        ${ENGINE2_MOODS.map(m => `<button class="mood-btn" data-mood="${m}" style="${scheme(m)}"
            aria-keyshortcuts="${moodKey(m)}" title="${MOODS[m].name} (${moodKey(m)})">
          <kbd aria-hidden="true">${moodKey(m)}</kbd><i aria-hidden="true"></i><span>${MOODS[m].name}</span>
        </button>`).join('')}
      </div>
      <div id="mixPanel" role="tabpanel" aria-labelledby="mixTab" hidden></div>
      <div id="scorePanel" role="tabpanel" aria-labelledby="scoreTab" hidden></div>
      <div id="hookPanel" role="tabpanel" aria-labelledby="hookTab" hidden></div>
    </section>
    </div>
    <p id="news" class="visually-hidden" role="status"></p>
    <div id="toast" hidden><span></span><button class="link">Undo</button></div>
  </main>
  <dialog id="modal" aria-labelledby="modalTitle">
    <div class="dialog-shell">
      <div class="dialog-heading"><h2 id="modalTitle"></h2>${iconButton('closeModal', 'Close', 'Close', 18)}</div>
      <div id="modalContent"></div>
    </div>
  </dialog>`;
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
    setButton(button('muteBtn'), level ? 'Mute' : 'Unmute', !level ? 'Silent' : level < 50 ? 'Quiet' : 'Loud', 20);
    write('volume', String(level));
  };
  const initial = Number(read('volume') ?? 80);
  adjust(Number.isFinite(initial) ? initial : 80);
  range.oninput = () => adjust(range.valueAsNumber);
  button('muteBtn').onclick = () => adjust(range.valueAsNumber ? 0 : previous);
}

export function setupUI(app: HTMLElement, runtime: Engine2Runtime): void {
  app.innerHTML = layout();
  const segments = Array.from(app.querySelectorAll<HTMLButtonElement>('[data-section]'));
  const pads = Array.from(app.querySelectorAll<HTMLButtonElement>('.mood-btn'));
  const play = button('playBtn');
  const toast = byId('toast');
  const desk = app.querySelector<HTMLElement>('.desk')!;
  let toastTimer = 0;
  let previous: RuntimeState | undefined;
  let recipe = '';
  let immersive = false;
  /** For screen readers. They only follow a region that was there before, and
   * do not repeat what it says already. */
  const say = (text: string) => {
    const news = byId('news');
    news.textContent = news.textContent === text ? text + '\xa0' : text;
  };

  /** Everything that can be taken back, even when its message has gone. */
  interface Step { seed: number; undo: Undo }
  let steps: Step[] = [];
  const remember = (undo: Undo) => { steps.push({ seed: runtime.take().seed, undo }); };
  /** The step that a message is about, or else the latest one that has a way back. */
  function takeBack(own?: Step): boolean {
    toast.hidden = true;
    while (steps.length) {
      const step = own ?? steps[steps.length - 1];
      steps = steps.filter(other => other !== step);
      // Some belong to a band that has gone since.
      const done = step.seed === runtime.take().seed && step.undo();
      if (done) say('Taken back');
      if (done !== false) return true;
      if (own) break;
    }
    return false;
  }

  const fade = () => {
    if (toast.matches(':focus-within')) toastTimer = window.setTimeout(fade, 1000);
    else toast.hidden = true;
  };
  /** On small screens a message lies at the foot of the letters, where it
   * hides neither a face nor a control. */
  const settle = () => {
    if (toast.hidden) return;
    const foot = desk.offsetTop - (immersive ? 0 : scrollY);
    toast.style.setProperty('--foot', foot > 200 ? `${innerHeight - foot + 12}px` : '');
  };
  for (const type of ['scroll', 'resize']) addEventListener(type, settle, { passive: true });
  /** Gets the focus back after an Undo. */
  let caller: HTMLElement | undefined;
  const notify: Notify = (text, undo) => {
    toast.querySelector('span')!.textContent = text;
    const back = matchMedia('(hover: none)').matches ? 'The last button on the page takes it back.'
      : `${/Mac|iP/.test(navigator.platform) ? 'Command' : 'Control'} Z takes it back.`;
    say(undo ? `${text}. ${back}` : text);
    const action = toast.querySelector('button')!;
    if (document.activeElement !== action) caller = document.activeElement as HTMLElement;
    action.hidden = !undo;
    if (undo) remember(undo);
    const own = steps[steps.length - 1];
    action.onclick = () => {
      takeBack(own);
      // With the focus of a click on it, the next message would never go.
      action.blur();
      if (caller?.isConnected) caller.focus({ preventScroll: true });
    };
    toast.hidden = false;
    settle();
    clearTimeout(toastTimer);
    toastTimer = window.setTimeout(fade, undo ? 6500 : Math.max(2600, text.length * 90));
  };

  /** Said once in a lifetime, unless they find out by themselves. */
  let met = Boolean(read('met'));
  function meet() {
    if (!met) write('met', '1');
    met = true;
  }
  function introduce() {
    const seen = toast.hidden && !document.hidden && !byId<HTMLDialogElement>('modal').open;
    if (met || !seen || !runtime.snapshot().playing) return;
    meet();
    notify(`${matchMedia('(hover: none)').matches ? 'Tap' : 'Click'} someone to mute them. The big letters are keys.`);
  }

  function syncHeart() {
    const saved = readLibrary().some(item => item.recipe === recipe);
    const heart = button('saveBtn');
    heart.setAttribute('aria-pressed', String(saved));
    setButton(heart, saved ? 'Remove saved take (B)' : 'Save take (B)', saved ? 'Loved' : 'Heart', 22);
  }

  function changed() {
    recipe = encodeTake(runtime.take());
    if (location.hash && location.hash.slice(1) !== recipe) history.replaceState(null, '', location.pathname + location.search);
    write('last', recipe);
    syncHeart();
    mixer.render(runtime.snapshot(), true);
  }

  const mixer = new Mixer(byId('mixPanel'), runtime, changed);
  const stage = new Stage(byId('stage'), {
    toggle: role => {
      meet();
      mixer.toggle(role);
    },
    solo: role => mixer.solo(role),
    level: (role, percent) => mixer.level(role, percent),
    press: (key, late) => {
      hook.strike(`letter${key}`, key, late);
      void runtime.press(`letter${key}`, key).catch(() => notify('Audio could not start. Try again.'));
    },
    release: key => {
      hook.lift(`letter${key}`);
      runtime.release(`letter${key}`);
    },
    title: role => ({ name: PARTS[role], sound: soundOf(role, runtime.originalVoicing(), runtime.take().patches) }),
    say,
  });
  const dialogs = new Dialogs(runtime, changed, notify, stage, (take, name) => swap(() => runtime.load(take), `Welcome back, ${name}`));
  const score = new Score(byId('scorePanel'), runtime);
  const hook = new HookPanel(byId('hookPanel'), runtime, changed, notify, remember, voice => { stage.voice = voice; });
  setupVolume();
  for (const pad of pads) {
    const mood = pad.dataset.mood as Mood;
    stage.sketch(mood).then(pictures => pad.querySelector('i')!.append(...pictures), () => {});
  }

  function save() {
    const items = readLibrary();
    const existing = items.find(item => item.recipe === recipe);
    const updated = existing ? items.filter(item => item !== existing) : [savedTake(runtime.take(), items), ...items];
    if (!saveLibrary(updated)) {
      notify('Storage unavailable. Use Share to copy a link.');
      return;
    }
    syncHeart();
    if (!existing) notify(`${updated[0].name} joined your library`);
    else notify('Removed from library', () => {
      saveLibrary([existing, ...readLibrary().filter(item => item.recipe !== existing.recipe)]);
      syncHeart();
      return true;
    });
  }

  const tabs = ['moodTab', 'mixTab', 'scoreTab', 'hookTab'] as const;
  type Tab = typeof tabs[number];
  const actions: Record<Tab, string> = { moodTab: 'shuffleBtn', mixTab: 'tuneBtn', scoreTab: 'varyBtn', hookTab: 'inventBtn' };
  function selectPanel(selected: Tab, behavior?: ScrollBehavior) {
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
    // On a phone the panel is further down the page than its tab.
    app.querySelector('.deck')!.scrollIntoView({
      block: matchMedia('(max-width: 560px)').matches ? 'start' : 'nearest',
      behavior: behavior ?? (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'),
    });
    settle();
  }

  /** The band follows a voice better when it can be seen. */
  function hum() {
    if (byId('hookPanel').hidden) selectPanel('hookTab');
    hook.toggleHum();
  }

  function vary() {
    const undo = runtime.varyPhrase();
    changed();
    notify('New variation for these four bars', () => {
      const done = undo();
      changed();
      return done;
    });
  }

  function expand() {
    immersive = !immersive;
    document.body.classList.toggle('immersive', immersive);
    const btn = button('expandBtn');
    setButton(btn, immersive ? 'Exit immersive view (Esc)' : 'Immersive view (F)', immersive ? 'Shrink' : 'Grow', 16);
    btn.focus({ preventScroll: true });
    settle();
  }

  /** Another band, with a way back. From there, the same way leads forward again. */
  let back: Undo | undefined;
  function swap(change: () => void, message?: string) {
    const old = runtime.take();
    change();
    if (!waiting) changed();
    const { mood, seed } = runtime.take();
    back = () => swap(() => runtime.load(old), `Welcome back, ${bandName(old.seed)}`);
    notify(message ?? `Please welcome ${bandName(seed)}${mood === old.mood ? '' : `, playing ${MOODS[mood].name}`}`, back);
  }

  const fresh = () => swap(() => runtime.regenerate());

  function chooseMood(mood: Mood) {
    if (mood !== runtime.take().mood) swap(() => runtime.setMood(mood));
  }

  play.onclick = () => runtime.toggle();
  // They hear someone coming.
  for (const type of ['pointerenter', 'focus']) play.addEventListener(type, () => stage.stir(true));
  for (const type of ['pointerleave', 'blur']) play.addEventListener(type, () => stage.stir(false));
  button('newBtn').onclick = fresh;
  button('humNow').onclick = hum;
  button('prevBtn').onclick = () => runtime.previousPhrase();
  button('nextBtn').onclick = () => runtime.skipPhrase();
  button('loopBtn').onclick = () => runtime.toggleLoop();
  button('expandBtn').onclick = expand;
  button('helpBtn').onclick = () => dialogs.help();
  button('tempoBtn').onclick = button('tuneBtn').onclick = () => dialogs.tune('tempo');
  button('keyBtn').onclick = () => dialogs.tune('key');
  button('saveBtn').onclick = save;
  button('libraryBtn').onclick = () => dialogs.library();
  button('exportBtn').onclick = () => dialogs.share();
  for (const id of tabs) button(id).onclick = () => selectPanel(id);
  button('chordBtn').onclick = () => {
    selectPanel('scoreTab', 'auto');
    button('scoreTab').focus({ preventScroll: true });
    byId('scorePanel').querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest' });
  };
  // On a phone, the player covers this for a part of the way down the page.
  byId('mixCue').addEventListener('focusin', event => {
    const sticky = getComputedStyle(app.querySelector('.notices')!).position === 'sticky';
    if (sticky && (event.target as Element).matches(':focus-visible')) app.querySelector('.desk')!.scrollIntoView();
  });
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
    if (linked) swap(() => runtime.load(linked));
  });

  // The band has the screen to itself once the pointer has been still.
  let resting = 0;
  const stir = (event: Event) => {
    // A finger that plays with the band, and the focus it leaves there, is no
    // call for the controls. They would slide in front of the players.
    const target = event.target as Element;
    if (event.type === 'focusin' ? !target.matches(':focus-visible')
      : (event as PointerEvent).pointerType === 'touch'
        && target.closest(event.type === 'pointermove' ? '.stage, #toast' : '.thang, .stage.playable, #toast')) return;
    document.body.classList.remove('resting');
    clearTimeout(resting);
    resting = window.setTimeout(() => document.body.classList.add('resting'), 3200);
  };
  for (const type of ['pointermove', 'pointerdown', 'keydown', 'focusin']) document.addEventListener(type, stir, { passive: true });

  // Chromium promotes a clicked button to :focus-visible as soon as a key
  // is pressed. Remember Tab navigation so Space can still start the music
  // after a pointer selected a mood, while keyboard users can press a button.
  let tabbing = false;
  document.addEventListener('pointerdown', () => { tabbing = false; });
  document.addEventListener('keydown', e => {
    const target = e.target as HTMLElement;
    if (e.key === 'Tab') tabbing = true;
    if (e.defaultPrevented || byId<HTMLDialogElement>('modal').open) return;
    // Held down, it goes back step by step, but not to and fro between two bands.
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'z'
      && (e.repeat && back && steps[steps.length - 1]?.undo === back || takeBack())) e.preventDefault();
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.key === 'Escape' && immersive) { expand(); return; }
    if (target.matches('textarea, select, input:not([type=range])') || target.isContentEditable) return;
    // These move a slider. It has no use for the others.
    if (target.matches('input') && /^(Arrow|Page|Home|End)/.test(e.key)) return;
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
      case 'h': hum(); break;
      case 'b': save(); break;
      case 'm': selectPanel(byId('mixPanel').hidden ? 'mixTab' : 'moodTab'); break;
      case 'g': selectPanel(byId('scorePanel').hidden ? 'scoreTab' : 'moodTab'); break;
      case 'r': vary(); break;
      case 't': selectPanel(byId('hookPanel').hidden ? 'hookTab' : 'moodTab'); break;
      case 'f': expand(); break;
      case '?': dialogs.help(); break;
      default: return;
    }
    e.preventDefault();
  });

  /** Sections are as wide as they are long. Returns how much of the word
   * above has been played. */
  function updateTimeline(state: RuntimeState): number {
    const all = runtime.sections();
    if (previous?.sectionIndex !== state.sectionIndex || previous?.mood !== state.mood || previous?.phraseIndex !== state.phraseIndex
      || previous?.generation !== state.generation || previous?.seed !== state.seed) {
      segments.forEach((btn, i) => {
        const active = i === state.sectionIndex;
        btn.setAttribute('aria-pressed', String(active));
        btn.style.setProperty('--bars', String(all[i].shape.bars));
        btn.style.setProperty('--position', '0%');
        btn.querySelector('small')!.textContent = active ? `${state.phraseIndex + 1}/${state.phrasesInSection}` : '';
      });
    }
    const progress = Math.min(1, (state.phraseIndex + state.phrasePosition / 4) / state.phrasesInSection);
    const current = segments[state.sectionIndex];
    current.style.setProperty('--position', `${progress * 100}%`);
    return (current.offsetLeft - segments[0].offsetLeft + progress * current.offsetWidth) / current.parentElement!.offsetWidth;
  }

  let voicing = runtime.originalVoicing();
  let dressed = '';

  /** A section, for a band that wants to come in on its first beat. */
  const part = ({ shape, type }: Section, at: number): Part =>
    ({ at, roles: shape.activeRoles as ReadonlySet<Role>, peak: type === 'peak' });

  function show(state: RuntimeState) {
    const newBand = previous?.mood !== state.mood || previous?.seed !== state.seed;
    const newTake = newBand || previous?.generation !== state.generation;
    if (newTake || state.word !== previous?.word) {
      const { name: mood, wall } = MOODS[state.mood], name = state.word ?? mood;
      document.body.dataset.mood = state.mood;
      document.documentElement.style.cssText = scheme(state.mood);
      write('wall', wall);
      document.querySelector('meta[name=theme-color]')?.setAttribute('content', wall);
      byId('moodName').textContent = name;
      byId('bandName').textContent = bandName(state.seed);
      document.title = `${name} · thang`;
      pads.forEach(btn => btn.setAttribute('aria-pressed', String(btn.dataset.mood === state.mood)));
      changed();
    }
    if (state.status !== previous?.status) {
      document.body.dataset.status = state.status;
      byId('bandMood').textContent = MOODY[state.status];
      // Good night, even with the pointer still on the button.
      if (state.status === 'paused') stage.stir(false);
      if (state.playing) setTimeout(introduce, 5000);
      if (state.playing) setButton(play, 'Pause (Space)', 'Pause', 30);
      else if (state.status === 'loading') setButton(play, 'Cancel loading', 'Loading', 30);
      else setButton(play, 'Play (Space)', 'Play', 30);
    }
    if (state.status !== previous?.status || state.fallback !== previous?.fallback) {
      const issue = byId('playbackIssue');
      issue.hidden = !state.fallback && state.status !== 'error';
      issue.textContent = state.status === 'error' ? 'Audio could not start. Press Play to retry.'
        : state.fallback ? 'Samples missing. Synths are filling in.' : '';
      // Play can still be there when the page has scrolled past this.
      if (state.status === 'error') issue.scrollIntoView({ block: 'nearest' });
    }
    if (newTake || state.loopSection !== previous?.loopSection || state.sectionIndex !== previous?.sectionIndex) {
      button('loopBtn').setAttribute('aria-pressed', String(state.loopSection));
      setButton(button('loopBtn'), state.loopSection ? 'Return to endless play (L)' : 'Loop section (L)', 'Loop', 22);
      byId('mode').textContent = state.loopSection ? `Looping ${state.sectionType}`
        : state.generation ? `Endless, pass ${state.generation + 1}` : 'Endless';
    }
    if (newTake || previous?.key.root !== state.key.root) {
      byId('keyDisplay').textContent = `${noteName(state.key.root)} ${state.key.scaleType}`;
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
    const progress = updateTimeline(state);
    mixer.render(state, state.status !== previous?.status);
    if (!byId('scorePanel').hidden) score.render(state);
    hook.render(state);
    const { mix, patches } = runtime.take();
    const outfit = JSON.stringify([state.mood, state.seed, patches]);
    if (outfit !== dressed) {
      dressed = outfit;
      voicing = patchVoicing(runtime.originalVoicing(), patches);
    }
    const start = runtime.phraseStart();
    const section = runtime.sections()[state.sectionIndex], next = runtime.nextSection();
    stage.update({
      mood: state.mood, seed: state.seed, word: state.word, voicing, mix, status: state.status, progress, bar: 240 / state.tempo,
      part: part(section, start - 4 * state.phraseIndex),
      next: next && next !== section ? part(next, start + 4) : undefined,
    });
    previous = state;
  }

  // Another mood opens like a hole in the wall, from the button that was
  // pressed. The page waits a moment for that, the music does not.
  let pending: RuntimeState | undefined;
  let waiting = false;
  runtime.onState(state => {
    // The message was about the band before. The page itself may follow later.
    if (pending && (pending.mood !== state.mood || pending.seed !== state.seed || pending.generation !== state.generation)) toast.hidden = true;
    pending = state;
    if (waiting) return;
    if (!previous || previous.mood === state.mood) return show(state);
    waiting = wipe(pads.find(pad => pad.dataset.mood === state.mood), () => {
      waiting = false;
      show(pending!);
    });
  });
}
