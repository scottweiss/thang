import type { Mood } from '../types';
import type { RuntimeState } from '../engine2/runtime';
import { ENGINE2_MOODS } from '../engine2/engine';

interface ControlsCallbacks {
  onPlay: () => Promise<void>;
  onStop: () => void;
  onMoodChange: (mood: Mood) => void;
  onSkipPhrase: () => void;
  onSkipSection: () => void;
}

const MOODS: Mood[] = ENGINE2_MOODS;

const QUALITY_SHORT: Record<string, string> = {
  maj: '', min: 'm', maj7: 'maj7', min7: 'm7', dom7: '7',
  sus2: 'sus2', sus4: 'sus4', dim: '°', aug: '+', add9: 'add9', min9: 'm9',
};

const ROMAN: Record<number, string> = {
  0: 'I', 1: 'ii', 2: 'iii', 3: 'IV', 4: 'V', 5: 'vi', 6: 'vii',
};

function chordSymbol(state: RuntimeState): string {
  const isMinor = ['minor', 'aeolian', 'phrygian', 'locrian', 'dorian'].includes(state.key.scaleType);
  const numeral = ROMAN[state.currentChordDegree] ?? '?';
  // Lowercase numerals for minor-quality chords; uppercase for major-quality
  const isMinorQuality = state.currentChordQuality.startsWith('min') ||
                          state.currentChordQuality === 'dim';
  const cased = isMinorQuality ? numeral.toLowerCase() : numeral.toUpperCase();
  const suffix = QUALITY_SHORT[state.currentChordQuality] ?? state.currentChordQuality;
  return `${cased}${suffix}${(isMinor && !isMinorQuality) ? '' : ''}`;
}

export function setupUI(app: HTMLElement, callbacks: ControlsCallbacks): {
  updateState: (state: RuntimeState) => void;
} {
  let playing = false;
  let immersive = false;
  let chordFlashTimer: ReturnType<typeof setTimeout> | null = null;

  document.body.setAttribute('data-mood', 'downtempo');

  app.innerHTML = `
    <div class="header">
      <h1>thang</h1>
    </div>

    <button class="play-btn" id="playBtn">&#9654;</button>

    <div class="panel">
      <div class="mood-selector" id="moodSelector">
        ${MOODS.map(m => `<button class="mood-btn${m === 'downtempo' ? ' active' : ''}" data-mood="${m}">${m}</button>`).join('')}
      </div>

      <div class="energy-bar-container">
        <div class="energy-bar" id="energyBar"></div>
      </div>

      <div class="state-display">
        <div class="state-item">
          <div class="state-label">key</div>
          <div class="state-value" id="keyDisplay">—</div>
        </div>
        <div class="state-item">
          <div class="state-label">chord</div>
          <div class="state-value" id="chordDisplay">—</div>
        </div>
        <div class="state-item">
          <div class="state-label">section</div>
          <div class="state-value" id="sectionDisplay">—</div>
        </div>
        <div class="state-item">
          <div class="state-label">phrase</div>
          <div class="state-value" id="phraseDisplay">—</div>
        </div>
        <div class="state-item">
          <div class="state-label">tempo</div>
          <div class="state-value" id="tempoDisplay">—</div>
        </div>
        <div class="state-item">
          <div class="state-label">time</div>
          <div class="state-value" id="elapsedDisplay">0:00</div>
        </div>
      </div>

      <div class="divider"></div>

      <div class="shortcuts-hint" id="shortcutsHint">
        <span class="shortcut-key">space</span> play
        <span class="shortcut-key">1-0,q</span> mood
        <span class="shortcut-key">c</span> next phrase
        <span class="shortcut-key">s</span> next section
        <span class="shortcut-key">f</span> immersive
      </div>
    </div>

    <div class="immersive-hud" id="immersiveHud">
      <span class="hud-chord" id="hudChord">—</span>
      <span class="hud-section" id="hudSection">—</span>
      <span class="hud-mood" id="hudMood">—</span>
    </div>
  `;

  const playBtn = app.querySelector('#playBtn') as HTMLButtonElement;
  const moodSelector = app.querySelector('#moodSelector') as HTMLElement;

  playBtn.addEventListener('click', async () => {
    if (playing) {
      playing = false;
      playBtn.classList.remove('playing');
      playBtn.innerHTML = '&#9654;';
      callbacks.onStop();
    } else {
      playBtn.innerHTML = '&middot;&middot;&middot;';
      await callbacks.onPlay();
      playing = true;
      playBtn.classList.add('playing');
      playBtn.innerHTML = '&#9646;&#9646;';
    }
  });

  moodSelector.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest('.mood-btn') as HTMLElement | null;
    if (!btn) return;
    const mood = btn.dataset.mood as Mood;
    moodSelector.querySelectorAll('.mood-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    document.body.setAttribute('data-mood', mood);
    callbacks.onMoodChange(mood);
  });

  document.addEventListener('keydown', (e) => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

    switch (e.key) {
      case ' ':
        e.preventDefault();
        playBtn.click();
        break;
      case '1': case '2': case '3': case '4': case '5':
      case '6': case '7': case '8': case '9': case '0':
      case 'q': case 'Q': {
        const k = e.key.toLowerCase();
        const idx = k === 'q' ? 10 : k === '0' ? 9 : parseInt(k) - 1;
        const mood = MOODS[idx];
        if (mood) {
          moodSelector.querySelectorAll('.mood-btn').forEach(b => b.classList.remove('active'));
          const btn = moodSelector.querySelector(`[data-mood="${mood}"]`);
          btn?.classList.add('active');
          document.body.setAttribute('data-mood', mood);
          callbacks.onMoodChange(mood);
        }
        break;
      }
      case 'c': case 'C':
        callbacks.onSkipPhrase();
        break;
      case 's': case 'S':
        callbacks.onSkipSection();
        break;
      case 'f': case 'F':
        immersive = !immersive;
        document.body.classList.toggle('immersive', immersive);
        break;
    }
  });

  let smoothEnergy = 0.15;

  function updateState(state: RuntimeState): void {
    const keyEl = app.querySelector('#keyDisplay') as HTMLElement;
    const chordEl = app.querySelector('#chordDisplay') as HTMLElement;
    const sectionEl = app.querySelector('#sectionDisplay') as HTMLElement;
    const phraseEl = app.querySelector('#phraseDisplay') as HTMLElement;
    const tempoEl = app.querySelector('#tempoDisplay') as HTMLElement;
    const elapsedEl = app.querySelector('#elapsedDisplay') as HTMLElement;
    const energyBar = app.querySelector('#energyBar') as HTMLElement;

    smoothEnergy += (state.intensity - smoothEnergy) * 0.08;
    if (energyBar) {
      const pct = Math.round(smoothEnergy * 100);
      energyBar.style.width = `${pct}%`;
      energyBar.style.opacity = `${0.5 + smoothEnergy * 0.5}`;
    }

    if (keyEl) {
      const shortType = state.key.scaleType
        .replace('minor', 'min').replace('major', 'maj').slice(0, 5);
      keyEl.textContent = `${state.key.root} ${shortType}`;
    }

    if (chordEl) {
      const symbol = chordSymbol(state);
      chordEl.textContent = symbol;
      if (state.chordChanged) {
        chordEl.classList.add('chord-flash');
        if (chordFlashTimer) clearTimeout(chordFlashTimer);
        chordFlashTimer = setTimeout(() => chordEl.classList.remove('chord-flash'), 600);
      }
    }

    if (sectionEl) {
      sectionEl.textContent = state.sectionType;
      if (state.sectionChanged) {
        sectionEl.classList.add('chord-flash');
        setTimeout(() => sectionEl.classList.remove('chord-flash'), 800);
      }
    }

    if (phraseEl) {
      phraseEl.textContent = `${state.phraseIndex + 1}/${state.phrasesInSection}`;
    }

    if (tempoEl) {
      tempoEl.textContent = `${Math.round(state.tempo)} bpm`;
    }

    if (elapsedEl) {
      const mins = Math.floor(state.elapsed / 60);
      const secs = Math.floor(state.elapsed % 60);
      elapsedEl.textContent = `${mins}:${secs.toString().padStart(2, '0')}`;
    }

    const hudChord = app.querySelector('#hudChord') as HTMLElement;
    const hudSection = app.querySelector('#hudSection') as HTMLElement;
    const hudMood = app.querySelector('#hudMood') as HTMLElement;
    if (hudChord) hudChord.textContent = chordSymbol(state);
    if (hudSection) hudSection.textContent = state.sectionType;
    if (hudMood) hudMood.textContent = state.mood;
  }

  return { updateState };
}
