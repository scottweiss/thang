import type { Mood } from '../types';
import type { RuntimeState } from '../engine2/runtime';

type SectionType = RuntimeState['sectionType'];

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  life: number;
  maxLife: number;
  hue: number;
}

const MOOD_PALETTES: Record<Mood, { bg: string; hues: number[]; saturation: number; lightness: number }> = {
  ambient: { bg: '#06060f', hues: [220, 260, 280, 200], saturation: 40, lightness: 25 },
  plantasia: { bg: '#08100a', hues: [90, 110, 140, 75], saturation: 45, lightness: 45 },
  downtempo: { bg: '#0a0808', hues: [20, 35, 280, 320], saturation: 35, lightness: 30 },
  lofi: { bg: '#0c0a08', hues: [330, 20, 40, 350], saturation: 25, lightness: 35 },
  trance: { bg: '#040810', hues: [190, 210, 240, 170], saturation: 60, lightness: 40 },
  avril: { bg: '#0a0806', hues: [35, 45, 25, 15], saturation: 25, lightness: 35 },
  xtal: { bg: '#04060e', hues: [200, 220, 240, 260], saturation: 45, lightness: 30 },
  syro: { bg: '#0a0410', hues: [280, 300, 320, 340], saturation: 55, lightness: 40 },
  blockhead: { bg: '#0a0806', hues: [20, 35, 45, 15], saturation: 30, lightness: 35 },
  flim: { bg: '#060a0a', hues: [160, 175, 190, 200], saturation: 35, lightness: 35 },
  disco: { bg: '#0c0608', hues: [320, 340, 40, 60], saturation: 55, lightness: 45 },
  dnb: { bg: '#04080c', hues: [180, 200, 280, 340], saturation: 50, lightness: 38 },
};

const SECTION_ENERGY: Record<SectionType, number> = {
  intro: 0.15, build: 0.4, peak: 1.0, breakdown: 0.25, groove: 0.7,
};

export class Visualizer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private particles: Particle[] = [];
  private animId: number | null = null;
  private state: RuntimeState | null = null;

  // Smoothly interpolated values
  private currentHue = 220;
  private targetHue = 220;
  private currentIntensity = 0.5;
  private currentMood: Mood = 'downtempo';
  private currentSection: SectionType = 'intro';
  private sectionEnergy = 0;
  private targetSectionEnergy = 0;
  private pulseIntensity = 0;
  private sectionFlash = 0;
  private time = 0;

  constructor(container: HTMLElement) {
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'visualizer-canvas';
    container.appendChild(this.canvas);
    this.ctx = this.canvas.getContext('2d')!;

    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  private resize(): void {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
  }

  update(state: RuntimeState): void {
    const prevMood = this.state?.mood as Mood | undefined;
    this.state = state;

    this.currentIntensity += (state.intensity - this.currentIntensity) * 0.1;

    if (state.mood !== prevMood) {
      this.currentMood = state.mood as Mood;
    }

    this.currentSection = state.sectionType;
    this.targetSectionEnergy = SECTION_ENERGY[state.sectionType] ?? state.intensity;

    if (state.chordChanged) {
      this.pulseIntensity = 1;
      const palette = MOOD_PALETTES[state.mood as Mood];
      // Cycle hue by chord degree so each chord paints a different colour
      const hueIdx = ((state.currentChordDegree % palette.hues.length) + palette.hues.length) % palette.hues.length;
      this.targetHue = palette.hues[hueIdx];
    }

    if (state.sectionChanged) {
      this.pulseIntensity = Math.max(this.pulseIntensity, 1.5);
      this.sectionFlash = 1;
    }
  }

  start(): void {
    if (this.animId !== null) return;
    const loop = () => {
      this.render();
      this.animId = requestAnimationFrame(loop);
    };
    loop();
  }

  stop(): void {
    if (this.animId !== null) {
      cancelAnimationFrame(this.animId);
      this.animId = null;
    }
  }

  private render(): void {
    const { ctx, canvas } = this;
    const w = canvas.width;
    const h = canvas.height;
    const palette = MOOD_PALETTES[this.currentMood];

    this.time += 0.016;
    this.currentHue += (this.targetHue - this.currentHue) * 0.02;
    this.sectionEnergy += (this.targetSectionEnergy - this.sectionEnergy) * 0.03;
    this.pulseIntensity *= 0.97;
    this.sectionFlash *= 0.94;

    // Background fade (creates trails)
    const fadeAlpha = this.currentMood === 'trance' ? 0.12 : this.currentMood === 'syro' ? 0.14 : this.currentMood === 'avril' ? 0.04 : this.currentMood === 'xtal' ? 0.03 : this.currentMood === 'flim' ? 0.04 : this.currentMood === 'disco' ? 0.1 : 0.06;
    ctx.fillStyle = palette.bg;
    ctx.globalAlpha = fadeAlpha + this.pulseIntensity * 0.05;
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = 1;

    // Spawn particles
    const spawnRate = this.getSpawnRate();
    for (let i = 0; i < spawnRate; i++) {
      this.particles.push(this.createParticle(w, h, palette));
    }

    // Update and draw particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      this.updateParticle(p, w, h);
      p.life--;

      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }

      this.drawParticle(ctx, p, palette);
    }

    if ((this.currentMood === 'ambient' || this.currentMood === 'downtempo' || this.currentMood === 'avril' || this.currentMood === 'xtal' || this.currentMood === 'blockhead' || this.currentMood === 'flim') && this.particles.length > 2) {
      const connectDist = 80 + this.sectionEnergy * 60;
      ctx.strokeStyle = `hsla(${this.currentHue}, ${palette.saturation}%, ${palette.lightness + 10}%, 0.06)`;
      ctx.lineWidth = 0.5;
      const maxConnections = Math.min(this.particles.length, 80);
      for (let i = 0; i < maxConnections; i++) {
        const a = this.particles[i];
        for (let j = i + 1; j < maxConnections; j++) {
          const b = this.particles[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const dist = dx * dx + dy * dy;
          if (dist < connectDist * connectDist) {
            const lineAlpha = (1 - Math.sqrt(dist) / connectDist) * 0.08 * a.alpha * b.alpha;
            ctx.strokeStyle = `hsla(${this.currentHue}, ${palette.saturation}%, ${palette.lightness + 10}%, ${lineAlpha})`;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }
    }

    if (this.pulseIntensity > 0.05) {
      const glowSize = 0.3 + this.sectionEnergy * 0.2;
      const gradient = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w * glowSize);
      gradient.addColorStop(0, `hsla(${this.currentHue}, ${palette.saturation}%, ${palette.lightness}%, ${this.pulseIntensity * 0.15})`);
      gradient.addColorStop(1, 'transparent');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, w, h);
    }

    if (this.sectionEnergy > 0.3) {
      const breathe = Math.sin(this.time * 0.3) * 0.5 + 0.5;
      const glowAlpha = (this.sectionEnergy - 0.3) * 0.04 * breathe;
      const gradient = ctx.createRadialGradient(w / 2, h * 0.6, 0, w / 2, h * 0.6, w * 0.6);
      gradient.addColorStop(0, `hsla(${this.currentHue}, ${palette.saturation}%, ${palette.lightness * 0.5}%, ${glowAlpha})`);
      gradient.addColorStop(1, 'transparent');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, w, h);
    }

    if (this.sectionFlash > 0.05) {
      const flashProgress = 1 - this.sectionFlash;
      const flashX = flashProgress * w * 1.4 - w * 0.2;
      const flashWidth = w * 0.15;
      const gradient = ctx.createLinearGradient(flashX - flashWidth, 0, flashX + flashWidth, 0);
      gradient.addColorStop(0, 'transparent');
      gradient.addColorStop(0.5, `hsla(${this.currentHue}, ${palette.saturation}%, ${palette.lightness + 20}%, ${this.sectionFlash * 0.12})`);
      gradient.addColorStop(1, 'transparent');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, w, h);
    }

    const vignetteAlpha = 0.15 + this.sectionEnergy * 0.1;
    const vignette = ctx.createRadialGradient(w / 2, h / 2, w * 0.25, w / 2, h / 2, w * 0.75);
    vignette.addColorStop(0, 'transparent');
    vignette.addColorStop(1, `rgba(0, 0, 0, ${vignetteAlpha})`);
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, w, h);

    const maxParticles = 300 + Math.floor(this.sectionEnergy * 300);
    if (this.particles.length > maxParticles) {
      this.particles.splice(0, this.particles.length - maxParticles);
    }
  }

  private getSpawnRate(): number {
    const base = {
      ambient: 0.3,
      plantasia: 0.3,
      downtempo: 0.8,
      lofi: 1.2,
      trance: 2.5,
      avril: 0.2,
      xtal: 0.4,
      syro: 3.0,
      blockhead: 1.0,
      flim: 0.3,
      disco: 2.0,
      dnb: 2.2,
    }[this.currentMood];
    const sectionMult = 0.4 + this.sectionEnergy * 0.8;
    return Math.ceil(base * (0.5 + this.currentIntensity) * sectionMult + this.pulseIntensity * 3);
  }

  private createParticle(w: number, h: number, palette: typeof MOOD_PALETTES[Mood]): Particle {
    // Use intensity as a stand-in for the old "spaciousness" — peaks pull
    // particles closer to the centre, intros let them drift wider.
    const spread = 1 - this.currentIntensity * 0.5;
    const cx = w / 2;
    const cy = h / 2;

    let x: number, y: number, vx: number, vy: number, size: number, maxLife: number;

    switch (this.currentMood) {
      case 'ambient': {
        const angle = Math.random() * Math.PI * 2;
        const dist = w * 0.3 + Math.random() * w * 0.3 * spread;
        x = cx + Math.cos(angle) * dist;
        y = cy + Math.sin(angle) * dist;
        vx = (Math.random() - 0.5) * 0.3;
        vy = (Math.random() - 0.5) * 0.3;
        size = 2 + Math.random() * 6;
        maxLife = 200 + Math.random() * 300;
        break;
      }
      case 'downtempo': {
        x = Math.random() * w;
        y = h + 10;
        vx = (Math.random() - 0.5) * 0.8;
        vy = -(0.3 + Math.random() * 0.8);
        size = 1.5 + Math.random() * 4;
        maxLife = 150 + Math.random() * 200;
        break;
      }
      case 'lofi': {
        x = Math.random() * w;
        y = Math.random() * h;
        vx = (Math.random() - 0.5) * 0.4;
        vy = -(0.1 + Math.random() * 0.3);
        size = 1 + Math.random() * 2.5;
        maxLife = 100 + Math.random() * 150;
        break;
      }
      case 'trance': {
        const angle = Math.random() * Math.PI * 2;
        const speed = 1 + Math.random() * 3;
        x = cx + (Math.random() - 0.5) * 60;
        y = cy + (Math.random() - 0.5) * 60;
        vx = Math.cos(angle) * speed;
        vy = Math.sin(angle) * speed;
        size = 1 + Math.random() * 3;
        maxLife = 60 + Math.random() * 100;
        break;
      }
      case 'avril': {
        x = Math.random() * w;
        y = Math.random() * h * 0.3;
        vx = (Math.random() - 0.5) * 0.15;
        vy = 0.05 + Math.random() * 0.15;
        size = 0.8 + Math.random() * 1.8;
        maxLife = 300 + Math.random() * 400;
        break;
      }
      case 'xtal': {
        const angle = Math.random() * Math.PI * 2;
        const dist = w * 0.2 + Math.random() * w * 0.4 * spread;
        x = cx + Math.cos(angle) * dist;
        y = cy + Math.sin(angle) * dist;
        vx = (Math.random() - 0.5) * 0.2;
        vy = (Math.random() - 0.5) * 0.2;
        size = 2.5 + Math.random() * 7;
        maxLife = 250 + Math.random() * 400;
        break;
      }
      case 'syro': {
        const spawnX = Math.random() * w;
        const spawnY = Math.random() * h;
        const angle = Math.random() * Math.PI * 2;
        const speed = 1.5 + Math.random() * 4;
        x = spawnX;
        y = spawnY;
        vx = Math.cos(angle) * speed;
        vy = Math.sin(angle) * speed;
        size = 0.8 + Math.random() * 2.5;
        maxLife = 40 + Math.random() * 80;
        break;
      }
      case 'blockhead': {
        x = Math.random() * w;
        y = h + 10;
        vx = (Math.random() - 0.5) * 0.6;
        vy = -(0.2 + Math.random() * 0.6);
        size = 1.5 + Math.random() * 4.5;
        maxLife = 160 + Math.random() * 250;
        break;
      }
      case 'flim': {
        x = Math.random() * w;
        y = Math.random() * h * 0.4;
        vx = (Math.random() - 0.5) * 0.12;
        vy = 0.03 + Math.random() * 0.1;
        size = 0.6 + Math.random() * 1.5;
        maxLife = 350 + Math.random() * 450;
        break;
      }
      case 'disco': {
        const angle = (Math.random() - 0.5) * Math.PI * 0.6 - Math.PI / 2;
        const speed = 1.5 + Math.random() * 2.5;
        x = Math.random() * w;
        y = h * 0.7 + Math.random() * h * 0.3;
        vx = Math.cos(angle) * speed;
        vy = Math.sin(angle) * speed;
        size = 1.5 + Math.random() * 3.5;
        maxLife = 80 + Math.random() * 120;
        break;
      }
      case 'plantasia': {
        x = Math.random() * w;
        y = h + 10;
        vx = (Math.random() - 0.5) * 0.2;
        vy = -(0.15 + Math.random() * 0.3);
        size = 1.5 + Math.random() * 3;
        maxLife = 280 + Math.random() * 300;
        break;
      }
      case 'dnb': {
        // Streaks racing across the screen — the energy of a fast break.
        const fromLeft = Math.random() < 0.5;
        x = fromLeft ? -10 : w + 10;
        y = Math.random() * h;
        const speed = 3 + Math.random() * 5;
        vx = fromLeft ? speed : -speed;
        vy = (Math.random() - 0.5) * 0.6;
        size = 1 + Math.random() * 2.5;
        maxLife = 50 + Math.random() * 80;
        break;
      }
    }

    size *= (0.7 + this.sectionEnergy * 0.5);

    const hue = palette.hues[Math.floor(Math.random() * palette.hues.length)];

    return { x, y, vx, vy, size, alpha: 1, life: maxLife, maxLife, hue };
  }

  private updateParticle(p: Particle, w: number, h: number): void {
    switch (this.currentMood) {
      case 'ambient': {
        const dx = p.x - w / 2;
        const dy = p.y - h / 2;
        const dist = Math.sqrt(dx * dx + dy * dy) + 0.1;
        p.vx += (-dy / dist) * 0.01;
        p.vy += (dx / dist) * 0.01;
        p.vx *= 0.998;
        p.vy *= 0.998;
        break;
      }
      case 'downtempo': {
        p.vx += Math.sin(this.time * 0.5 + p.y * 0.01) * 0.02;
        p.vx *= 0.99;
        break;
      }
      case 'lofi': {
        p.vx += (Math.random() - 0.5) * 0.08;
        p.vy += (Math.random() - 0.5) * 0.06;
        p.vx *= 0.98;
        p.vy *= 0.98;
        break;
      }
      case 'trance': {
        const dx = p.x - w / 2;
        const dy = p.y - h / 2;
        const dist = Math.sqrt(dx * dx + dy * dy) + 0.1;
        p.vx += (dx / dist) * 0.02;
        p.vy += (dy / dist) * 0.02;
        break;
      }
      case 'avril': {
        p.vx += Math.sin(this.time * 0.2 + p.x * 0.005) * 0.005;
        p.vx *= 0.995;
        p.vy *= 0.999;
        break;
      }
      case 'xtal': {
        const dx = p.x - w / 2;
        const dy = p.y - h / 2;
        const dist = Math.sqrt(dx * dx + dy * dy) + 0.1;
        p.vx += (-dy / dist) * 0.008;
        p.vy += (dx / dist) * 0.008;
        p.vx *= 0.997;
        p.vy *= 0.997;
        break;
      }
      case 'syro': {
        p.vx += (Math.random() - 0.5) * 0.3;
        p.vy += (Math.random() - 0.5) * 0.3;
        p.vx *= 0.96;
        p.vy *= 0.96;
        break;
      }
      case 'blockhead': {
        p.vx += Math.sin(this.time * 0.4 + p.y * 0.008) * 0.015;
        p.vx *= 0.99;
        break;
      }
      case 'flim': {
        p.vx += Math.sin(this.time * 0.15 + p.x * 0.004) * 0.003;
        p.vx *= 0.997;
        p.vy *= 0.999;
        break;
      }
      case 'disco': {
        p.vx += Math.sin(this.time * 0.8 + p.y * 0.015) * 0.04;
        p.vy -= 0.01;
        p.vx *= 0.98;
        p.vy *= 0.99;
        break;
      }
      case 'plantasia': {
        p.vx += Math.sin(this.time * 0.18 + p.y * 0.006) * 0.006;
        p.vy -= 0.002;
        p.vx *= 0.995;
        p.vy *= 0.998;
        break;
      }
      case 'dnb': {
        // Slight vertical drift; horizontal speed mostly preserved (streaks)
        p.vy += Math.sin(this.time * 0.6 + p.x * 0.01) * 0.04;
        p.vx *= 0.995;
        p.vy *= 0.97;
        break;
      }
    }

    p.x += p.vx;
    p.y += p.vy;
    p.alpha = (p.life / p.maxLife) * (1 - Math.pow(1 - p.life / p.maxLife, 3));
  }

  private drawParticle(ctx: CanvasRenderingContext2D, p: Particle, palette: typeof MOOD_PALETTES[Mood]): void {
    const brightness = palette.lightness + this.currentIntensity * 20;
    const alpha = p.alpha * (0.3 + this.currentIntensity * 0.4);

    ctx.beginPath();

    if ((this.currentMood === 'trance' || this.currentMood === 'syro' || this.currentMood === 'disco') && p.size > 2) {
      ctx.moveTo(p.x, p.y - p.size);
      ctx.lineTo(p.x + p.size * 0.6, p.y);
      ctx.lineTo(p.x, p.y + p.size);
      ctx.lineTo(p.x - p.size * 0.6, p.y);
      ctx.closePath();
    } else {
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    }

    ctx.fillStyle = `hsla(${p.hue}, ${palette.saturation}%, ${brightness}%, ${alpha})`;
    ctx.fill();

    if (p.size > 3 && this.currentMood !== 'lofi') {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * 2.5, 0, Math.PI * 2);
      ctx.fillStyle = `hsla(${p.hue}, ${palette.saturation}%, ${brightness}%, ${alpha * 0.1})`;
      ctx.fill();
    }
  }
}
