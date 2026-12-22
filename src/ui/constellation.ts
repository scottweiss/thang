import type { NoteEvent } from '../strudel/rack';

const TAU = Math.PI * 2;

/** Where the sun stands. The sky and the constellations both need it. */
export function sunOf(w: number, h: number) {
  const phone = w <= 650 && h <= 410;
  const tall = phone || w < h * 1.65;
  const x = w * (tall ? 0.687 : 0.738);
  const r = Math.min(h * (phone ? 0.19 : 0.288), w * (tall ? 0.22 : 0.14));
  // On phones the metadata sits above the illustration. Reserve its space
  // even on a short screen, where the sun would shine through the chord.
  const y = phone ? Math.max(h * 0.59, 144 + r) : h * (tall ? 0.534 : 0.456);
  return { x, y, r, phone, tall };
}

interface Star {
  /** Position in the phrase, from 0 to 1. */
  x: number;
  midi: number;
  time: number;
  duration: number;
}

type Line = 'lead' | 'live' | 'color';

interface Figure {
  start: number;
  lines: Record<Line, Star[]>;
}

const FADE = 3.2;

/** A soft halo, painted once per color. */
const halos = new Map<string, HTMLCanvasElement>();
function halo(ink: string): HTMLCanvasElement {
  let sprite = halos.get(ink);
  if (!sprite) {
    sprite = document.createElement('canvas');
    sprite.width = sprite.height = 64;
    const ctx = sprite.getContext('2d')!;
    const glow = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    glow.addColorStop(0, ink + 'cc');
    glow.addColorStop(0.35, ink + '40');
    glow.addColorStop(1, ink + '00');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 64, 64);
    halos.set(ink, sprite);
  }
  return sprite;
}

/** The melody, drawn as it is played: one star per note, one figure per
 * phrase. It rises over the sun on an arc and fades as the next one starts. */
export class Constellation {
  private figures: Figure[] = [];
  private center?: number;
  private start = 0;
  private length = 8;

  /** The transport's idea of the current phrase, on the audio clock. */
  sync(now: number, position: number, bpm: number): void {
    this.length = 960 / bpm;
    const start = now - position / 4 * this.length;
    // Reports jitter by a few milliseconds. A seek or a new phrase does not.
    if (Math.abs(start - this.start) > 0.2) this.start = start;
  }

  clear(): void {
    this.figures = [];
    this.center = undefined;
  }

  hear({ role, midi, time, duration, live }: NoteEvent): void {
    const line = live ? 'live' : role === 'lead' ? 'lead' : role === 'color' ? 'color' : undefined;
    if (!line) return;
    // Notes are announced before they sound, so some belong to the next phrase.
    const phrase = Math.floor((time - this.start) / this.length + 0.004);
    const start = this.start + phrase * this.length;
    let figure = this.figures.find(f => Math.abs(f.start - start) < 0.3);
    if (!figure) {
      figure = { start, lines: { lead: [], live: [], color: [] } };
      this.figures.push(figure);
      if (this.figures.length > 4) this.figures.shift();
    }
    const x = Math.min(1, Math.max(0, (time - start) / this.length));
    figure.lines[line].push({ x, midi, time, duration });
    if (line !== 'color' || !figure.lines.lead.length) this.center = this.center === undefined ? midi : this.center + (midi - this.center) * 0.06;
  }

  paint(ctx: CanvasRenderingContext2D, w: number, h: number, now: number, tint: string, live: string): void {
    this.figures = this.figures.filter(f => now < f.start + this.length + FADE);
    if (!this.figures.length) return;
    const sun = sunOf(w, h);
    const center = this.center ?? 72;
    const left = sun.phone ? w * 0.06 : w * (sun.tall ? 0.36 : 0.43);
    const right = sun.phone ? w * 0.48 : w * 0.97;
    const place = ({ x, midi }: Star) => {
      const px = left + x * (right - left);
      const away = (px - sun.x) / sun.r;
      const base = sun.phone ? h * 0.565 : sun.y - sun.r * 1.27 + sun.r * 0.085 * away * away;
      const rise = (midi - center) * sun.r * 0.05;
      const reach = sun.r * 0.62;
      return { px, py: Math.max(9, base - Math.max(-reach, Math.min(reach, rise))) };
    };
    ctx.save();
    ctx.lineCap = 'round';
    for (const { start, lines } of this.figures) {
      const fade = Math.min(1, Math.max(0, 1 - (now - start - this.length) / FADE));
      for (const line of ['color', 'lead', 'live'] as const) {
        // Some bands have no lead, or rest it. The detail voice then has the tune.
        const small = line === 'color' && lines.lead.length > 0;
        const ink = line === 'live' ? live : tint;
        ctx.strokeStyle = ctx.fillStyle = ink;
        let from: { px: number; py: number } | undefined;
        for (const star of lines[line]) {
          const age = now - star.time;
          if (age < 0) break;
          const to = place(star);
          if (from && !small) {
            // The thread runs out to each new star as it lights up.
            const reach = 1 - (1 - Math.min(1, age / 0.16)) ** 3;
            ctx.globalAlpha = fade * 0.5;
            ctx.lineWidth = 0.9;
            ctx.beginPath();
            ctx.moveTo(from.px, from.py);
            ctx.lineTo(from.px + (to.px - from.px) * reach, from.py + (to.py - from.py) * reach);
            ctx.stroke();
          }
          from = to;
          const flash = Math.exp(-age / 0.28);
          const held = age < star.duration ? 1 : Math.exp(-(age - star.duration) / 0.5);
          const size = (small ? 0.95 : 1.7) + flash * (small ? 1.1 : 2.4) + held * (small ? 0.2 : 0.7);
          ctx.globalAlpha = fade * Math.min(1, 0.28 + 0.6 * flash + 0.3 * held);
          const glow = size * 5.5;
          ctx.drawImage(halo(ink), to.px - glow, to.py - glow, glow * 2, glow * 2);
          ctx.globalAlpha = fade * (small ? 0.75 : 1);
          ctx.beginPath();
          ctx.arc(to.px, to.py, size, 0, TAU);
          ctx.fill();
          if (small || star.duration < 0.3) continue;
          // Long notes get the same printed spikes as the brightest stars.
          const spike = 5 + held * 5 + flash * 6;
          ctx.globalAlpha = fade * (0.35 + 0.5 * held);
          ctx.fillRect(to.px - 0.35, to.py - spike, 0.7, spike * 2);
          ctx.fillRect(to.px - spike * 0.75, to.py - 0.35, spike * 1.5, 0.7);
        }
      }
    }
    ctx.restore();
  }
}
