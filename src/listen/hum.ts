/** A synthetic voice for tests: harmonics, scoops, vibrato, breath, uneven
 * timing and an arbitrary tuning. */
export interface HumNote { beat: number; beats: number; midi: number }
export interface Voice {
  rate?: number;
  bpm?: number;
  /** Offset from A440 in semitones. */
  tuning?: number;
  /** Largest timing error in seconds. */
  jitter?: number;
  /** Largest pitch error per note, in semitones. */
  wander?: number;
  vibrato?: number;
  noise?: number;
  /** Consonants between notes, as in "da da". Otherwise a legato hum. */
  tongued?: boolean;
  seed?: number;
}

export function hum(notes: readonly HumNote[], voice: Voice = {}): Float32Array<ArrayBuffer> {
  const { rate = 44100, bpm = 100, tuning = 0, jitter = 0, wander = 0, vibrato = 0.2, noise = 0.004, tongued = true, seed = 1 } = voice;
  let state = seed >>> 0;
  const random = () => ((state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296);
  const beat = 60 / bpm;
  const sung = notes.map(n => ({
    start: 0.35 + n.beat * beat + (random() * 2 - 1) * jitter,
    end: 0.35 + (n.beat + n.beats) * beat - (tongued ? 0.05 : 0),
    pitch: n.midi + tuning + (random() * 2 - 1) * wander,
  }));
  if (!tongued) sung.forEach((n, i) => { if (sung[i + 1]) n.end = sung[i + 1].start; });
  const out = new Float32Array(Math.ceil((sung[sung.length - 1].end + 0.6) * rate));
  let phase = 0;
  let index = 0;
  let pitch = sung[0].pitch - 1.5;
  let level = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / rate;
    while (index < sung.length - 1 && t >= sung[index + 1].start) index++;
    const note = sung[index];
    const on = t >= note.start && t < note.end;
    // The throat needs some 30 ms to reach a new pitch.
    pitch += (note.pitch - pitch) * (1 - Math.exp(-1 / (0.022 * rate)));
    level += ((on ? 1 : 0) - level) * (1 - Math.exp(-1 / ((on ? 0.018 : 0.014) * rate)));
    const wobble = vibrato * Math.sin(2 * Math.PI * 5.3 * t) * Math.min(1, Math.max(0, (t - note.start - 0.15) / 0.2));
    phase += 440 * 2 ** ((pitch + wobble - 69) / 12) / rate;
    const tone = [1, 0.55, 0.3, 0.16, 0.08].reduce((sum, a, k) => sum + a * Math.sin(2 * Math.PI * phase * (k + 1) + k), 0);
    out[i] = 0.16 * level * tone + noise * (random() * 2 - 1);
  }
  return out;
}
