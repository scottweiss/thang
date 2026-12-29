/** Shared GLSL for everyone on stage: solid shapes, eyes, light and clay.
 * A species supplies `vec2 map(vec3 p)`: the distance to its body and what
 * it is made of there. Feet stand on the origin, one unit is about a head. */
export const VERTEX = /* glsl */ `#version 300 es
in vec2 corner;
uniform vec4 uWindow;
out vec2 vPos;
void main() {
  vPos = mix(uWindow.xy, uWindow.zw, corner);
  gl_Position = vec4(corner * 2. - 1., 0., 1.);
}`;

export const PRELUDE = /* glsl */ `#version 300 es
precision highp float;
precision highp int;
in vec2 vPos;
out vec4 outColor;

uniform float uPx;      // world units per pixel
uniform float uTime;
uniform vec4 uPose;     // squash, pitch (-1..1), open, lean
uniform vec4 uMind;     // gaze x, gaze y, lid (0 open, 1 shut), alert
uniform vec4 uForm;     // proportions that belong to this individual, 0..1
uniform ivec4 uKit;     // eyes, topper, pattern, finish
uniform vec4 uVoice[6]; // hit, hold, pitch, seconds since the onset
uniform vec3 uSkin, uTrim, uGum, uWall, uFloor;
uniform float uYaw;     // the whole body turns, a muted one shows its back
uniform vec2 uDim;      // faded into the wall, out of the light
uniform int uFrom;      // always 0. Compilers unroll a loop when they know that

const float SKIN = 1., TRIM = 2., GUM = 3., TONGUE = 4., EYE = 5., INK = 6., TOOTH = 7.;
const float TILT = 0.2; // how far the camera looks down

vec3 gEye;   // where on the closest eyeball we are, as a direction
vec3 gRest;  // position before the body was bent, for marks on the skin

mat2 turn(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
float smin(float a, float b, float k) { float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
float smax(float a, float b, float k) { return -smin(-a, -b, k); }
void put(inout vec2 res, float d, float m) { if (d < res.x) res = vec2(d, m); }

float ball(vec3 p, float r) { return length(p) - r; }
float egg(vec3 p, vec3 r) { float k = length(p / r); return k * (k - 1.) / length(p / (r * r)); }
float pill(vec3 p, vec3 a, vec3 b, float r) {
  vec3 pa = p - a, ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0., 1.)) - r;
}
/** A pill with a different radius at each end. */
float cone(vec3 p, vec3 a, vec3 b, float r1, float r2) {
  vec3 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0., 1.);
  return length(pa - ba * h) - mix(r1, r2, h);
}
/** A soft box that stands on y = 0. */
float slab(vec3 p, vec3 half_, float r) {
  vec3 q = abs(p - vec3(0., half_.y, 0.)) - half_ + r;
  return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.) - r;
}
/** An upright can, rounded at the rims. */
float can(vec3 p, float radius, float half_, float r) {
  vec2 d = vec2(length(p.xz) - radius, abs(p.y) - half_) + r;
  return min(max(d.x, d.y), 0.) + length(max(d, 0.)) - r;
}

/** An eyeball with a lid that rolls over it from behind. */
void eye(inout vec2 res, vec3 p, float r) {
  float d = length(p) - r;
  if (d < res.x) { res = vec2(d, EYE); gEye = p / max(length(p), 1e-4); }
  float roll = mix(.55, 2.72, uMind.z);
  float lid = smax(length(p) - r * 1.09, -dot(p, vec3(0., sin(roll), -cos(roll))), .02);
  put(res, lid, SKIN);
}
/** One, two or three eyes, spread around a point. */
void eyes(inout vec2 res, vec3 p, float spread, float r) {
  bool one = uKit.x == 1, three = uKit.x == 3;
  // Not abs(p.x): a mirrored eye would look the other way.
  float side = p.x < 0. ? -spread : spread;
  vec3 q = one ? p - vec3(0., .02, .03) : vec3(p.x - side, p.yz);
  if (three) {
    q += vec3(-side * .18, r * .25, 0.);
    vec3 top = p - vec3(0., r * .7, .05);
    if (dot(top, top) < dot(q, q)) q = top;
  }
  eye(res, q, one ? r * 1.42 : three ? r * .84 : r);
}
/** Two stubby feet on the ground. */
void feet(inout vec2 res, vec3 p, float spread, float s) {
  put(res, egg(vec3(abs(p.x) - spread, p.y - .07 * s, p.z - .3 * s), vec3(.25, .15, .34) * s), TRIM);
}
/** Carve a round mouth into a body. The size is its half width and height. */
void mouth(inout vec2 body, vec3 p, vec2 size) {
  size = max(size, .012);
  float hole = egg(p, vec3(size, max(size.x, size.y) * 1.5));
  if (-hole > body.x - .03) body.y = GUM;
  body.x = smax(body.x, -hole, .03);
}
/** What it wears on its head. */
void topper(inout vec2 res, vec3 p, float s) {
  p /= s;
  if (dot(p, p) > 4.) return;
  vec2 own = vec2(1e3, TRIM);
  vec3 m = vec3(abs(p.x), p.yz);
  float bob = sin(uTime * 2.3) * .04 - uPose.x * .22;
  if (uKit.y == 1) own.x = cone(m, vec3(.2, -.06, 0.), vec3(.36, .26 - bob, .0), .1, .025);
  else if (uKit.y == 2) own.x = egg(vec3(m.x - .3, m.y - .12, m.z), vec3(.13, .24 - bob * .5, .08));
  else if (uKit.y == 3) {
    vec3 tip = vec3(bob * 1.4, .46, 0.);
    own.x = min(pill(p, vec3(0., -.1, 0.), tip, .022), ball(p - tip, .085));
  } else if (uKit.y == 4) {
    vec3 l = m; l.xy = turn(.75 + bob) * l.xy;
    own.x = min(egg(l - vec3(.0, .2, 0.), vec3(.075, .2, .035)), pill(p, vec3(0., -.1, 0.), vec3(0., .04, 0.), .025));
  } else if (uKit.y == 5) own.x = cone(p, vec3(0., -.02, 0.), vec3(bob * .5, .42, 0.), .2, .02);
  else return;
  put(res, own.x * s, TRIM);
}
`;

export const FINISH = /* glsl */ `
float hash(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x) {
  vec3 i = floor(x), f = fract(x);
  f = f * f * (3. - 2. * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}

vec3 SUN = vec3(-.50, .68, .54); // turns with the body

/** The room: the wall, the floor and one large soft light. */
vec3 room(vec3 r) {
  vec3 c = mix(uFloor * .55, mix(uWall, vec3(1.), .22), smoothstep(-.4, .5, r.y));
  vec3 u = normalize(cross(vec3(0., 1., 0.), SUN)), v = cross(SUN, u);
  float front = dot(r, SUN);
  vec2 q = vec2(dot(r, u), dot(r, v)) / max(front, .01);
  float box = step(0., front) * smoothstep(.52, .4, abs(q.x)) * smoothstep(.4, .28, abs(q.y));
  return c + box * 1.9;
}

vec3 marks(vec3 q) {
  if (uKit.z == 1) return mix(uTrim, uSkin, smoothstep(.0, .012, q.y - .36 - .05 * sin(atan(q.x, q.z) * 5.)));
  if (uKit.z == 2) return mix(uTrim, uSkin, smoothstep(-.02, .02, abs(fract(q.y * 2.6 + .1) - .5) - .19));
  if (uKit.z == 3) {
    vec2 g = vec2(atan(q.x, q.z) * 2.2, q.y * 2.9);
    g.x += .5 * mod(floor(g.y), 2.);
    vec2 f = fract(g) - .5;
    return mix(uTrim, uSkin, smoothstep(.2, .225, length(f)));
  }
  return uSkin;
}

void main() {
  vec3 rd = vec3(0., -sin(TILT), -cos(TILT));
  vec3 ro = vec3(vPos.x, 0., 0.) + vec3(0., cos(TILT), -sin(TILT)) * vPos.y - rd * 3.;
  mat2 facing = turn(uYaw);
  ro.xz = facing * ro.xz;
  rd.xz = facing * rd.xz;
  SUN.xz = facing * SUN.xz;
  // There are just two places that ask for the body, both inside a loop.
  // It is a lot of code, and drivers take seconds to compile many copies.
  float t = 1., near = 1e3, at = 0.;
  vec2 hit = vec2(0.);
  bool solid = false, last = false;
  for (int i = uFrom; i < 74; i++) {
    hit = map(ro + rd * t);
    if (last) break;
    if (hit.x < near) { near = hit.x; at = t; }
    solid = hit.x < uPx * .35;
    if (solid) break;
    t += hit.x * .82;
    if (t > 5.4 || i > 70) {
      if (near > uPx * 1.15) { outColor = vec4(0.); return; }
      // Back to where it came closest.
      t = at;
      last = true;
    }
  }
  // A ray that just misses covers part of the pixel. That is all the
  // antialiasing the outline needs.
  float cover = solid ? 1. : clamp(1.15 - near / uPx, 0., 1.);
  vec3 p = ro + rd * t;
  float m = hit.y;
  vec3 look = gEye, rest = gRest;

  // Feel around: four steps for the slope, four out of the crevices, and the
  // others toward the light.
  vec3 n = vec3(0.);
  float ao = 0., weight = 1., clear = 1., far = .03;
  for (int i = uFrom; i < 22; i++) {
    vec3 corner = 2. * vec3((i + 3) >> 1 & 1, i >> 1 & 1, i & 1) - 1.;
    float out_ = .055 * float(i - 3);
    float d = map(i < 4 ? p + corner * max(uPx * .8, .0012) : i < 8 ? p + n * out_ : p + n * .02 + SUN * far).x;
    if (i < 4) {
      n += corner * d;
      if (i == 3) n = normalize(n);
    } else if (i < 8) {
      ao += (out_ - d) * weight;
      weight *= .72;
    } else {
      clear = min(clear, .5 + 5.5 * d / far);
      far += clamp(d, .035, .22);
      if (clear < 0. || far > 1.7) break;
    }
  }
  ao = clamp(1. - 2.3 * ao, 0., 1.);
  clear = smoothstep(0., 1., clear);

  vec3 base = m == SKIN ? marks(rest) : m == TRIM ? uTrim : m == GUM ? uGum : m == TONGUE ? mix(uGum, vec3(1., .42, .4), .62)
    : m == INK ? vec3(.012, .01, .014) : m == TOOTH ? vec3(.93, .88, .76) : vec3(.95, .93, .88);
  bool body = m == SKIN || m == TRIM;
  int finish = body ? uKit.w : m == EYE || m == TOOTH ? 1 : 0;
  if (body && finish == 0) {
    // Thumb marks and grain. Clay is never quite smooth.
    float e = .012;
    float a = noise(rest * 8.5), b = noise(rest * 31.);
    vec3 g = vec3(noise(rest * 8.5 + vec3(e * 8.5, 0., 0.)) - a, noise(rest * 8.5 + vec3(0., e * 8.5, 0.)) - a, 0.) / e * .017
      + vec3(noise(rest * 31. + vec3(e * 31., 0., 0.)) - b, noise(rest * 31. + vec3(0., e * 31., 0.)) - b, 0.) / e * .0032;
    n = normalize(n - g);
    base *= .965 + .07 * a;
  }

  float sun = dot(n, SUN);
  float wrap = clamp((sun + .3) / 1.3, 0., 1.);
  float light = wrap * wrap * (3. - 2. * wrap) * mix(.34, 1., clear);
  vec3 r = reflect(rd, n);
  float rim = pow(clamp(1. + dot(rd, n), 0., 1.), 3.);
  // The colored wall and floor light the side the lamp cannot reach.
  vec3 fill = mix(uFloor * .8, mix(uWall, vec3(1.), .38), smoothstep(-.75, .7, n.y)) * mix(.35, 1., ao);
  vec3 c = base * (light * vec3(1.16, 1.1, 1.02) + fill * .52);
  c += base * base * vec3(.5, .2, .14) * exp(-sun * sun * 14.) * ao;
  vec3 mirror = finish > 0 ? room(r) : vec3(0.);
  if (finish == 1) c = mix(c, mirror, (.045 + .5 * rim) * mix(.4, 1., ao));
  else if (finish == 2) {
    // Candy foil: colored through and through, with the room on top.
    vec3 lit = base * (.34 + .62 * light) + mirror * mix(base, vec3(1.), .3) * .55;
    c = lit * mix(.4, 1.04, ao);
  } else if (finish == 3) {
    // Fruit jelly: deep in the middle, and it glows where the light comes out again.
    float thin = 1. - clamp(dot(n, -rd), 0., 1.);
    vec3 glow = base * (1.2 + .7 * clamp(.2 - sun, 0., 1.)) + .04;
    c = mix(base * mix(base, vec3(1.), .5) * (.42 + .75 * light) * mix(.6, 1., ao), glow, thin * .72);
    c = mix(c, mirror, .05 + .5 * rim);
  } else if (body) c += mix(uWall, vec3(1.), .4) * rim * .2 * ao;

  if (m == EYE) {
    vec3 gaze = normalize(vec3(uMind.xy, 1.));
    float a = acos(clamp(dot(look, gaze), -1., 1.));
    float soft = uPx * 4.;
    float size = mix(.46, .6, uMind.w);
    c = mix(c, vec3(.012, .01, .016), smoothstep(size + soft, size - soft, a));
    float glint = acos(clamp(dot(look, normalize(gaze + vec3(-.42, .5, .3))), -1., 1.));
    c = mix(c, vec3(1.2), smoothstep(.17 + soft, .17 - soft, glint));
  }
  if (m == GUM || m == TONGUE) c *= mix(.5, 1., ao);
  c = mix(c * (1. - uDim.y), uWall, uDim.x);
  c = pow(clamp(c, 0., 1.), vec3(1. / 2.2));
  c += (hash(vec3(gl_FragCoord.xy, 1.)) - .5) / 128.;
  outColor = vec4(c, 1.) * cover;
}`;
