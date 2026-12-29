/** Lead: the singer. A flamingo's neck with a horn for a head. It wilts on low
 * notes, unrolls to its full height on high ones and opens as wide as it sings. */
export const lead = /* glsl */ `
struct Arc { vec2 c, mid, edge; float r, turn; };
const float REACH = 1.1; // rays step short of what map() says, and ours is exact enough to say more
// The pose is worked out once per pixel, not at every step of the ray.
bool gPosed = false;
Arc gLow, gTop, gBell;
vec3 gHead, gThroat, gBack;
vec4 gAround;
vec2 gRim;
float gUp, gShake, gPuff, gOpen, gHip, gTall, gBase, gLong, gShare;
mat2 gPlane, gBow, gRoll, gYaw, gNod;

vec2 beside(float a) { return vec2(cos(a), -sin(a)); }
/** Continue a line that heads one way until it heads another. */
Arc bend(inout vec2 at, float from, float to, float len) {
  float turn_ = to - from;
  if (abs(turn_) < .02) turn_ = .02;
  float r = len / turn_, half_ = abs(turn_) * .5;
  vec2 c = at + beside(from) * r;
  at = c - beside(from + turn_) * r;
  return Arc(c, -sign(r) * beside(from + turn_ * .5), vec2(sin(half_), cos(half_)), r, abs(turn_));
}
/** Distance to an arc, and how far we are to its left. */
vec2 bow(vec2 p, Arc a) {
  p -= a.c;
  float r = abs(a.r), off = length(p) - r;
  vec2 q = vec2(abs(p.x * a.mid.y - p.y * a.mid.x), dot(p, a.mid));
  return vec2(a.edge.y * q.x > a.edge.x * q.y ? length(q - a.edge * r) : abs(off), off * sign(a.r));
}
/** How far along an arc we are, 0 to 1. */
float along(vec2 p, Arc a) {
  p -= a.c;
  return clamp(.5 + atan((p.x * a.mid.y - p.y * a.mid.x) * sign(a.r), dot(p, a.mid)) / a.turn, 0., 1.);
}
/** A cone whose sides run smoothly into its round ends. */
float taper(vec3 p, vec3 a, vec3 b, float r1, float r2) {
  vec3 pa = p - a, ba = b - a;
  float l = length(ba), y = dot(pa, ba) / l, s = (r1 - r2) / l;
  float h = clamp((y - sqrt(max(dot(pa, pa) - y * y, 0.)) * s / sqrt(1. - s * s)) / l, 0., 1.);
  return length(pa - ba * h) - mix(r1, r2, h);
}

void pose() {
  gPosed = true;
  vec4 v = uVoice[0];
  // A lid closes ever slower, so the gap that is left tells how long it has been
  // shut, and a blink never gets that far. On its way in and out of sleep the
  // body hangs far below its last note.
  float shut = smoothstep(7., 15., -log(max(1. - uMind.z, 1e-7)));
  float sunk = smoothstep(0., .05, uPose.x) * smoothstep(.1, .8, v.z - uPose.y) * clamp(1. - 4. * v.x, 0., 1.);
  // Notes from the letters are sung even in its sleep. After a pause a note may
  // be held forever, but by then its stroke has died away.
  float doze = max(shut * (1. - v.y * min(4. * v.x, 1.)), sunk);
  float breath = mix(sin(uTime * 1.1), sin(uTime * 1.7), doze);
  gShake = v.y * (1. - doze) * smoothstep(.3, .6, v.w) * sin(uTime * 38.);
  gOpen = clamp(mix(uPose.z + .1 * v.x, .1 + .07 * breath, doze), 0., 1.1);
  gPuff = max(uPose.x, 0.) * (1. - doze);
  gUp = smin(smax(.5 + .5 * uPose.y - .5 * uPose.x, 0., .2), 1., .2);

  gTall = 1. - .3 * uPose.x - .14 * (1. - gUp) - (.1 - .025 * breath) * doze;
  gHip = mix(mix(.08, mix(.34, .22, uForm.x), gUp), .02, doze);
  gBase = gHip + .43 * gTall;

  // The bends of the neck give its style, then its length is whatever
  // brings the head to the height of the note.
  vec3 a = mix(vec3(.1, -.12, .14), vec3(1.3, -1.4, 2.6), sqrt(max(1. - gUp, 0.)));
  a += uPose.w * .2 + breath * .015 + gShake * vec3(0., -.06, .14);
  a = mix(a, vec3(-.2, -.45, 3.1), doze);
  vec2 at = vec2(0.);
  gShare = mix(.38, .2, doze);
  gLow = bend(at, a.x, a.y, gShare);
  gTop = bend(at, a.y, a.z, 1. - gShare);
  gLong = mix((mix(1.1, mix(1.97, 2.13, uForm.y), gUp) - gBase) / max(at.y, .3), .95, doze);

  float side = mix(.5, .75, doze);
  gPlane = turn(-side);
  gHead = vec3(0., gBase, 0.) + vec3(cos(side) * at.x, at.y, sin(side) * at.x) * gLong;
  gBow = turn(uPose.w * .22);
  gRoll = turn(.1 * a.z + uPose.w * .15 + gShake * .07);
  gYaw = turn(.6);
  gNod = turn(mix(mix(-.15, .08, gUp), -.4, doze));

  gThroat = vec3(.1 * gOpen, -.06 - .3 * gOpen, .04 + .06 * gOpen);
  // The face reaches into the horn and closes it, or rays would skim its walls.
  vec2 ahead = vec2(0., .1 - .1 * gPuff) * gYaw;
  gBack = gThroat + vec3(ahead.x, 0., ahead.y);
  gAround = vec4(.1 + .05 * gOpen, .27 - .32 * gOpen, .1, .52 + .31 * gOpen + .1 * gPuff);
  at = vec2(.08, 0.);
  gBell = bend(at, mix(.5, .05, gOpen), mix(-.5, 1.4, gOpen) + gShake * .05, mix(.3, mix(.38, .53, uForm.z), gOpen));
  gRim = at;
}

vec2 map(vec3 p) {
  if (!gPosed) pose();
  vec2 res = vec2(1e3, 0.);
  p.x += .1;

  vec3 n = p - vec3(0., gBase, 0.);
  n.xz = gPlane * n.xz;
  n /= gLong;
  vec2 low = bow(n.xy, gLow), top = bow(n.xy, gTop);
  float neck = length(vec2(min(low.x, top.x), n.z)) * gLong - mix(.12, .068, uForm.y) / sqrt(gLong);
  float skin = neck;
  gRest = low.x < top.x ? vec3(low.y, gShare * along(n.xy, gLow), .4) : vec3(top.y, mix(gShare, 1., along(n.xy, gTop)), .4);
  gRest.y = .6 + 1.3 * gRest.y;

  // Far from the feet and body, or from the head, a ball around them will do.
  float far = length(p - vec3(-.06, .36, .06)) - .78;
  if (far > .25) res.x = far;
  else {
    feet(res, p, .19, .7);
    put(res, pill(vec3(abs(p.x) - .11, p.yz), vec3(.06, .08, .08), vec3(0., gHip + .1, 0.), .032), TRIM);
    float wide = 1. / sqrt(gTall), w = mix(.24, .4, uForm.x);
    vec3 q = (p - vec3(0., gHip + .24 * gTall, 0.)) / vec3(wide, gTall, wide);
    q.xy = gBow * q.xy;
    float body = egg(q, vec3(w, .245, w * .95));
    vec3 tail = vec3(-w - mix(.04, .16, uForm.w), mix(.08, .24, gUp) + .1 * uVoice[0].x, -.1);
    body = smin(body, taper(q, vec3(-w * .5, 0., -.05), tail, .15, .04), .12) * min(wide, gTall);
    gRest = mix(vec3(q.x, q.y + .4, abs(q.z) + .25), gRest, smoothstep(-.06, .06, body - neck));
    skin = smin(body, neck, .14);
  }

  vec3 h = p - gHead;
  h.xy = gRoll * h.xy;
  put(res, skin, SKIN);
  far = length(h - gAround.xyz) - gAround.w;
  if (far > .25) return vec2(min(res.x * REACH, far), res.y);
  vec3 jaw = gBack - vec3(0., .02, 0.), from = h - vec3(0., .02, 0.);
  float t = clamp(dot(from, jaw) / dot(jaw, jaw), 0., 1.);
  float face = length(from - jaw * t) - mix(.17 - .04 * gOpen + .05 * gPuff, .12 + .13 * gPuff, t) - .14 * gOpen * t * (1. - t);

  // The horn is an arc spun around its axis, with five petals pressed in.
  vec3 u = h - gThroat;
  u.xz = gYaw * u.xz;
  u.yz = gNod * u.yz;
  vec2 b = vec2(length(u.xy), u.z);
  float c = u.x / max(b.x, 1e-3), c2 = c * c;
  b.x /= 1. + .1 * uForm.w * c * (5. + c2 * (16. * c2 - 20.)) * smoothstep(0., .4, b.x);
  vec2 bell = bow(b, gBell);
  bool inside = b.y > 0. && b.x < gRim.x + .04 && bell.y > 0.;
  float petal = gRim.x * (1.3 - .7 * min(gOpen * 2.5, 1.)), tight = 1. - .1 * uForm.w;

  float brow = .2 + .06 * gOpen;
  vec2 head = vec2((length(b - gRim) - .042) * tight, TRIM);
  put(head, egg(u - vec3(0., -.045 - .04 * gOpen + .02 * gShake, .14 + .08 * gOpen), vec3(.085, .042, .065) * (.5 + gOpen)), TONGUE);
  eyes(head, h - vec3(0., brow, .1), .18, .175);
  // From behind there is skin around the eyeballs, and all around when they are shut.
  if (head.y == EYE && gEye.z < 1.2 * smoothstep(.6, 1., uMind.z) - .15) head.y = SKIN;
  gRest = mix(gRest, h + vec3(0., 1.9, .5), smoothstep(-.05, .05, res.x - min(head.x, min(face, bell.x - .028))));

  put(res, smin(smin(skin, face, .1), bell.x - .028, .06) * tight, inside ? b.x > petal ? TRIM : GUM : SKIN);
  put(res, head.x, head.y);
  res.x *= REACH;
  topper(res, h - vec3(0., brow + .1, -.06), .64);
  return res;
}`;
