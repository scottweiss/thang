/** Chord: a choir. One lump of clay that divides into four heads, a note for each. */
export const chord = /* glsl */ `
// The four heads lie side by side in each vec4, from the lowest note to the highest, and are worked on together.
const vec4 HOME = vec4(-.77, -.25, .28, .77), ROW = vec4(.12, -.1, .12, -.1), TAPER = vec4(1.13, 1.045, .96, .875);
vec4 gX, gY, gZ, gRollC, gRollS, gNodC, gNodS, gSize, gNeck, gTall, gSing, gHat;
vec3 gLump;
float gFlat, gDoze;

float least(vec4 v) { return min(min(v.x, v.y), min(v.z, v.w)); }
/** Where everything is. It only reads uniforms, so the compiler lifts it out of the march. */
void pose() {
  mat4 voice = transpose(mat4(uVoice[0], uVoice[1], uVoice[2], uVoice[3]));
  // In the band a crouch is seldom deeper than .15, and that has to show.
  float low = max(uPose.x, 0.), crouch = low * low / (low * low + .016), lean = uPose.w * (1.8 - .8 * abs(uPose.w));
  // Shut eyes alone are a blink. A sleeper sits low as well, and breathes.
  gDoze = smoothstep(.55, 1., uMind.z) * smoothstep(.08, .13, low) * (1. - smoothstep(.22, .3, low)) * clamp(1. - uMind.w * 6., 0., 1.);
  gFlat = mix(1. - .24 * crouch + .1 * uPose.z, .9 - 1.5 * low, gDoze);
  gLump = vec3(mix(.86, .68, uForm.y), mix(.3, .38, uForm.z), .48) * vec3(1.3 - .3 * gFlat, gFlat, 1.4 - .4 * gFlat);
  gSize = mix(.215, .285, uForm.x) * TAPER * (1. + .07 * voice[0]);
  gHat = vec4(equal(ivec4(uForm.w * 3.99), ivec4(0, 1, 2, 3)));

  // Three skylines, so that neighbours are hardly ever level.
  gTall = mix(vec4(.8, .35, .1, .85), vec4(0., .75, .25, 1.), smoothstep(.15, .25, uForm.w));
  gTall = mix(gTall, vec4(.85, .2, .7, 0.), smoothstep(.7, .8, uForm.w)) * .36 + mix(.86, 1.12, uForm.y);
  // A long note keeps stretching, and starts to tremble.
  vec4 tremble = sin(uTime * 34. + vec4(0., 1.7, 3.1, 4.6)) * smoothstep(.3, 1., voice[3]) * voice[1];
  gSing = clamp(voice[1] + voice[0] * .5 + tremble * .05, 0., 1.);
  vec4 y = 1.2 + .34 * voice[2] + .22 * uForm.y + .08 * smoothstep(0., 1.5, voice[3]);
  y = mix(gTall, max(gTall - .06, y), gSing) + .12 * voice[0] + .01 * tremble;
  y = mix(y, .72 + .16 * (y - .9), crouch);
  // In a still picture nobody holds a note. There they all sing.
  gSing = max(gSing, .8 * smoothstep(.2, .6, uPose.z + least(-voice[1])));
  gNeck = mix(.1, .19, uForm.z) * TAPER * clamp(sqrt(gTall / y), .8, 1.15);

  // Asleep, each one leans on the shoulder of the next.
  gX = mix(HOME * (1. - .18 * abs(lean) - .08 * crouch) + lean * .085 * y, vec4(-.62, -.17, .25, .63), gDoze);
  gY = mix(y, vec4(1., .91, .82, .73) - 1.2 * low, gDoze);
  gZ = mix(mix(ROW, vec4(.12, .08, .12, .08), crouch), vec4(.16, .11, .06, .01), gDoze);
  vec4 roll = mix(HOME * .16 + lean * .25, vec4(.42, .5, .55, .7), gDoze);
  // Head down before the note, thrown back on it.
  vec4 nod = mix(.26 * gSing - .25 * crouch, vec4(.06), gDoze);
  gRollC = cos(roll); gRollS = sin(roll); gNodC = cos(nod); gNodS = sin(nod);
}

/** 1 for the smallest of the four, 0 for the others. */
vec4 pick(vec4 v) {
  float m = least(v);
  return v.x == m ? vec4(1., 0., 0., 0.) : v.y == m ? vec4(0., 1., 0., 0.) : v.z == m ? vec4(0., 0., 1., 0.) : vec4(0., 0., 0., 1.);
}
/** From the space of the body into that of one head. */
vec3 enter(vec3 q, vec4 one) {
  vec3 u = q - vec3(dot(gX, one), dot(gY, one), dot(gZ, one));
  vec2 roll = vec2(dot(gRollC, one), dot(gRollS, one)), nod = vec2(dot(gNodC, one), dot(gNodS, one));
  u.xy = vec2(roll.x * u.x - roll.y * u.y, roll.y * u.x + roll.x * u.y);
  u.yz = vec2(nod.x * u.y - nod.y * u.z, nod.y * u.y + nod.x * u.z);
  return u;
}
/** An eye, with a line across the lid once it is shut. */
void peep(inout vec2 res, vec3 p, float r) {
  eye(res, p, r);
  if (uMind.z > .7) {
    float line = max(abs(length(p) - r * 1.09 + .007), abs(dot(p, vec3(0., .86, .51))) - .003);
    put(res, line - (.007 + uPx * .5) * smoothstep(.7, .95, uMind.z), INK);
  }
}

// No early return in map: it looks like a saving, but ran 1.6 times slower on an Apple A18 Pro.
vec2 map(vec3 p) {
  pose();
  vec2 res = vec2(1e3, 0.);
  feet(res, p, gLump.x * .47, mix(.85, 1.1, uForm.z));

  float sy = 1. - (uPose.x > 0. ? .11 : .2) * uPose.x, sx = 1. / sqrt(sy), scale = min(sx, sy);
  vec3 q = vec3(p.x / sx, (p.y - .04) / sy, p.z / sx);

  // The lump and the necks.
  float lump = egg(q - vec3(0., gLump.y, 0.), gLump), body = lump, py = q.y - gLump.y * 1.1;
  vec4 px = q.x - HOME * .6, bx = gX - HOME * .6, by = gY - gSize * .5 - gLump.y * 1.1;
  vec4 h = clamp((px * bx + py * by + q.z * gZ) / (bx * bx + by * by + gZ * gZ), 0., 1.);
  vec4 nx = px - bx * h, ny = py - by * h, nz = q.z - gZ * h;
  vec4 neck = sqrt(nx * nx + ny * ny + nz * nz) - gNeck * (1.25 - .25 * h), soft = clamp(.3 - .4 * h, .03, .24);
  for (int i = 0; i < 4; i++) body = smin(body, neck[i], soft[i]);

  // The heads. The jaw drops as they sing.
  vec4 ux = q.x - gX, uy = q.y - gY, uz = q.z - gZ, upx = gRollS * gNodC, upy = gRollC * gNodC;
  vec4 jaw = clamp(uz * gNodS - ux * upx - uy * upy, vec4(0.), gSize * .5 * gSing);
  ux += upx * jaw; uy += upy * jaw; uz -= gNodS * jaw;
  vec4 head = sqrt(ux * ux + uy * uy + uz * uz) - gSize * (1. - .05 * gSing);
  float near = least(head);
  vec2 skin = vec2(smin(body, near, .1), SKIN), face = vec2(1e3, 0.);

  // Marks sag with the lump, ride on the heads and stretch along the necks.
  float base = gLump.y * 1.9;
  vec4 slide = clamp((q.y - base) / max(gY - gSize * .5 - base, .1), 0., 1.), own = pick(min(neck, head));
  float ride = max(dot(slide, own) * clamp((lump - dot(neck, own)) * 8., 0., 1.), clamp(.5 + (body - near) * 5., 0., 1.));
  vec3 rest = vec3(q.x, q.y / gFlat, q.z), faceRest = rest;
  rest = mix(rest, vec3(dot(HOME, own), dot(gTall, own), 0.) + enter(q, own), ride);

  // The faces, from the closest on, until none that is left can be closer.
  if (uKit.x == 3) peep(face, q - vec3(0., gLump.y * 1.15, gLump.z * .84), .2);
  vec4 edge = head - gSize * .5;
  float hole = 1e3, lick = 1.;
  for (int n = 0; n < 4; n++) {
    float close = least(edge);
    if (close > min(skin.x, face.x)) break;
    if (close > .3) { face.x = close; break; }
    vec4 one = pick(edge);
    edge += one * 1e3;
    float R = dot(gSize, one), sing = dot(gSing, one), was = face.x;
    vec3 u = enter(q, one);
    if (uKit.x == 2) peep(face, u - R * vec3(u.x < 0. ? -.44 : .44, .5, .74), R * .43);
    else peep(face, u - R * vec3(0., .52, .66), R * .59);
    if (face.x < was) faceRest = vec3(dot(HOME, one), dot(gTall, one), 0.) + u;
    u -= R * vec3(0., -.5 - .18 * sing, .86);
    vec2 o = R * mix(vec2(.17, .12) * (1. + .4 * gDoze), vec2(.48, .56), sing);
    float cave = (length(u / vec3(o, max(o.x, o.y) * 1.5)) - 1.) * min(o.x, o.y);
    // The tongue is painted on the floor of the mouth.
    if (cave < hole) { hole = cave; lick = max(length(u.xy + vec2(0., o.y * 1.2)) - o.x * (.6 + .3 * sing), u.z + R * .1); }
  }
  if (-hole > skin.x - .03) skin.y = lick < 0. ? TONGUE : GUM;
  skin.x = smax(skin.x, -hole, .03);

  if (uKit.y > 0 && dot(head, gHat) - .5 < min(skin.x, face.x))
    topper(face, enter(q, gHat) - vec3(0., dot(gSize, gHat) * (uKit.y == 2 ? .5 : .92), 0.), .72);

  rest = face.x < skin.x ? faceRest : rest;
  // The marks run around an upright axis. This lays them flat across the front instead, so that dots stay round.
  gRest = vec3(rest.xy, (.78 - .5 * rest.x * rest.x) * (1. + .5 * rest.z));
  put(res, skin.x * scale, skin.y);
  put(res, face.x * scale, face.y);
  return res;
}`;
