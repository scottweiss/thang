import { PART_LEVEL } from '../engine2/levels';
import gm from '@strudel/soundfonts/gm.mjs';
import type { Hap } from '@strudel/web';
import { gainFor, ROLES, type Mix } from '../engine2/mix';
import type { Role } from '../engine2/types';
import { roleOf } from '../strudel/rack';

export interface PhraseEvents {
  offset: number;
  section?: string;
  events: Hap[];
}

export const PPQ = 960;
const DRUM: Record<string, number> = { bd: 36, sd: 38, cp: 39, hh: 42, oh: 46, cr: 49, rim: 37 };
const PROGRAM: Record<Role, number> = { bass: 38, lead: 81, arp: 80, pad: 89, chord: 89, color: 10, pulse: 0 };
const encoder = new TextEncoder();
interface Event { tick: number; data: number[] }
interface Note { pitch: number; velocity: number; tick: number; off: number }
interface Part { channel: number; setup: Event[]; notes: Note[] }

/** Swing delays an onset without shortening its gate. A MIDI receiver
 * cannot tell which of two identical pitches a late note-off belongs to.
 * Release the old note at the retrigger, keeping the other voices intact. */
function partEvents({ channel, setup, notes }: Part): Event[] {
  const last = new Map<number, Note>();
  const unique: Note[] = [];
  const events = [...setup];
  for (const note of notes.sort((a, b) => a.tick - b.tick)) {
    const previous = last.get(note.pitch);
    if (previous?.tick === note.tick) {
      previous.velocity = Math.max(previous.velocity, note.velocity);
      previous.off = Math.max(previous.off, note.off);
      continue;
    }
    if (previous) previous.off = Math.min(previous.off, note.tick);
    last.set(note.pitch, note);
    unique.push(note);
  }
  for (const { pitch, velocity, tick, off } of unique) {
    events.push({ tick, data: [0x90 + channel, pitch, velocity] }, { tick: off, data: [0x80 + channel, pitch, 0] });
  }
  return events;
}

function bytes(value: number, width: number): number[] {
  return Array.from({ length: width }, (_, i) => (value >>> ((width - i - 1) * 8)) & 255);
}

function variable(value: number): number[] {
  const result = [value & 127];
  while ((value >>>= 7)) result.unshift((value & 127) | 128);
  return result;
}

function textEvent(type: number, text: string, tick = 0): Event {
  const data = Array.from(encoder.encode(text));
  return { tick, data: [0xff, type, ...variable(data.length), ...data] };
}

function track(events: Event[], end: number): number[] {
  const data: number[] = [];
  let position = 0;
  // Write note-offs before simultaneous note-ons to preserve repeated notes.
  events.sort((a, b) => a.tick - b.tick || Number(b.data[0] >> 4 === 8) - Number(a.data[0] >> 4 === 8));
  for (const event of events) {
    data.push(...variable(event.tick - position), ...event.data);
    position = event.tick;
  }
  data.push(...variable(Math.max(0, end - position)), 0xff, 0x2f, 0);
  return [...encoder.encode('MTrk'), ...bytes(data.length, 4), ...data];
}

/** Type 1 Standard MIDI File. Use actual Strudel onsets so swing, note lengths,
 * fills and the articulation of each patch also survive the trip to a DAW. */
export function encodeMidi(
  phrases: PhraseEvents[], bpm: number, mix: Mix, title: string, noteToMidi: (note: string) => number,
): Uint8Array<ArrayBuffer> {
  const end = phrases.length * PPQ * 16;
  const conductor = [
    textEvent(3, title),
    { tick: 0, data: [0xff, 0x51, 3, ...bytes(Math.round(60000000 / bpm), 3)] },
    { tick: 0, data: [0xff, 0x58, 4, 4, 2, 24, 8] },
  ];
  // A gain also makes up for a quiet sample, which a DAW does not have. Take
  // the accents from it, relative to the part, and the balance from the ladder.
  const loudest = new Map<Role, number>();
  for (const hap of phrases.flatMap(p => p.events)) {
    const role = roleOf(hap);
    loudest.set(role, Math.max(loudest.get(role) ?? 0, hap.value.gain ?? 0.3));
  }
  const tracks = new Map<Role, Part>();
  for (const { offset, section, events } of phrases) {
    if (section) conductor.push(textEvent(6, section, offset * PPQ * 4));
    for (const hap of events) {
      const role = roleOf(hap);
      const level = gainFor(mix, role);
      if (!level) continue;
      const v = hap.value;
      const pitch = role === 'pulse' ? DRUM[v.s] : typeof v.note === 'number' ? v.note : noteToMidi(v.note!);
      if (!(pitch >= 0 && pitch <= 127)) continue;
      const channel = role === 'pulse' ? 9 : ROLES.indexOf(role);
      // Round both boundaries on the absolute MIDI clock. Clamping a
      // negative first onset must not push its release into the next hit.
      const nudge = (v.nudge ?? 0) * bpm * PPQ / 60;
      const at = (bar: number) => Math.round((offset + bar) * PPQ * 4 + nudge);
      const tick = Math.max(0, at(Number(hap.whole.begin)));
      const off = Math.min(end, Math.max(tick + 1, at(Number(hap.whole.end))));
      if (off <= tick) continue;
      if (!tracks.has(role)) {
        const program = gm[v.s]?.[0] ? Number(gm[v.s][0].slice(0, 3)) : PROGRAM[role];
        const pan = Math.round(Number(v.pan ?? 0.5) * 127);
        tracks.set(role, { channel, notes: [], setup: [
          textEvent(3, role === 'pulse' ? 'Drums' : role[0].toUpperCase() + role.slice(1)),
          { tick: 0, data: [0xc0 + channel, program] },
          { tick: 0, data: [0xb0 + channel, 10, pan] },
        ] });
      }
      const accent = (v.gain ?? 0.3) / loudest.get(role)!;
      const balance = 10 ** ((PART_LEVEL[role] - PART_LEVEL.lead) / 20);
      const velocity = Math.max(1, Math.min(127, Math.round(Math.sqrt(accent * balance * level) * 108)));
      tracks.get(role)!.notes.push({ pitch: Math.round(pitch), velocity, tick, off });
    }
  }
  if (!tracks.size) throw new Error('Unmute a part in this section before exporting.');
  const chunks = [conductor, ...Array.from(tracks.values(), partEvents)].map(events => track(events, end));
  const header = [...encoder.encode('MThd'), 0, 0, 0, 6, 0, 1, ...bytes(chunks.length, 2), ...bytes(PPQ, 2)];
  return Uint8Array.from(header.concat(...chunks));
}
