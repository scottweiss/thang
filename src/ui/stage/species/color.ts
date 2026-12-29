/** Color: the spark. A timid burr that bursts into a star at every note, and is as surprised as you are. */
export const color = /* glsl */ `
/** A spike on a ball of radius R, rooted in a smaller ball just under the skin. We are p across and along it. */
float spike(vec2 p, float R, float len, float wide, float tip) {
  p.y -= R - wide;
  float h = len + wide - tip, b = (wide - tip) / h, a = sqrt(1. - b * b), k = dot(p, vec2(-b, a));
  return k < 0. ? length(p) - wide : k > a * h ? length(p - vec2(0., h)) - tip : dot(p, vec2(a, b)) - wide;
}
/** Across and along an axis that stands at an angle from the top and leans forward. */
vec2 axis(vec2 polar, float z, float angle, vec2 lean) {
  float y = polar.y * cos(polar.x - angle);
  return vec2(length(vec2(polar.y * sin(polar.x - angle), z * lean.x - y * lean.y)), y * lean.x + z * lean.y);
}

vec2 map(vec3 p) {
  vec2 res = vec2(1e3, 0.);
  vec4 v = uVoice[0];
  // It is always a little alert while it is up. Shut lids alone are only a blink.
  float low = max(uPose.x, 0.), doze = (1. - smoothstep(.02, .2, uMind.w)) * (1. - smoothstep(.25, .45, low));
  // In the band a crouch is seldom deeper than .2, and that has to show.
  float crouch = low * low / (low * low + .016) * (1. - doze), up = clamp(-6. * uPose.x, 0., 1.);
  // Out at once, back slowly, and not all the way for as long as the note lasts.
  float burst = mix(v.x * (2. - v.x), 1., .25 * v.y), ping = v.x * v.x * sin(v.w * 45.);

  // A small ball on stilts, a large one on stubs, or anything between.
  float R = mix(.31, .405, uForm.x), tall = mix(.94, 1.04, uForm.y), leg = tall - 1.8 * R;
  float sy = tall * (1. + .14 * up - .28 * crouch - 1.2 * low * doze), sx = 1. / sqrt(sy), scale = min(sx, sy);
  float mid = mix(.07 + leg * (1. - .8 * crouch + .15 * up) + .8 * R * sy, R * sy - .02, doze);

  // Knees bend outwards. In the air the legs are the two lowest points of the star, in its sleep they flop to the sides.
  float jump = smoothstep(.5, .85, burst) * (1. - crouch);
  vec3 l = vec3(abs(p.x), p.yz);
  vec3 hip = vec3(mix(.14, .2, doze), mid - mix(.8, .5, doze) * R * sy, .1 * doze);
  vec3 foot = mix(vec3(mix(.14, .2, crouch) + .16 * jump, .065 + .06 * jump, 0.), vec3(.52, .07, .26), doze);
  vec3 knee = mix(hip, foot, .5);
  knee += vec3(.8, .1, .6) * sqrt(max(leg * leg * .26 - dot(hip - knee, hip - knee), 0.)) * (1. - doze);
  put(res, min(min(pill(l, hip, knee, .03), pill(l, knee, foot, .03)), ball(l - knee, .045)), TRIM);
  l -= foot;
  l.xy = turn(-.5 * doze) * l.xy;
  l.xz = turn(mix(1.2 * jump - .3, .4, doze)) * l.xz;
  l.yz = turn(mix(-.5 * jump, 1.2, doze)) * l.yz;
  put(res, egg(l - vec3(0., 0., .07), vec3(.1, .065, .155)), TRIM);
  gRest = l;

  p.x -= uPose.w * p.y * .3;
  vec3 q = p - vec3(0., mid, 0.);
  q.xy = turn(.2 * doze) * q.xy;
  q /= vec3(sx, sy, sx);
  float far = length(q);

  // One ring of spikes faces the camera, a smaller one stands in front of it and one behind. They hang a little in its sleep.
  float m = 2. + floor(uForm.z * 2.99), gap = (m < 2.5 ? .85 : 2.13 / m) * (1. - .24 * doze);
  float wide = R * sin(gap * .5) * mix(1., .78, uForm.w) * mix(1., .9, burst), tip = mix(.028, .006, burst);
  float reach = mix(mix(mix(.13, .18, uForm.w), .06, crouch), (mix(.86, 1.02, uPose.y * .5 + .5) / sx - R) * (1. + .1 * ping), burst);
  float twist = .16 * (uForm.w - .5) + burst * (.05 * uPose.y + .1 * ping);
  vec3 u = q + vec3(0., .5 * doze * max(far - R * .95, 0.), 0.);
  u.xy = turn(twist) * u.xy;
  vec2 polar = vec2(atan(abs(u.x), u.y), length(u.xy));
  // A hat takes the place of the highest spike. The floor stops those that point down.
  bool hat = uKit.y > 0;
  float k = clamp(floor(polar.x / gap + .5), hat ? uKit.y < 3 ? max(1., m - 2.) : 1. : 0., m);
  float len = reach * (1. + .1 * sin(k * 2.6 + uTime * 1.3));
  len = min(len, max((mid / sy - .05) / max(-cos(k * gap + twist * sign(u.x)), .01) - R, .05));
  float d = spike(axis(polar, u.z, k * gap, vec2(1., 0.)), R, len, wide, tip), along = (far - R) / len;
  // The others lean back at the sides, clear of the eyes.
  k = clamp(floor(polar.x / gap), 0., m < 2.5 ? 2. : m - 1.);
  len = reach * mix(.9, hat && k < 1. ? .2 : .5, burst) * (1. + .1 * sin(k * 2.6 + 2. + uTime * 1.3));
  float side = sin(polar.x);
  float d1 = spike(axis(polar, abs(u.z), (k + .5) * gap, normalize(vec2(1., .7 - .35 * side * side))), R, len, wide * mix(.9, .78, burst), tip);
  if (d1 < d) along = (far - R) / len;
  if (u.z < 0.) d = min(d, spike(vec2(polar.y, -u.z), R, reach * .9, wide, tip));

  // The clay for the spikes comes out of the ball.
  float body = smin(smin(far - R * (1. - .12 * burst), d, .07 + .04 * burst), d1, .05);
  vec2 skin = vec2(body, along > .42 ? TRIM : SKIN);
  mouth(skin, q - R * vec3(0., -.64, .8), vec2(R * (.05 + .17 * uPose.z + .5 * low * doze)));

  bool one = uKit.x == 1;
  vec2 face = vec2(1e3, 0.);
  vec3 e = q - R * vec3(0., (one ? .24 : .17) - .1 * doze, .7);
  float r = (.115 + .15 * R) * (one ? .86 + .08 * v.x : 1. + .18 * v.x), spread = (.06 + .3 * R) * (1. + .08 * v.x);
  eyes(face, e, spread, r);
  topper(face, q - vec3(0., R * .95, 0.), .7 * (1. + .25 * burst));

  // The closest eye once more, where eyes() put it: it gets a socket, and a line when it is shut.
  vec3 o = one ? e - vec3(0., .02, .03) : vec3(abs(e.x) - spread, e.yz);
  if (one) r *= 1.42;
  if (uKit.x == 3) {
    o += vec3(-spread * .18, r * .25, 0.);
    vec3 top = e - vec3(0., r * .7, .05);
    if (dot(top, top) < dot(o, o)) o = top;
    r *= .84;
  }
  float socket = ball(o + vec3(0., 0., r * .32), r * 1.1);
  if (socket < skin.x) skin.y = SKIN;
  skin.x = smin(skin.x, socket, .04);
  if (uMind.z > .9) put(face, max(max(abs(length(o) - r * 1.09), abs(o.y + r * .3)), abs(o.x) - r * .78) - .012 * smoothstep(.9, 1., uMind.z), INK);

  if (skin.x * scale < res.x) {
    res = vec2(skin.x * scale, skin.y);
    // Marks belong to the clay, so they stretch with the spikes.
    gRest = q * min(1., (R + max(far - R, 0.) * .17 / reach) / far) + vec3(0., R, 0.);
    if (uKit.z == 3) gRest = vec3(gRest.x, gRest.y * 1.52, .5);
  }
  put(res, face.x * scale, face.y);
  return res;
}`;
