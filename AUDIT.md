# thang music maker audit

The starting point was `audio-rework` at `5f20b1f`. The branch review compared it with `0d1a080` and the September [design](docs/superpowers/specs/2026-09-30-audio-rework-design.md) and [implementation plan](docs/superpowers/plans/2026-09-30-audio-rework.md). The broader audit also covered composition, playback, the interface, saving, export and the Pages build.

## Rerolls and transitions · December 28, 2026

**New take** changes both the band and the backing rhythm. Mixer overrides still win. Strudel event tests check four distinct sets of pitched sounds in each mood's opening and Peak. A separate test holds the notes, chords, patches and tempo fixed and checks three distinct attack patterns for bass and chords in each mood.

The composer now trades two lines across sections. Over four passes the main theme is stated, inverted, handed to the answering part and brought back. Drummers vary their pickups, arpeggios change speed and parts take turns sitting out. The performer carries bass and chord positions across phrases, eases parts in and out at different rates and lets the old harmony ring briefly on beat-aligned seeks.

The offline sweep covered 48,672 four-bar programs across 3,456 arrangements. Every arrangement within each mood had a distinct program with Intro excluded. On the same scores, comparing the last chord of one section to the first of the next where both played, average movement per voice fell from 2.98 to 1.91 semitones versus resetting at every phrase. Of 7,872 such changes, 486 averaged at least six semitones of movement, down from 1,078. This comparison omits the wrap between passes and pairs voices from low to high.

Strict TypeScript, 288 tests, the offline composition sweep and the production build passed. Browser playback and loudness could not be rechecked in this environment. The listening and level measurements below describe earlier versions.

## Endless playback

The old engine wrapped to Build with the same prewritten phrases. An independent new session starts from a random 32-bit seed. One pass consists of Intro, Build, Peak, Breakdown and Groove. Intro plays once during continuous listening. Before the end of Groove, the scheduler prepares the next pass. It hands those exact notes to the player at the boundary.

Each new pass writes new harmony, a counterline, percussion answers and ornament choices around the take's theme. Individual cells can recur. The key, tempo, patches, swing and mix stay stable. Only an explicit section loop pins a section. The engine keeps the adjacent arrangements, so Previous can reach back across a wrap without storing an ever-growing recording.

A saved take identifies the current pass and any four-bar variations. It can reconstruct the score without replaying earlier passes. The link opens at Intro. It does not store an audio recording, an exact playhead time, monitor volume or a section loop. Reverb, synth phase, sample availability and later changes to a composer can change the resulting audio.

## Hooks, live notes and jumps

A later review started from `82d132a`. It measured the running player first, then added the listener's own two-bar tune.

| Finding | Change and evidence |
| --- | --- |
| A jump started at the next schedulable moment, up to 0.49 of a beat off the grid, so the groove stumbled. | A jump now waits for the next beat and the old music plays up to that seam. Six kinds of jump are checked in the browser. A move to another tempo still starts at once. |
| Moods differed by 8 dB, from -21.9 LUFS (Flim) to -13.9 (Trance). A change of mood was a volume jump. | `levels.ts` trims each mood ahead of the compressor, in playback and export. The trims were measured again after the parts were balanced, and full mixes now lie between -15.5 and -17 LUFS. |
| The landscape listened after the volume control and went flat when muted. | It has its own tap before the volume. |
| The landscape ran at 20 frames per second on every machine. | It runs at about 30 and drops to 20 only where the display cannot keep up. |

**How a hook is set.** The composer finishes its piece first. A second pass, with its own random stream, chooses what each phrase does with the tune and then searches the mood's own progressions, and hybrids of them, for chords that carry it. Over 960 pieces the new chords score 0.56 to 0.69 by mood on a scale from -1 to 1. The chords those pieces had before score 0.07 to 0.37 against the same tunes. Tests hold the promises: Peak opens with the exact tune, drums, sounds and tempo stay the same, and a link with every setting changed fits its length limit. Digests of every rendered phrase, taken before this work, showed that takes without a hook did not change. They were taken again when the moods were rewritten.

**How a hum is read.** The app tracks pitch every 10 ms, follows the most likely path through semitones and rests, and corrects for a voice that is in tune only with itself. It then looks for the pulse that puts the notes on simple positions, and for the key that explains them. In tests a synthetic voice with vibrato, scoops, noise and unsteady timing stands in for a person. A real voice in a real room is harder. The grid is there to correct what the app gets wrong.

**Checks.** 214 unit tests and 27 browser tests pass, along with the three audits: 3,456 arrangements, all 60 mood and section combinations with the online instruments, and full exports during playback. The production build was also played in WebKit, with a hum in Chromium only. Firefox and MIDI hardware were not tested.

## Moods that sounded alike, parts at different levels

A listener reported that many moods sounded the same, and that instruments played at different levels with every fader at 100. Both were true, and one fed the other: the loudest pitched part was often the same wide pad.

| Finding | Change and evidence |
| --- | --- |
| A fader at 100 meant "the gain in the code", which says nothing about how loud an instrument sounds. Soloed parts within one mood were 11 to 32 dB apart. Blockhead's kalimba and Xtal's glockenspiel could not be heard at all. | `PART_LEVEL` in `levels.ts` gives each kind of part one level for all moods, 5.5 dB from top to bottom: drums, lead, bass, chords, detail, arpeggio, pad. Every gain was solved from soloed renders. On a take the solver never saw, all parts land within 2 dB. |
| A swapped instrument kept the gain of the one it replaced. It landed 4 dB off on average and up to 18. A TR-808 made the drums 14 dB quieter. | `patches.ts` holds the measured loudness of each patch and drum sample. In parts not used for the measurement, half of the swaps land within 1.2 dB. A piano or pluck in place of ambient's pad still fades away before the next chord. |
| Ten of twelve moods shared one form or nearly so, seven used the same saw for chords, and all shared one reverb. | Each mood has its own form, order of entries, band, chord rhythm and room. |
| MIDI velocity came from the raw gain. | It now follows the accents within a part and the balance between parts. |

**How alike.** A fingerprint of each mood at Peak compares spectrum, movement, attacks and onset rate over three takes, with loudness removed. Two takes of one mood were 1.0 apart before and 1.5 now. The five closest pairs of moods, all among Plantasia, Ambient, Downtempo and Flim, went from 1.3 to 2.0 apart to 4.2 to 5.6. The closest pair is now Trance and Disco at 2.1. They were 2.7 apart before, and both keep a kick on every beat. The measure does not hear form, melody or harmony.

**Existing links and saved takes** keep their key, tempo and hook. The arrangement and the sounds are new, because the composers changed. Avril also keeps the tempo stored in the link, so an old link plays the waltz faster than a new take.

**Checks.** 214 unit tests and 27 browser tests pass, and so do the audits, which now include the level check. At full volume with every fader at 150, no sample passed 0.94 of full scale in any mood. The mixes were measured, not judged by ear.

## Findings across the player

| Finding | Change and evidence |
| --- | --- |
| An expired browser timer could strand playback on a short repeating pattern. | Web Audio now wakes the clock independently of animation. A simulated background clamp and real passage handoffs are browser regressions. |
| A delayed query could discard a future note. | Extend Strudel's query window from 200 to 300 ms and recover the part of its 100 ms trigger offset that still allows setup. A test with twelve 320 ms main-thread stalls went from 17 skipped queries and missing kicks to zero skips and an intact 400 ms kick grid. The regression uses the real Strudel scheduler. |
| Avril requested an unavailable piano. A single corrupted sample could also discard an otherwise playable instrument. | Use `gm_piano`, validate data against the installed catalog, keep playable zones, and retry failures. Downloads no longer block the first note. Synths cover missing samples. |
| Chords could contradict the mode, the bass could jump registers, and a cadence could erase all motion. | Derive chord qualities from the mode, preserve deliberate altered harmony, keep the approach chord and pick nearby pitches. The Score and sounding instruments share the same chord lookup. |
| Rapid edits and playback controls could lose position or leave stale notes. | Pause suspends the graph. A seek fades queued voices and starts on the next available scheduler query. A retry rebuilds a closed audio graph. Tests cover cancellation, paused seeking, device recovery and stop followed by Play. |
| Long playback made a good phrase easy to lose. | The score can cue and vary four bars. The library, copied links and exports preserve the selected pass. Reopening this tab keeps the edit. An independent new session starts fresh. |
| A saved solo could sound broken if its part rested throughout the opening. | The player explains the silence and offers a jump to the next audible section. A completely silent mix has a shortcut to the mixer. |
| A score cannot reproduce every live fader move or change between passes. | A separate AudioWorklet taps the master before monitor volume. It recycles stereo blocks and keeps up to 30 seconds in memory. The capture ends shortly before the export dialog opens, at the last full block of 2,048 frames. |
| Swing and early hits could create overlapping note-ons for the same MIDI pitch. | Round both event boundaries separately. Shorten only a conflicting release and put note-offs before retriggers. An independent MIDI parser checked every note of the twelve example clips. |
| Live and offline Strudel instances share a global graph if created in one window. | Render in a separate frame with a continuous offline graph. Closing the dialog cancels the job. Loops use a warm-up pass and a short splice. Longer exports retain effect tails. |
| The offline frame could still occupy the player's thread for half a second. | Let the browser schedule audio between phrase compilations and WAV encoding batches. A repeat of the 56-bar export test went from nine skipped scheduler queries to zero. |
| A normal build could erase the design notes under `docs/`. | Build into `dist/`, then update the Pages entry points and named assets. Only previously generated assets are pruned. Both original planning documents retained identical SHA-256 checksums. |

## Music by mood

These are the original bands. Each mood also has three alternate lineups. Longer melodic sections choose between shortening a motif, stretching its rhythm and reversing its melodic direction before the reprise. Drum phrases can answer the first bars, and a separate transition fill can land on the last bar.

| Mood | Arrangement |
| --- | --- |
| Plantasia | A bouncing triangle bass and offbeat square-wave chords, a round lead, soft arpeggios and marimba replies. No drums or pads, and a dry room. |
| Trance | Starts with kick and offbeat bass. Wide saws gated in sixteenths, bright plucks and a 16-bar breakdown that ends in a snare roll. |
| Ambient | One slow pad alone, then low sustained tones, single felt-piano notes and a higher layer at Peak. The largest room. No drums. |
| Lo-fi | Electric piano that leans ahead of the bar, walking upright, jazz guitar, vibraphone and a dull, swung backbeat. Short intro and breakdown. |
| Disco | Starts with slap bass and drums. Brass stabs, clavinet, strings and sixteenth-note rhythm guitar. |
| Downtempo | Starts with a dub bass line and halftime drums in swung sixteenths. Organ skanks in a long delay, kalimba and muted trumpet. No pad. |
| Waltz | A waltz at 58 to 72 turns a minute. Piano bass and chords, accordion, violin and a cello layer at Peak. No drums. |
| Blockhead | Starts with finger bass and a hard LinnDrum beat. A driven, chopped harpsichord, a flute, muted guitar and a low choir. |
| Music Box | Starts with music box and celesta alone. Rolled harp chords, ocarina and a sustained low sine. No drums or pads. |
| Dream Dub | Starts with choir and glockenspiel. Short calls leave space for echoes over a soft, syncopated break. |
| Acid Breaks | Starts with drums and FM bass. An acid lead through a resonant filter, short FM chops and displaced percussion in a dry room. |
| Drum & Bass | Strings and electric piano, then the break. The Reese bass waits for Peak. Alto sax, nylon guitar and a half-speed breakdown. |

## Verification

The final checks passed 149 unit and event tests, 18 browser tests and three extended audits. The extended runs cover composition, online instruments and simultaneous playback and export. See the [verification commands](README.md#verify-and-build).

- **Composition** — A deterministic sweep covered 96 seeds per mood and three passes per seed. The 3,456 arrangements were distinct within their moods when compared as Strudel programs, even with Intro excluded. The sweep rendered 47,232 phrase programs and compared fast-forward with direct loading at pass index 100,000. Future passes can still reuse musical ideas.
- **Playback** — Two headless Chromium runs of over ten minutes each reached ten handoffs at 190 BPM and retained F and the 78% bass fader. One simulated a hidden document and one-second page timers. The browser continued to expose the other page as visible.
- **Listening example** — The production player supplied 128 continuous bars for *Three passes*. A temporary test recorder copied the stereo blocks for the entire run. There were no dropped blocks or scheduling warnings. New Builds entered at 1:40 and 3:06. The MP3 has chapter points, a fixed gain adjustment and fades at the outer cuts. The player itself retains only its rolling 30-second history.
- **Signal** — The 60-section sweep produced peaks between 0.096 and 0.713 at 80% monitor volume, without sample fallback or missed queries. A separate test put all available faders at 150% and monitor volume at 100% in each mood. No measured sample exceeded full scale. Each of the 21 selectable pitched patches and five machines produced signal when soloed.
- **Files** — The sampler consists of twelve four-bar WAV exports with chapter points, level matching and short fades. The original loops use 44.1 kHz stereo PCM16. The accompanying MIDI files contained 1,263 matched notes on 66 instrument tracks. The two formats share the score and tempo.
- **Full arrangement** — A Trance pass at 134 BPM produced a 4,599,564-frame stereo WAV including the release, with no silent seconds during the music. Its six MIDI tracks had 1,842 paired notes and markers for all five sections. Live playback reached the next pass during export.
- **Recall** — Reopening the twelve example takes reproduced the four chords of each sampler clip. Reopening the three Trance passes reproduced all 32 four-bar phrases of chord symbols from the continuous recording.
- **Interface** — Browser checks cover the keyboard, library, instrument changes, variation undo, links, playback during export and automated accessibility scans of six states at 1280, 390 and 320 pixels. The stage stops drawing when hidden or offscreen, and a minute after the last sign of life once the band is asleep. With reduced motion, it only changes between still pictures.
- **Build** — A separate clean install, type check, unit tests and production build succeeded. The online drum manifest check matched all 35 sample paths.

### Limits

These are signal, score and interaction checks. They cannot judge a subjective mix, replace a listening session on speakers or headphones, or guarantee uninterrupted audio through operating-system sleep. Headless Chromium and WebKit played audio and exported files. The macOS host prevented the Firefox test browser from opening a usable profile, so Firefox remains unverified. Vite reports a large Strudel chunk loaded on demand. Online sample hosts can fail independently of the app.

## Standards

The review of the incoming branch identified five concrete defects and one maintenance issue.

1. **First Play could be silent.** The first user gesture had passed before the library installed its audio listener. The bridge now creates and resumes the context inside that gesture.
2. **Seeking could drop the first beat.** The old anchor was inside an already scheduled window. Jumps now start at the next schedulable cycle, rounded up to the engine grid.
3. **Fractional boundaries could be missed.** Subtracting an anchor such as 4.001 from 8.001 can yield slightly less than four. The engine now compares absolute, quantized boundaries.
4. **Stop could retain a later musical position.** Stop now rewinds both position and clock. Pause has separate semantics.
5. **The design and implementation plan disagreed on timing and effects.** The current decisions are recorded below. The original planning documents remain intact.
6. **Lead and arpeggio code duplicated rhythm and accent logic.** Both use the same melody renderer for note lengths, rests, register and gain.

## Spec

The review of the incoming branch identified three incorrect behaviors, three partial implementations and one development-only facility exposed in production.

1. The first gesture did not reliably start the selected music. Selection now exists before playback and survives audio initialization.
2. Immediate skips could fall in the scheduler's past. The next available query preserves the downbeat.
3. The FM envelope was emitted as a number. The synth now receives an envelope shape and a separate decay time.
4. Hat accents and layered percussion were incomplete. Accents follow the step grid, layers have their own gain and timing, and fills preserve the bar length.
5. Some synth parts still depended on General MIDI. Electronic roles now use native oscillators and FM where appropriate. Acoustic and ensemble samples retain their character.
6. The earlier design proposed a fallback wall clock. The shipped player keeps the score still until audio starts, then follows the audio clock. Tests can advance the engine directly.
7. The global debugging handle was available in production. `window.thang` is now development-only.

The implementation uses one bar per cycle and schedules two phrases together. Tempo changes update the scheduler directly. Pitched parts share orbit 1 with a dotted-eighth delay, drums use orbit 2, and the master combines a compressor with a soft peak ceiling. The wider interface and theory work follow the expanded project request.

**Review totals** — Standards had six findings, with silent first playback the most serious. Spec had seven findings, with unreliable first-gesture startup the most serious.
