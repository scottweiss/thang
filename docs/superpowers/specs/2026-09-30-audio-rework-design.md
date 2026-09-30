# Audio rework — design

Date: 2026-09-30
Scope: audio engine only. Theory fixes and the audio-reactive visual refresh are separate follow-up specs.

## Goal

Make thang sound noticeably better and play in tighter time, by fixing the clock drift between the engine and Strudel, replacing GM-soundfont synth voices with native Strudel synths, and adding feel (velocity, swing, micro-timing) and a master bus. This is a hobby project: breaking internal interfaces is fine if the result is cleaner.

## Problems being solved

1. **Clock mismatch.** `runtime.ts` advances phrases with `requestAnimationFrame` wall-clock time starting from 0 at Play. Each phrase is a `.slow(4)` pattern that Strudel places on its global cycle counter, so phrase starts are not aligned to the cycle where the pattern was evaluated. Chord changes can land off the bar lines the UI and visualizer assume, and re-evaluating mid-cycle can glitch.
2. **Thin sound.** About 40 GM soundfont voices carry all pitched parts, including synth-style pads, leads and basses. Drums are stock `dirt-samples`, played dry.
3. **No feel.** Every note has identical velocity and sits exactly on the grid.
4. **No master bus.** Reverb and delay are per voice, with no shared space and no dynamics control.

## Design

### 1. Clock sync

- `strudel/bridge.ts` keeps the repl returned by `initStrudel()` and exposes `now()` (scheduler cycle position) and `setCps()`.
- `Engine2Runtime` drops its `rAF` time accumulation. Each frame it reads `now()` and derives the piece position (section, phrase, bar) from it. The engine exposes a pure function from absolute cycle to position, for example `Engine2.seek(cycle)`, so it is testable without audio.
- Phrase patterns are rendered with an absolute cycle offset so the phrase begins exactly on the cycle where it is scheduled.
- The next phrase is evaluated about one bar ahead of its boundary. Skip and mood-change actions take effect at the next bar line.
- Tempo changes are applied with `setCps` at a phrase boundary only.
- A fallback timer clock is kept for tests and for the period before Strudel is ready.

### 2. Voices

- `Instrument` (in `engine2/types.ts`) gains optional fields: `unison`, `spread`, `detune`, `lpenv`, `lpattack`, `vib`, `vibmod`, `distort`, `phaser`. `decorate()` in `performer.ts` emits them.
- Synth roles (pads, leads, arps, synth bass) move to native synths (`supersaw`, `sawtooth`, `square`, FM) with per-role presets and filter envelopes.
- GM soundfonts stay only for acoustic voices: piano, vibraphone, marimba, acoustic bass and similar.
- Moods are re-voiced one at a time, starting with the ones that sound thinnest. The mood list and composer interface are unchanged.

### 3. Feel and master bus

- Per-note velocity: patterns are emitted with a `.gain()` pattern (beat accents, phrase-shaped lead contour) instead of a single scalar.
- Each mood declares `swing` and a micro-timing profile (`nudge`). Lofi is lazy, trance and dnb are tight.
- Shared reverb and delay sends are declared once per piece on fixed orbits. Per-voice `room` and `delay` become send amounts.
- The master gets a compressor and limiter stage.
- Kick-driven ducking (`duckorbit`) is enabled for trance, disco and dnb.

### 4. Drums

- Drum kits switch to a drum-machine bank chosen per mood (TR-909, TR-808, LinnDrum). Bank loading is added in `bridge.ts` next to the dirt-samples load.
- Kick and snare can be layered. Hats get velocity variation.

## Out of scope

- Harmonic and cadence fixes, bass octave logic, and motif resolution. These are the next spec.
- Visual changes, including audio-reactive visuals from the analyser. These are the spec after that.
- A custom Web Audio engine. Strudel stays the audio backend.

## Testing

- Extend `engine.test.ts` with unit tests for cycle-to-position mapping, including phrase and section wrap.
- Add tests that `renderPhrase` output includes the offset, new instrument params and velocity patterns, and that it stays deterministic for equal input.
- Audio quality is checked by listening. Each re-voiced mood is run in the browser and checked for clipping, balance and timing.

## Risks

- Strudel synth behaviour may differ from soundfonts in loudness, so per-mood gain staging needs a listening pass.
- Loading drum-machine banks adds network dependence at startup, the same as `dirt-samples` today.
- Early phrase evaluation must not restart sustained voices. Identical strings across phrases within a section should stay unchanged, as `performer.ts` already aims for.
