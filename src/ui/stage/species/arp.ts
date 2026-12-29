/** Arp: a stack of beads with its head on a spring. Every note pops out its own bead. */
export const arp = /* glsl */ `
vec4 bead[6]; // center x and y, radius, half height
vec2 up[6];   // which way its axis points
vec4 neck;    // middle of the spring, which way it points
float len;    // half its length
float sleep;
bool stacked = false;

/** Climb the spine once per pixel and put every bead in its place. */
void stack() {
  stacked = true;
  // Shut lids alone are only a blink.
  sleep = smoothstep(.5, 1., uMind.z) * (1. - smoothstep(0., .2, uMind.w)) * (1. - smoothstep(.3, .6, uPose.x));
  float wide = mix(.61, .49, uForm.x), fat = mix(.122, .15, uForm.x), top = mix(.84, .52, uForm.y);
  float curve = uForm.z * 2. - 1., flop = curve < 0. ? -1. : 1.;
  float press = (1. - uPose.x * (uPose.x > 0. ? .4 : .25)) * (1. - .45 * sleep);
  float kick = 0., thump = 0.;
  vec2 at = vec2(0., .1), slip = vec2(0.);
  for (int i = 0; i < 6; i++) {
    bool head = i == 5;
    float f = float(i), side = i % 2 == 0 ? 1. : -1.;
    vec4 v = uVoice[i];
    float e = v.x * (1.6 - .6 * v.x) + .3 * v.y * (1. - v.x), ring = v.x * sin(v.w * 20.);

    float a = uPose.w * (.1 + .07 * f) + sin(uTime * 1.7 - f * .5) * .008 * f * (1. - sleep) - kick * (head ? 2. : 1.);
    a += mix(curve * .2 * cos(f * .628), flop * max(0., .13 * f - .15), sleep);
    vec2 u = vec2(sin(a), cos(a));

    float r = head ? mix(.37, .44, uForm.w) : wide * mix(1., top, f * .25);
    float h = head ? r * .8 : fat * (1. - .055 * f);
    float sy = press * (1. + .05 * sleep * sin(uTime * 1.3 - f * .5));
    if (head) sy = mix(sy, 1., .55);
    r *= inversesqrt(sy) * (1. + (head ? .08 : .16) * e);
    h *= sy * (1. + (head ? .1 : .24) * e);

    if (head) {
      float reach = (.07 - .045 * thump) * (1. - sleep) * (1. - uPose.x) + .2 * e;
      reach = clamp(reach, 0., max(0., 2.43 - at.y - 2. * h));
      // The spring stands on the bead below, which drags the head along.
      vec2 foot = at + slip * .8 - u * .08;
      at += slip * .4 + u * reach;
      vec2 axis = at + u * .06 - foot;
      len = length(axis) * .5;
      neck = vec4(foot + axis * .5, axis / len * .5);
      e *= .4;
    }
    slip = vec2(u.y, -u.x) * side * e * .3;
    bead[i] = vec4(at + u * h + slip, r, h);
    // Only the bead itself jumps. The rest of the stack swings after it.
    a -= side * ring * .2;
    up[i] = vec2(sin(a), cos(a));
    at += u * h * 1.86 + vec2(flop * sleep * (.055 * f - .09), 0.);
    kick += side * ring * .08;
    thump += v.x * cos(v.w * 20.);
  }
}
/** A point as seen from a part of the stack. */
vec3 seen(vec3 p, vec2 center, vec2 u) {
  p.xy -= center;
  return vec3(p.x * u.y - p.y * u.x, dot(p.xy, u), p.z);
}

vec2 map(vec3 p) {
  if (!stacked) stack();
  vec2 res = vec2(1e3, 0.);
  gRest = p;
  feet(res, p - vec3(0., 0., .13), .3, .9);

  for (int i = 0; i < 5; i++) {
    vec3 q = seen(p, bead[i].xy, up[i]);
    float h = bead[i].w, d = can(q, bead[i].z, h, h * .98);
    // The crease goes to the lower bead, or it glitters.
    if (d < res.x - .012) {
      res.y = i % 2 == 0 ? SKIN : TRIM;
      gRest = vec3(q.x, q.y * .2 / h + (uKit.z == 1 ? .36 : .163), q.z);
      gRest.xz = turn(float(i) * .25) * gRest.xz;
    }
    res.x = smin(res.x, d, .03);
  }

  vec3 s = seen(p, neck.xy, neck.zw);
  float ring = length(s.xz) - .14, end = abs(s.y) - len + .12 * sleep;
  if (max(ring - .032, end) < res.x) {
    float coil = fract(s.y / len * 2. - atan(s.x, s.z) / 6.2832) - .5;
    put(res, max(length(vec2(ring, coil * len * .5)) - .032, end), TOOTH);
  }

  vec3 q = seen(p, bead[5].xy, up[5]);
  if (length(q - vec3(0., .2, 0.)) - .75 > res.x) return res;
  q.yz = turn(.14 * uPose.y - .12 * sleep) * q.yz;
  // One big eye leaves less room, so it sits higher, and the hat with it.
  float r = bead[5].z, h = bead[5].w, lift = uKit.x == 1 ? .025 : 0.;
  vec2 head = vec2(egg(q, vec3(r, h, r)), SKIN);
  mouth(head, q - vec3(0., -h * .5, r + .01), mix(vec2(.15, .085), vec2(.31, .33), uPose.z) * r);
  eyes(head, q - vec3(0., h * .6 + lift, r * .55 - .12 * sleep), .2, .18);
  topper(head, q - vec3(0., h * .9 + lift * 2., 0.), .7);
  if (head.x < res.x) {
    res = head;
    gRest = vec3(q.x, min(q.y * 1.5, .21) + (uKit.z == 1 ? .57 : .163), q.z);
  }
  return res;
}`;
