import { getSceneAnalyser, nowSeconds, onNote } from '../strudel/bridge';
import type { RuntimeState } from '../engine2/runtime';
import { Constellation, sunOf } from './constellation';
import { MOODS, type MoodArt } from './moods';

const TAU = Math.PI * 2;
const { sin, cos, exp, pow } = Math;
const hill = (x: number) => exp(-x * x);

function rng(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

/** A printed sky behind a live contour plot. The grain, stars and disc are
 * drawn only when the palette or dimensions change. */
function paintSky(ctx: CanvasRenderingContext2D, w: number, h: number, palette: MoodArt, seed: number): void {
  const random = rng(seed);
  const { x, y, r } = sunOf(w, h);
  ctx.fillStyle = palette.sky;
  ctx.fillRect(0, 0, w, h);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1.55, 1);
  const aura = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 3.15);
  aura.addColorStop(0, palette.glow);
  aura.addColorStop(0.29, palette.haze + 'ef');
  aura.addColorStop(0.61, palette.haze + '63');
  aura.addColorStop(1, palette.sky + '00');
  ctx.fillStyle = aura;
  ctx.fillRect(-w, -h, w * 2, h * 2);
  ctx.restore();

  // Irregular specks and a few diffraction spikes out in the dark.
  for (let i = 0; i < w * h / 410; i++) {
    const sx = random() * w;
    const sy = random() * h * 0.84;
    if (Math.hypot(sx - x, sy - y) < r) continue;
    const size = 0.21 + pow(random(), 4) * 0.89;
    ctx.globalAlpha = 0.2 + random() * 0.66;
    ctx.fillStyle = i % 4 ? '#fff3dc' : palette.line;
    ctx.beginPath();
    ctx.arc(sx, sy, size, 0, TAU);
    ctx.fill();
    if (size > 0.9 && i % 5 === 0) {
      ctx.fillRect(sx - 0.32, sy - 3.5, 0.64, 7);
      ctx.fillRect(sx - 2.5, sy - 0.32, 5, 0.64);
    }
  }
  ctx.globalAlpha = 1;
  const halo = ctx.createRadialGradient(x, y, r * 0.98, x, y, r * 1.65);
  halo.addColorStop(0, palette.glow + 'bb');
  halo.addColorStop(0.3, palette.glow + '43');
  halo.addColorStop(1, palette.glow + '00');
  ctx.fillStyle = halo;
  ctx.fillRect(x - r * 2, y - r * 2, r * 4, r * 4);

  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.clip();
  const sun = ctx.createLinearGradient(x, y - r, x, y + r * 0.78);
  sun.addColorStop(0, palette.sun);
  sun.addColorStop(0.58, palette.line);
  sun.addColorStop(1, palette.glow);
  ctx.fillStyle = sun;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  // Horizontal cuts broaden towards the horizon.
  ctx.fillStyle = palette.haze;
  for (let i = 1; i <= 13; i++) {
    ctx.globalAlpha = Math.min(1, i / 7);
    ctx.fillRect(x - r, y + (i - 5) * 0.109 * r, 2 * r, (0.004 + i * 0.0036) * r);
  }
  ctx.restore();
  // Thin, broken orbital arcs around the sun.
  ctx.lineWidth = 0.65;
  for (const [radius, start, end, alpha] of [[1.17, 3.1, 6.4, '66'], [1.56, 3.25, 5.74, '42'], [2.29, 3.48, 5.92, '32']] as const) {
    ctx.beginPath();
    ctx.arc(x, y, r * radius, start, end);
    ctx.strokeStyle = palette.sun + alpha;
    ctx.stroke();
  }
  for (const [radius, theta, size] of [[1.17, 3.91, 2.6], [1.56, 5.44, 3.35], [2.29, 3.68, 1.8]]) {
    ctx.beginPath();
    ctx.arc(x + cos(theta) * r * radius, y + sin(theta) * r * radius, size, 0, TAU);
    ctx.fillStyle = palette.sun;
    ctx.fill();
  }

  // Small repeat tile keeps full-bleed mode light on mobile memory.
  const grain = document.createElement('canvas');
  grain.width = grain.height = 180;
  const gc = grain.getContext('2d')!;
  const noise = gc.createImageData(180, 180);
  for (let i = 0; i < noise.data.length; i += 4) {
    const v = random();
    noise.data[i] = noise.data[i + 1] = noise.data[i + 2] = v < 0.5 ? 0 : 255;
    noise.data[i + 3] = Math.abs(v - 0.5) * 29;
  }
  gc.putImageData(noise, 0, 0);
  ctx.fillStyle = ctx.createPattern(grain, 'repeat')!;
  ctx.fillRect(0, 0, w, h);
}

/** Cache the common coordinates for all three ridges until the scene resizes. */
function contourGrid(w: number, h: number) {
  const { phone, tall } = sunOf(w, h);
  const count = Math.min(260, Math.max(98, Math.round(w / 5.8)));
  const horizon = phone ? 0.742 : tall ? 0.72 : 0.611;
  const points = Array.from({ length: count + 1 }, (_, i) => {
    const x = i / count;
    const u = tall ? 0.15 + x * 0.82 : x;
    const base = horizon + (tall ? 0 : 0.135 * hill((u - 0.13) / 0.24));
    return { x: x * w, u, base };
  });
  return { points, height: phone ? 0.53 : tall ? 0.65 : 1 };
}

/** The ridgelines are cross sections of moving sine fields. Low frequencies
 * lift the range, mids displace the ridges, treble adds fine ripples. */
function paintContours(
  ctx: CanvasRenderingContext2D, w: number, h: number, colors: MoodArt,
  grid: ReturnType<typeof contourGrid>, time: number, bass: number, mid: number, high: number, variation: number,
): void {
  const detail = Math.min(1.2, Math.max(0.75, h / 350));
  const strands = Math.round(41 * detail);
  const a = time * 0.38;
  const b = variation * 0.58;
  const ridge = 0.55 + 0.045 * sin(a + b);
  const height = grid.height * (1 + bass * 0.19);
  ctx.lineWidth = 0.85;
  ctx.lineJoin = 'bevel';
  for (let layer = 0; layer < 3; layer++) {
    const fade = ctx.createLinearGradient(0, 0, w, 0);
    fade.addColorStop(0, layer === 2 ? colors.line : colors.shadow);
    fade.addColorStop(0.33, colors.shadow);
    fade.addColorStop(0.54, layer === 1 ? colors.line : colors.glow);
    fade.addColorStop(0.74, layer === 0 ? colors.sun : colors.line);
    fade.addColorStop(1, layer === 0 ? colors.line : colors.shadow);
    const ink = ctx.createLinearGradient(0, h * 0.34, 0, h * 0.98);
    ink.addColorStop(0, layer === 0 ? colors.haze : colors.sky);
    ink.addColorStop(0.55, layer === 0 ? colors.sky : '#15121e');
    ink.addColorStop(1, '#0d0c12');
    const lines = layer === 2 ? strands : Math.round(0.83 * strands);
    ctx.strokeStyle = fade;
    for (let j = 0; j < lines; j++) {
      const t = j / lines;
      const phase = a + t * 2.45 + layer * 1.25;
      const phase2 = b + time * 0.2 - t * 3.1;
      ctx.beginPath();
      for (const { x, u, base } of grid.points) {
        const mountain = hill((u - ridge + t * 0.105 + layer * 0.038) / (layer === 0 ? 0.092 : 0.13));
        const east = hill((u - 0.99 - t * 0.11 + layer * 0.04) / 0.123);
        const ripple = sin(u * 19 + phase) * 0.034 + cos(u * 34 - phase2) * (0.013 + mid * 0.018)
          + sin(u * 63 + phase2 + 3 * sin(u * 13 + phase)) * (0.005 + high * 0.019);
        const wave = mountain * (0.265 - layer * 0.049) + east * (0.30 - layer * 0.012)
          + 0.052 * sin(u * 13 - phase2 + layer) + ripple * (0.65 + mountain + east * 0.85);
        const y = base + 0.077 * layer + (layer === 2 ? 0.34 : 0.244) * t - wave * height;
        ctx.lineTo(x, y * h);
      }
      if (j === 0) {
        ctx.lineTo(w, h + 20);
        ctx.lineTo(0, h + 20);
        ctx.closePath();
        ctx.fillStyle = ink;
        ctx.fill();
      }
      ctx.globalAlpha = (1 - t * 0.77) * (j === 0 ? 1 : 0.8 + high * 0.19);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
}

/** Milliseconds between paintings. The landscape moves slowly, so half the
 * display rate looks smooth. A machine that cannot keep up gets the slower
 * one, because the music has priority. */
const SMOOTH = 32;
const RELAXED = 49;

export class Visualizer {
  private ctx: CanvasRenderingContext2D;
  private sky = document.createElement('canvas');
  private data = new Uint8Array(1024);
  private state?: RuntimeState;
  private frame?: number;
  private grid?: ReturnType<typeof contourGrid>;
  private width = 0;
  private height = 0;
  private visible = true;
  private last = 0;
  private woke = 0;
  private pace = 16;
  /** Someone is playing by hand, with or without the band. */
  private awake = 0;
  private stars = new Constellation();
  private time = 0;
  private bass = 0;
  private mid = 0;
  private high = 0;
  private reduced = matchMedia('(prefers-reduced-motion: reduce)');

  constructor(private canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext('2d', { alpha: false })!;
    onNote(note => {
      if (note.live) this.awake = performance.now() + 9000;
      if (this.frame === undefined && note.live) this.refresh();
      if (this.frame !== undefined) this.stars.hear(note);
    });
    new ResizeObserver(() => this.resize()).observe(canvas);
    new IntersectionObserver(([entry]) => {
      const visible = entry.intersectionRatio >= 0.01;
      if (visible === this.visible) return;
      this.visible = visible;
      this.refresh();
    }, { threshold: 0.01 }).observe(canvas);
    this.reduced.addEventListener('change', () => this.refresh());
    document.addEventListener('visibilitychange', () => this.refresh());
  }

  update(state: RuntimeState) {
    const repaint = state.mood !== this.state?.mood || state.seed !== this.state?.seed;
    const toggle = state.playing !== this.state?.playing;
    this.state = state;
    if (state.playing) this.stars.sync(nowSeconds(), state.phrasePosition, state.tempo);
    if (repaint) {
      this.time = 0;
      this.bass = this.mid = this.high = 0;
      this.stars.clear();
      this.resize(true);
    }
    if (toggle) this.refresh();
  }

  private refresh() {
    if (this.frame !== undefined) cancelAnimationFrame(this.frame);
    this.frame = undefined;
    this.last = this.woke = 0;
    if (this.visible && this.lively && !this.reduced.matches && !document.hidden) {
      this.frame = requestAnimationFrame(this.loop);
    }
  }

  private get lively(): boolean {
    return !!this.state?.playing || performance.now() < this.awake;
  }

  private resize(repaint = false) {
    const { clientWidth: width, clientHeight: height } = this.canvas;
    if (!this.state || !width || !height) return;
    const scale = Math.min(devicePixelRatio, 2, 2200 / width, 1600 / height);
    if (!repaint && this.width === width && this.height === height && this.canvas.width === Math.round(width * scale)) return;
    this.width = width;
    this.height = height;
    this.grid = contourGrid(width, height);
    this.canvas.width = this.sky.width = Math.round(width * scale);
    this.canvas.height = this.sky.height = Math.round(height * scale);
    const ctx = this.sky.getContext('2d', { alpha: false })!;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    this.ctx.setTransform(scale, 0, 0, scale, 0, 0);
    paintSky(ctx, width, height, MOODS[this.state.mood], this.state.seed);
    this.draw();
  }

  private loop = (timestamp: number) => {
    this.frame = this.lively ? requestAnimationFrame(this.loop) : undefined;
    if (this.woke) this.pace += (Math.min(100, timestamp - this.woke) - this.pace) * 0.04;
    this.woke = timestamp;
    if (this.last && timestamp - this.last < (this.pace > 26 ? RELAXED : SMOOTH)) return;
    const elapsed = this.last ? Math.min(0.08, (timestamp - this.last) / 1000) : 0;
    this.time += elapsed;
    this.last = timestamp;
    // The same glide at any frame rate.
    const glide = (amount: number) => 1 - (1 - amount) ** (elapsed / 0.05);
    const analyser = getSceneAnalyser();
    if (analyser) {
      analyser.getByteFrequencyData(this.data);
      const band = (left: number, right: number) => {
        let peak = 0;
        for (let i = left; i < right; i++) peak = Math.max(peak, this.data[i]);
        return Math.max(0, (peak - 65) / 190);
      };
      this.bass += (band(1, 8) - this.bass) * glide(0.2);
      this.mid += (band(8, 68) - this.mid) * glide(0.19);
      this.high += (band(68, 480) - this.high) * glide(0.35);
    }
    this.draw();
  };

  private draw() {
    if (!this.state || !this.grid) return;
    const { width: w, height: h } = this;
    this.ctx.drawImage(this.sky, 0, 0, w, h);
    const { sun } = MOODS[this.state.mood];
    this.stars.paint(this.ctx, w, h, nowSeconds(), sun, '#ffffff');
    paintContours(this.ctx, w, h, MOODS[this.state.mood], this.grid, this.time, this.bass, this.mid, this.high,
      (this.state.seed % 97) / 97 - 0.5);
  }
}
