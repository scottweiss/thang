/** Pad: a loaf. A long chord makes it rise like dough until its feet leave the ground. */
export const pad = /* glsl */ `
vec4 bump[5]; // center x and y, half width, half height
vec3 loaf;    // half length, half height, height of the middle
vec3 face;    // between the eyes
vec3 crown;   // where the hat sits, and a height nothing reaches
vec3 hip;     // height, how far forward, length of the leg
vec2 lips;    // how far they stick out, how wide they open
float base, tall; // bottom of the body, and from there to the top
float lane, gap;  // from bump to bump, from foot to foot
float melt, doze, up, drag, tip;
mat2 sway, roll, tilt;
int count;
bool posed = false;

/** How high its back is at one place. */
float ridge(float x) {
  float y = 0.;
  for (int i = 0; i < 5; i++) {
    float u = (x - bump[i].x) / bump[i].z;
    if (i < count) y = max(y, bump[i].y + bump[i].w * sqrt(max(1. - u * u, 0.)));
  }
  return y;
}

/** Work the pose out once per pixel, not at every step of the ray. */
void pose() {
  posed = true;
  vec4 v = uVoice[0];
  // Shut lids alone are only a blink.
  doze = smoothstep(.5, 1., uMind.z) * smoothstep(.05, .12, uPose.x) * (1. - smoothstep(0., .2, uMind.w + v.y));
  float air = uPose.z;
  up = smoothstep(.4, 1., air);
  float rise = .16 * smoothstep(.05, .5, air) + up * (.25 + .03 * sin(uTime * 1.6));
  float sole = smax(rise - .13, 0., .04);
  base = mix(.085, -.2, doze) + rise;
  sway = turn(up * (.04 * sin(uTime * .8) + .2 * uPose.w));

  float sy = 1. - .34 * max(uPose.x, 0.) - .2 * min(uPose.x, 0.) - .1 * doze;
  float wide = min(mix(.85, 1.07, uForm.x) * mix(1.04, .98, air) / sqrt(sy) + .1 * doze, mix(1.1, 1.06, doze));
  float half_ = mix(.37, .31, uForm.x) * mix(1., 1.25, air) * sy;
  loaf = vec3(wide * mix(1., .88, air), half_, base + half_);

  count = 3 + int(uForm.y * 2.99);
  float last = float(count - 1), taper = mix(.6, 1., uForm.z);
  vec2 r = (count == 3 ? vec2(.46) : count == 4 ? vec2(.38, .42) : vec2(.32, .37)) * mix(.9, 1.06, air);
  lane = 2. * (wide - r.x * taper) / last;
  melt = mix(mix(.16, .07, air), .3, doze);
  for (int i = 0; i < 5; i++) {
    if (i >= count) { bump[i] = vec4(0., 9., 1., 1.); continue; }
    float t = float(i) / last * 2. - 1., far = t - uPose.y * .8;
    vec2 size = r * mix(1., taper, t * t);
    // The air gathers where the note is, and a new chord sends a wave out from the middle.
    float out_ = mix(.22, .4, air) * sy + .2 * air * exp(-far * far * 5.) + .13 * v.x * sin(11. * max(v.w - abs(t) * .1, 0.));
    out_ += .1 * t * (uForm.w - .5) * (1. + air) - mix(mix(.05, .2, air), .25, doze) * t * t;
    // Two rhythms. One that changed its pace would race through every breath so far.
    out_ += .05 * uMind.w + mix(.025 * sin(uTime * 1.4 - t), .05 * sin(uTime * 1.75 - t), doze);
    bump[i] = vec4(t * last * .5 * lane, loaf.z + half_ - size.y + out_, size);
  }
  tall = 2. * half_ + mix(.2, .53, air) * sy;

  // The hat sits on the middle bump, and tips when the one beside it swells.
  float x = bump[count / 2].x, left = ridge(x - .24), right = ridge(x + .24);
  crown = vec3(x, max(ridge(x) - .03, (left + right) * .5), ridge(x) + .5);
  tilt = turn(clamp((left - right) * 1.6, -.5, .5));

  face = vec3((.5 - uForm.w) * .16, base + half_ * mix(1.42, uKit.x == 2 ? 2.1 : 2.5, doze), mix(.34, .37, doze));
  lips = v.y * vec2(.04, .02) * (1. + .3 * sin(uTime * 14.)) + v.x * vec2(0., .035);
  roll = turn((1. - uMind.z) * (.43 - 1.75 * uMind.z));

  gap = loaf.x * .29;
  drag = up * .16 * sin(uTime * 1.9);
  hip = mix(vec3(base + .1, .2, base + .045 - sole - .07 * up), vec3(.15, .53, .06), doze);
  // Toes hang in the air and point up in its sleep.
  tip = 1.35 * doze - 1.1 * smoothstep(0., .15, sole);
}

vec2 map(vec3 p) {
  if (!posed) pose();
  p.xy = sway * (p.xy - vec2(0., 1.)) + vec2(0., 1.);
  p.x -= uPose.w * p.y * .12 * (1. - up);
  vec3 box = abs(p - vec3(0., crown.z * .5, 0.)) - vec3(1.15, crown.z * .5, .7);
  float away = max(box.x, max(box.y, box.z));
  if (away > .3) return vec2(away, SKIN);

  float s = loaf.y / .44;
  float d = pill(vec3(p.x, (p.y - loaf.z) / s, p.z), vec3(-loaf.x + .44, 0., 0.), vec3(loaf.x - .44, 0., 0.), .44) * min(s, 1.);
  for (int i = 0; i < 5; i++) d = smin(d, egg(p - vec3(bump[i].xy, -.04), vec3(bump[i].zw, .44)), melt);
  d = smax(d, -p.y, .06);

  // Marks belong to the dough: they stretch as it rises, and keep to the bumps.
  float high = (p.y - base) / tall, nth = p.x / lane + (count == 4 ? .5 : 0.);
  gRest = p - vec3(0., base, 0.);
  if (uKit.z == 1) {
    // Icing on top, thick enough to have an edge.
    float edge = high - .71 + .13 * abs(cos(nth * 3.1416));
    d -= .02 * smoothstep(-.03, .03, edge);
    // Undo the wave that marks() adds. Away from the edge the grain wants plain height.
    float wave = .05 * sin(atan(p.x, p.z) * 5.);
    gRest.y = mix(.36 + wave - edge, 1. - .06 * sign(edge) - high, smoothstep(.03, .13, abs(edge)));
  } else if (uKit.z == 2) gRest = vec3(high, (nth + .4) / 2.6, p.z);
  else if (uKit.z == 3) { float a = p.x / loaf.x * 1.1; gRest = vec3(sin(a), high * 1.25, cos(a)); }
  vec2 res = vec2(d, SKIN);

  vec3 q = p - face;
  if (max(abs(q.x) - .58, max(abs(q.y + .05) - .33, abs(q.z) - .3)) < res.x) {
    vec3 m = q - vec3(0., uKit.x == 2 ? -.12 : -.26, .13);
    res.x = smin(res.x, egg(m, vec3(.1, .085, .07 + lips.x)), .07);
    mouth(res, m - vec3(0., 0., .08 + lips.x * .8), vec2(.035 + lips.y));

    // Heavy lids: the eyes roll forward, and the pupils back.
    q.yz = q.yz * roll;
    vec2 look = vec2(1e3, 0.);
    eyes(look, q, .36, .135);
    vec4 near = vec4(sign(q.x) * .36, 0., 0., .142); // the closest eye
    if (uKit.x == 1) near = vec4(0., .02, .03, .202);
    else if (uKit.x == 3) near = abs(q.x) < .2 ? vec4(0., .0945, .05, .119) : vec4(sign(q.x) * .425, -.034, 0., .119);
    q -= near.xyz;
    gEye = normalize(vec3(q.x, roll * q.yz));
    // The line of a shut eye.
    if (uMind.z > .8) put(look, max(abs(length(q) - near.w), abs(dot(q, vec3(0., .95, .31)))) - .009 * smoothstep(.8, 1., uMind.z), INK);
    if (look.x < res.x) { res = look; if (uKit.z == 1) gRest.y += 1.; }
  }
  if (crown.y - .28 - p.y < res.x) topper(res, vec3(tilt * (p.xy - crown.xy), p.z), .8);

  if (p.y - max(hip.x + .04, .33 * doze) < res.x) {
    // The legs hang from the hip and spread a little. A new chord makes them paddle.
    vec3 f = vec3(p.x, p.y - hip.x, p.z - hip.y);
    f.x = (f.x - drag * f.y) / (1. - .5 * up * min(f.y, 0.));
    f.x = sign(f.x) * max(abs(f.x) - .07 * doze, 0.);
    float j = clamp(floor(f.x / gap + 3.), 0., 5.);
    f.x -= (j - 2.5) * gap;
    float kick = uVoice[0].x * max(sin(max(uVoice[0].w * 12. - j * .9, 0.)), 0.), leg = hip.z - .05 * kick;
    put(res, pill(f, vec3(0.), vec3(0., -leg, 0.), .036), SKIN);
    f.y += leg;
    f.xy = turn(.07 * (j - 2.5) * doze) * f.xy;
    f.yz = turn(tip + .9 * kick) * f.yz;
    put(res, egg(f - vec3(0., 0., .06), vec3(.1, .06, .145)), TRIM);
  }
  return res;
}`;
