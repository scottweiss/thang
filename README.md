# thang

An endless music maker in your browser. Every take is a small band of clay creatures asleep on the name of a mood. Press **Play** and they wake up and write the next few bars. Hum a tune and they play that.

![Seven clay creatures sing on top of the word THANG in giant yellow letters.](public/card.png)

## Play

```sh
npm ci
npm run dev
```

Open the local address Vite prints, normally [localhost:5173/thang](http://localhost:5173/thang/). The first Play gesture starts Web Audio. Samples load in the background. On a slow connection or with a sample host unavailable, synthesized instruments fill in.

**Endless is the default.** Intro plays once. Listen for a theme at Peak and a second line that answers it. Breakdown stretches fragments of the theme and Groove lets the answer lead. On later trips through Build, Peak, Breakdown and Groove, the theme turns upside down, gives the other line a turn and comes back. The chords, rhythm and players in the foreground change while the key, tempo, instruments and mix stay put. Reloading this tab keeps the current take.

- Choose **New take** or press **N** for a different band and rhythm in the current mood. Each mood has four sets of instruments and three backing rhythms. The instruments you picked in Mixer, your levels and your hook carry over. **Random mood** switches moods. Undo brings back whoever played before.
- Click a section to cue it. The arrows move four bars at a time. At the start of a new Build, Previous recalls the Groove you just heard.
- Use **Loop section** for a fixed section while you work on it. Turn it off to rejoin the evolving arrangement.
- Click the tempo or key to transpose, tap a tempo, or change swing. Open **Mixer** for instruments, drum machines, levels, mute and solo. At 100, a part sits at the same level in every mood, whichever instrument plays it. A part marked *Waiting* sits out the current section.
- Click the chord to open **Score**. Select a four-bar phrase, then **Vary phrase** for a new version with Undo. Save it before the pass changes if you want to keep it.

## The band

There is one creature for each part: a choir for the chords, a drummer who is his own kit, a stack of rings for the arpeggio, a big mouth for the bass, a horn-headed singer for the lead, a cloud for the pad and a timid burr for the details, which bursts into a star at every note. Seed and mood decide their colors, faces, hats and name, so a saved take or a link always brings back the same band.

Everything they do comes from the music. They crouch before a note, sing it at its pitch and length, stomp on the kick and throw their arms up on the snare. Players who are not in a section wait behind the letters and jump back up in time for its first beat. When the Peak arrives, everybody lands on that beat together and the lights come on. The name fills with color as the pass goes by.

- Click someone to send them away or call them back. They turn their back on you while they are muted.
- Double-click for a solo. The others stop and watch.
- With a mouse, drag someone up or down to change their level. They grow and shrink with it. With the keyboard, use Tab and the up and down arrows.
- The letters are keys. Press one and the lead gets up to sing your note, even in the middle of the night. Slide across them for a run.
- Press **Hum** or **H**, and the whole band stops to listen. They follow your voice, then play what they heard.

With reduced motion switched on in your system, the band poses for a picture and changes it with the section. Browsers without graphics hardware show the letters with name tags. Only the poster and the photos in the library need the hardware.

## Bring your own tune

Open **Hook** and give the band two bars of your own. It rewrites the melody and chords of the whole arrangement around them.

- **Hum a tune** listens until you stop, here or with the button next to Play. You do not need a click or a particular key. The app finds the notes, the beat and the key, and the band comes in at Peak.
- **Play it in** records the keys on the left, the letters on them, the big letters on stage or a MIDI keyboard. With music playing, it catches two bars in time with the band. Otherwise play at any speed.
- **Draw** on the grid. Drag a note to move it, drag its end to stretch it, click it to remove it. Every change can be undone.
- **Suggest a hook** makes up a tune to start from.

The map beside the grid shows what becomes of it. Intro hints at it, Peak states it, and the phrases between shift it, mirror it, answer it, take it apart or play it at half speed. Click a phrase to hear it. Chords come from the mood's own progressions, picked to carry your notes. Drums, sounds and tempo stay as they were.

The hook stays when you change the mood or make a new take. Links, saved takes and exports include it. The keys work at any time, so you can also just play along. Rows of the current chord are lit.

The microphone opens only while you hum. The sound is analyzed on the page and dropped. It is never stored, mixed or sent.

## Keep a take

The heart saves the current pass in **Library** on this browser, with a photo of its band. Rename, reopen or remove saved takes there. **Share** can copy a playback link, make a poster or download music. Links carry the seed, pass, phrase edits, tuning, patches, mix and the word on stage in the URL fragment. They reopen at Intro, with endless playback available on Play. No account or upload is involved.

Links use the address of the player you opened. A `localhost` link needs a copy of thang running on that computer. To share across devices, use a hosted player or move the part beginning with `#` to another copy of the same version.

Older links still open with their saved settings. Avril, Flim, Xtal and Syro now appear as **Waltz**, **Music Box**, **Dream Dub** and **Acid Breaks** respectively. The player composes from the saved seed, so the arrangement can change with a new version. Export a WAV to keep the exact sound.

**Put a name on it.** Under **Share**, type up to 16 letters, digits or marks and the stage says those instead of the mood: a friend, a party, *Anna <3 Ben* with a real heart. The poster and the link say it too. The word stays when you change the mood or the band. Empty the field to get the mood's name back.

Every band has a poster: choose **Save their poster** for a picture of everyone in the middle of a note, ready to print or to send.

**Heard something you want to keep?** Open **Share**, then choose **Live mix** under **Range**. This saves up to the last 30 seconds of the actual performance, including changes you made while playing. Opening the dialog freezes that selection. Pausing also pauses capture. On browsers with AudioWorklet support, the app keeps this short history in memory. It taps only its own output.

| Format | What you get |
| --- | --- |
| WAV from the score | 44.1 kHz stereo PCM, 16-bit. Four-bar exports loop at the exact tempo to the nearest sample. Sections and full arrangements include four seconds of release. |
| Live mix WAV | 16-bit stereo PCM at the player's sample rate, with short fades at the cuts. This includes the sounds that were available during playback. |
| MIDI | Type 1 tracks with tempo, section markers, notes, velocity and pan. Drums use channel 10. Your MIDI player supplies its own instruments and effects. |

The dialog captures the selection when it opens. Playback can continue during rendering. The mixer affects the file. The speaker volume is for monitoring. Closing the dialog cancels a render.

## Keyboard

| Keys | Action |
| --- | --- |
| Space | Play or pause |
| ← / → or C | Previous / next four bars |
| S / L | Skip section / toggle section loop |
| N / B | New take / toggle saved take |
| H | Hum a tune, and once more when you are done |
| M / G / T / R | Mixer / Score / Hook / vary the current phrase |
| A to ' and Z X C | Play notes, while Hook is open. This replaces S, L, G, F, H and C there. |
| 1–9, 0, Q, W | Select the marked mood |
| Ctrl or ⌘ Z | Take back new bands, words, variations and changes to the hook, one by one |
| F / Esc | Immersive view / close |
| ? | How to play, and all shortcuts |

## Verify and build

```sh
npm run check
npx playwright install chromium
npm run test:browser
npm run check:kits
npm run audit:audio
npm run build
npm run preview
```

- `check` runs strict TypeScript and the unit and Strudel event tests.
- `test:browser` runs the player, stage, hook, export, accessibility and endless-play regressions in muted Chromium with sample hosts blocked. A synthetic voice hums into its microphone. To run parts side by side, give each a port: `PORT=4401 npx playwright test --project=browser --shard=1/3`.
- `check:kits` checks the drum manifest online. `audit:audio` compares 3,456 arrangements and measures all 60 mood and section combinations through the master analyser. It renders every part of every mood alone and checks its loudness against the levels in `src/engine2/levels.ts`. It also checks a full WAV and MIDI export while the live player moves into the next pass and verifies the rolling 30-second recording. Allow several minutes.
- Run `npm run audit:audio -- evolution` for the offline composition check alone. It ignores Intro when comparing passes because Intro only plays once.
- `build` produces `dist/` and refreshes the tracked GitHub Pages files in `docs/` for the `/thang/` base. It keeps the design notes. The local build never pushes a deployment.

## How it works

The mood composers in `src/engine2` own the musical choices. Each pass is derived from a seed and a pass number. The performer renders Strudel programs for the current and upcoming phrase together. A Web Audio clock drives scheduling independently of the animation. The browser or operating system can still suspend an audio session.

A hook is set over a finished piece by `src/engine2/hook.ts`, with its own random stream. Adding a hook leaves the band's sounds and drum patterns in place. `src/listen` turns a voice into notes.

The stage in `src/ui/stage` hears every note about a third of a second before it sounds, which is time enough to breathe in. `player.ts` turns notes into poses with springs. Each species in `species/` is a signed distance function in GLSL, and `renderer.ts` ray marches them into one texture at a modest resolution and sets them between the letters. `lettering.ts` draws the block alphabet, so a name of any length fills the page. There are no image, model or 3D library files.

`src/strudel` handles native synths, the mixer, effects and sample decoding. The app uses [Strudel](https://strudel.cc/), [WebAudioFont instrument data](https://felixroos.github.io/webaudiofontdata/), and [Tidal Drum Machines](https://github.com/ritchse/tidal-drum-machines). Font data is read as numbers and audio bytes. `src/export` uses the same score in an isolated rendering context.

See the [audit and verification notes](AUDIT.md) for the issues addressed, each mood's arrangement and test limits.
