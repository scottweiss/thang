import type { Role } from '../../engine2/types';
import type { RGB } from './cast';
import { FINISH, PRELUDE, VERTEX } from './clay';
import type { Letter } from './lettering';
import type { Player } from './player';
import { SPECIES } from './species';

/** The part of a player's world that is drawn, in heads. */
export const TILE = { left: -1.5, right: 1.5, bottom: -0.2, top: 3.1 };
const TILE_WIDTH = TILE.right - TILE.left;
const TILE_HEIGHT = TILE.top - TILE.bottom;
/** Empty pixels between pictures that share a texture. */
const MARGIN = 2;
/** More pixels than this per CSS pixel make no difference to anyone. */
export const SHARPEST = 2.5;
/** Where the shadow on the wall falls, in heads. */
export const SHADOW = { x: 0.42, y: 0.34 };

const QUAD = /* glsl */ `#version 300 es
in vec2 corner;
uniform vec4 uRect; // x, y, width, height in CSS pixels, y down
uniform vec4 uPart; // the same in the texture
uniform vec2 uSize;
out vec2 vUv;
out vec2 vAt;
void main() {
  vAt = uRect.xy + corner * uRect.zw;
  vUv = uPart.xy + corner * uPart.zw;
  vec2 p = vAt / uSize * 2. - 1.;
  gl_Position = vec4(p.x, -p.y, 0., 1.);
}`;

/** The clay is soft at its outline only. Where a lid meets an eye or a lip a
 * mouth, the picture is smoothed along the edge (FXAA). */
const SPRITE = /* glsl */ `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uMap;
uniform vec4 uTint; // a color, and how much of it
out vec4 outColor;
float light(vec4 c) { return dot(c.rgb, vec3(.3, .59, .11)); }
void main() {
  vec4 c = texture(uMap, vUv);
  if (uTint.a == 0.) {
    vec2 px = 1. / vec2(textureSize(uMap, 0));
    vec4 nw = texture(uMap, vUv - px), ne = texture(uMap, vUv + px * vec2(1, -1)),
      sw = texture(uMap, vUv + px * vec2(-1, 1)), se = texture(uMap, vUv + px);
    vec4 l = vec4(light(nw), light(ne), light(sw), light(se));
    float m = light(c), low = min(m, min(min(l.x, l.y), min(l.z, l.w))), high = max(m, max(max(l.x, l.y), max(l.z, l.w)));
    if (high - low > .06 && min(min(nw.a, ne.a), min(sw.a, se.a)) > .99) {
      vec2 way = vec2(l.z + l.w - l.x - l.y, l.x + l.z - l.y - l.w);
      way = clamp(way / (min(abs(way.x), abs(way.y)) + .02), -6., 6.) * px;
      vec4 near = (texture(uMap, vUv - way / 6.) + texture(uMap, vUv + way / 6.)) / 2.;
      vec4 far = near / 2. + (texture(uMap, vUv - way / 2.) + texture(uMap, vUv + way / 2.)) / 4.;
      c = light(far) < low || light(far) > high ? near : far;
    }
  }
  outColor = mix(c, vec4(uTint.rgb, 1.) * c.a, uTint.a);
}`;

/** The mask holds the front in red, everything in green, and in blue how far
 * back on top of the letter a pixel lies. */
const LETTER = /* glsl */ `#version 300 es
precision highp float;
in vec2 vUv;
in vec2 vAt;
uniform sampler2D uMask;
uniform vec3 uFace, uDone, uTop;
uniform float uPlayed;
uniform vec4 uFeet[8]; // x, half width, how firmly they touch
out vec4 outColor;
void main() {
  vec3 m = texture(uMask, vUv).rgb;
  if (m.g < .004) discard;
  float front = clamp(m.r / m.g, 0., 1.), back = m.b / m.g;
  vec3 top = uTop * mix(1., .95, back);
  float dark = 0.;
  for (int i = 0; i < 8; i++) {
    float x = (vAt.x - uFeet[i].x) / max(uFeet[i].y, 1.), z = (back - .42) / .5;
    dark = max(dark, uFeet[i].z * exp(-x * x * x * x - z * z * 1.4));
  }
  top *= mix(vec3(1.), uFace * .75 + .12, dark * .8);
  vec3 face = mix(uDone, uFace, smoothstep(uPlayed - .6, uPlayed + .6, vAt.x));
  outColor = vec4(mix(top, face, front), 1.) * m.g;
}`;

interface Program {
  program: WebGLProgram;
  at: (name: string) => WebGLUniformLocation | null;
  ready: boolean;
  /** Used before. The first time can take the driver a tenth of a second. */
  warm: boolean;
}

interface Baked {
  texture: WebGLTexture;
  width: number;
  height: number;
}

/** A line of letters where it stands at the moment. */
export interface Row {
  letters: Letter[];
  /** The size it was set at. */
  height: number;
  depth: number;
  /** Where it stands now. */
  left: number;
  baseline: number;
  tall: number;
  /** Per letter: how far it is pressed down or still under the floor, in pixels. */
  drop: number[];
  played: number;
}

export interface Paint {
  wall: RGB;
  floor: RGB;
  gum: RGB;
  /** Flat colors, as they are on screen. */
  face: RGB;
  done: RGB;
  top: RGB;
  shadow: RGB;
}

/** Draws the clay at a modest resolution into one texture and puts the
 * scene together from that, with the letters at full sharpness. */
export class Renderer {
  private gl: WebGL2RenderingContext;
  private bodies = new Map<Role, Program>();
  private letter!: Program;
  private sprite!: Program;
  private atlas!: { texture: WebGLTexture; frame: WebGLFramebuffer; width: number; height: number };
  private lines: Baked[] = [];
  private parallel: KHR_parallel_shader_compile | null = null;
  /** Clay pixels per CSS pixel. */
  detail = 1;
  width = 0;
  height = 0;
  dpr = 1;

  constructor(private canvas: HTMLCanvasElement, restored: () => void) {
    const gl = canvas.getContext('webgl2', { antialias: false, depth: false, stencil: false, failIfMajorPerformanceCaveat: true });
    // Without graphics hardware the clay would keep the whole computer busy.
    // Not every browser counts that as a caveat.
    const info = gl?.getExtension('WEBGL_debug_renderer_info');
    if (!gl || info && /swiftshader|llvmpipe|basic render/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))) throw new Error('No fast WebGL 2');
    this.gl = gl;
    canvas.addEventListener('webglcontextlost', event => event.preventDefault());
    canvas.addEventListener('webglcontextrestored', () => {
      this.setup();
      restored();
    });
    this.setup();
  }

  private setup(): void {
    const { gl } = this;
    this.lines = [];
    this.parallel = gl.getExtension('KHR_parallel_shader_compile');
    this.bodies = new Map(Object.entries(SPECIES).map(([role, map]) => [role as Role, this.compile(VERTEX, PRELUDE + map + FINISH)]));
    this.letter = this.compile(QUAD, LETTER);
    this.sprite = this.compile(QUAD, SPRITE);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    this.atlas = { texture: this.blank(), frame: gl.createFramebuffer()!, width: 0, height: 0 };
  }

  private compile(vertex: string, fragment: string): Program {
    const { gl } = this;
    const program = gl.createProgram()!;
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.bindAttribLocation(program, 0, 'corner');
    gl.linkProgram(program);
    const names = new Map<string, WebGLUniformLocation | null>();
    return {
      program,
      ready: false,
      warm: false,
      at: name => {
        if (!names.has(name)) names.set(name, gl.getUniformLocation(program, name));
        return names.get(name)!;
      },
    };
  }

  /** Compiling takes a moment, and asking too early would wait for it. */
  private usable(item: Program): boolean {
    const { gl } = this;
    if (item.ready) return true;
    if (this.parallel && !gl.getProgramParameter(item.program, this.parallel.COMPLETION_STATUS_KHR)) return false;
    if (!gl.getProgramParameter(item.program, gl.LINK_STATUS)) {
      if (gl.isContextLost()) return false;
      const logs = gl.getAttachedShaders(item.program)?.map(shader => gl.getShaderInfoLog(shader));
      throw new Error(`Stage shader: ${gl.getProgramInfoLog(item.program)} ${logs}`);
    }
    return item.ready = true;
  }

  can(role: Role): boolean {
    return this.bodies.get(role)!.warm;
  }

  /** The browser took the graphics card away. It may give it back. */
  get lost(): boolean {
    return this.gl.isContextLost();
  }

  /** Everyone can be drawn. */
  get complete(): boolean {
    return !this.lost && [...this.bodies.values()].every(item => item.warm);
  }

  /** The letters can be drawn. They are ready long before the clay. */
  get legible(): boolean {
    return this.usable(this.letter) && this.usable(this.sprite);
  }

  /** Get one more species ready. This can hold up everything on screen, so
   * it is best done while nothing moves. */
  prepare(): void {
    const { gl } = this;
    const next = [...this.bodies.values()].find(item => !item.warm && this.usable(item));
    if (!next) return;
    this.reserve(1, 1);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.atlas.frame);
    gl.viewport(0, 0, 1, 1);
    gl.disable(gl.BLEND);
    gl.useProgram(next.program);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.enable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    next.warm = true;
  }

  private blank(): WebGLTexture {
    const { gl } = this;
    const texture = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return texture;
  }

  resize(width: number, height: number): void {
    this.dpr = Math.min(SHARPEST, devicePixelRatio);
    this.width = width;
    this.height = height;
    this.canvas.width = Math.round(width * this.dpr);
    this.canvas.height = Math.round(height * this.dpr);
    this.canvas.style.width = width + 'px';
    this.canvas.style.height = height + 'px';
  }

  /** Set a line of letters. */
  bake(index: number, letters: Letter[], width: number, height: number, depth: number): void {
    const { gl, dpr } = this;
    const sheet = document.createElement('canvas');
    sheet.width = Math.ceil((width + 2 * MARGIN) * dpr);
    sheet.height = Math.ceil((height + depth) * dpr);
    const ctx = sheet.getContext('2d')!;
    ctx.fillRect(0, 0, sheet.width, sheet.height);
    const steps = Math.ceil(depth * Math.min(dpr, 1.5));
    for (const letter of letters) {
      const path = new Path2D(letter.path);
      for (let i = steps; i >= 0; i--) {
        ctx.setTransform(dpr, 0, 0, dpr, (letter.x + MARGIN) * dpr, (depth - depth * i / steps) * dpr);
        ctx.fillStyle = i ? `rgb(0 255 ${Math.round(255 * i / steps)})` : 'rgb(255 255 0)';
        ctx.fill(path, 'evenodd');
      }
    }
    const texture = this.lines[index]?.texture ?? this.blank();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sheet);
    this.lines[index] = { texture, width: sheet.width / dpr, height: sheet.height / dpr };
  }

  private pose(player: Player, paint: Paint, unit: number): void {
    const { gl } = this;
    const { program, at } = this.bodies.get(player.role)!;
    const { look } = player;
    gl.useProgram(program);
    gl.uniform4f(at('uWindow'), TILE.left, TILE.bottom, TILE.right, TILE.top);
    gl.uniform1f(at('uPx'), 1 / unit);
    gl.uniform1f(at('uTime'), player.clock);
    gl.uniform1f(at('uYaw'), player.yaw);
    gl.uniform2f(at('uDim'), player.dim, player.shade);
    gl.uniform4fv(at('uPose'), player.pose);
    gl.uniform4fv(at('uMind'), player.mind);
    gl.uniform4fv(at('uForm'), look.form);
    gl.uniform4i(at('uKit'), look.eyes, look.topper, look.pattern, look.finish);
    gl.uniform4fv(at('uVoice[0]'), player.notes);
    gl.uniform3fv(at('uSkin'), look.skin);
    gl.uniform3fv(at('uTrim'), look.trim);
    gl.uniform3fv(at('uGum'), paint.gum);
    gl.uniform3fv(at('uWall'), paint.wall);
    gl.uniform3fv(at('uFloor'), paint.floor);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  /** Make the atlas large enough. */
  private reserve(width: number, height: number): void {
    const { gl, atlas } = this;
    if (atlas.width >= width && atlas.height >= height) return;
    atlas.width = Math.max(atlas.width, width);
    atlas.height = Math.max(atlas.height, height);
    gl.bindTexture(gl.TEXTURE_2D, atlas.texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, atlas.width, atlas.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, atlas.frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, atlas.texture, 0);
  }

  /** Model everyone for this frame. */
  model(players: Player[], paint: Paint): void {
    const { gl, atlas } = this;
    if (!players.length) return;
    const unit = Math.max(1, ...players.map(p => p.unit * Math.max(1, p.scale))) * this.detail;
    const w = Math.ceil(unit * TILE_WIDTH) + MARGIN, h = Math.ceil(unit * TILE_HEIGHT) + MARGIN;
    const columns = Math.min(players.length, Math.max(1, Math.floor(4096 / w)));
    this.reserve(columns * w, Math.ceil(players.length / columns) * h);
    gl.bindFramebuffer(gl.FRAMEBUFFER, atlas.frame);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.disable(gl.BLEND);
    players.forEach((player, i) => {
      if (!this.can(player.role)) return;
      // A small player needs fewer pixels, not a sharper picture.
      const own = Math.min(unit, player.unit * player.scale * this.detail);
      const tile = { x: i % columns * w, y: Math.floor(i / columns) * h, w: own * TILE_WIDTH, h: own * TILE_HEIGHT };
      gl.viewport(tile.x, tile.y, Math.ceil(tile.w), Math.ceil(tile.h));
      this.pose(player, paint, own);
      player.tile = tile;
    });
    gl.enable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  begin(): void {
    const { gl } = this;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
  }

  /** One hard light from the front left. The wall is close behind the band. */
  shadows(players: Player[], paint: Paint): void {
    this.players(players, paint.shadow);
  }

  players(players: Player[], shadow?: RGB): void {
    const { gl, sprite, atlas } = this;
    if (!players.length || !this.usable(sprite)) return;
    gl.useProgram(sprite.program);
    gl.uniform2f(sprite.at('uSize'), this.width, this.height);
    gl.uniform4f(sprite.at('uTint'), ...(shadow ?? [0, 0, 0]) as RGB, shadow ? 1 : 0);
    gl.bindTexture(gl.TEXTURE_2D, atlas.texture);
    for (const { tile, x, y, unit, scale, lift, give, role, front, floor } of players) {
      if (!tile || !this.can(role)) continue;
      if (front) gl.disable(gl.SCISSOR_TEST);
      else {
        gl.enable(gl.SCISSOR_TEST);
        gl.scissor(0, Math.round((this.height - floor) * this.dpr), this.canvas.width, this.canvas.height);
      }
      const u = unit * scale, away = shadow ? unit * (front ? 1 : 0.6) : 0;
      gl.uniform4f(sprite.at('uRect'), x + TILE.left * u + SHADOW.x * away, y + give - lift * unit - TILE.top * u + SHADOW.y * away,
        TILE_WIDTH * u, TILE_HEIGHT * u);
      gl.uniform4f(sprite.at('uPart'), tile.x / atlas.width, (tile.y + tile.h) / atlas.height, tile.w / atlas.width, -tile.h / atlas.height);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    gl.disable(gl.SCISSOR_TEST);
  }

  row(index: number, row: Row, standing: Player[], paint: Paint): void {
    const { gl, letter, dpr } = this;
    const baked = this.lines[index];
    if (!baked || !this.usable(letter)) return;
    gl.useProgram(letter.program);
    gl.bindTexture(gl.TEXTURE_2D, baked.texture);
    gl.uniform2f(letter.at('uSize'), this.width, this.height);
    gl.uniform3fv(letter.at('uFace'), paint.face);
    gl.uniform3fv(letter.at('uDone'), paint.done);
    gl.uniform3fv(letter.at('uTop'), paint.top);
    gl.uniform1f(letter.at('uPlayed'), row.played);
    const feet = new Float32Array(32);
    standing.slice(0, 8).forEach((p, i) => {
      feet.set([p.x, p.manner.room * 0.36 * p.unit * p.scale, Math.max(0, 1 - p.air * 1.6), 0], i * 4);
    });
    gl.uniform4fv(letter.at('uFeet[0]'), feet);
    // Letters come up through the floor and sink into it.
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(0, Math.round((this.height - row.baseline) * dpr), this.canvas.width, this.canvas.height);
    const stretch = row.tall / row.height;
    const top = row.baseline - (row.height + row.depth) * stretch;
    row.letters.forEach((l, i) => {
      gl.uniform4f(letter.at('uRect'), row.left + l.x - 1, top + row.drop[i], l.width + 2, baked.height * stretch);
      gl.uniform4f(letter.at('uPart'), (l.x + MARGIN - 1) / baked.width, 0, (l.width + 2) / baked.width, 1);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    });
    gl.disable(gl.SCISSOR_TEST);
  }

  /** One player alone, for a picture that stays. */
  portrait(player: Player, paint: Paint, unit: number): HTMLCanvasElement {
    const { gl } = this;
    const width = Math.round(unit * TILE_WIDTH), height = Math.round(unit * TILE_HEIGHT);
    const target = this.blank();
    const frame = gl.createFramebuffer();
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, target, 0);
    gl.viewport(0, 0, width, height);
    // Same settings as on stage, or the driver starts all over.
    gl.disable(gl.BLEND);
    this.pose(player, paint, unit);
    gl.enable(gl.BLEND);
    const raw = new Uint8Array(width * height * 4);
    gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, raw);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.deleteFramebuffer(frame);
    gl.deleteTexture(target);
    // Rows come bottom first and premultiplied. Canvas wants neither.
    const image = new ImageData(width, height);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const from = ((height - 1 - y) * width + x) * 4, to = (y * width + x) * 4;
        const alpha = raw[from + 3];
        for (let c = 0; c < 3; c++) image.data[to + c] = alpha ? raw[from + c] * 255 / alpha : 0;
        image.data[to + 3] = alpha;
      }
    }
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    canvas.getContext('2d')!.putImageData(image, 0, 0);
    return canvas;
  }
}
