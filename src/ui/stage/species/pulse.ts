/** Pulse: a drummer who is his own kit. The drum is his belly, the cymbal his hat. */
export const pulse = /* glsl */ `
/** A hit holds its pose for a moment and then lets go. */
float hit(int i) { return smoothstep(0., .85, uVoice[i].x); }

vec2 map(vec3 p) {
  vec2 res = vec2(1e3, 0.);
  float kick = hit(0), snare = hit(1), hat = hit(2), perc = hit(3);
  vec4 wind = vec4(uVoice[0].y, uVoice[1].y, uVoice[2].y, uVoice[3].y);
  // Lids shut and sunk down is sleep. Lids shut alone is only a blink.
  float doze = smoothstep(.5, 1., uMind.z) * smoothstep(.04, .11, uPose.x) * (1. - smoothstep(0., .1, uMind.w));
  float boom = kick + doze * (.1 - .08 * sin(uTime * 1.75));

  float r = mix(.45, .61, uForm.x), deep = .38;
  float stand = mix(.04, .22, uForm.y) * (1. - .4 * uForm.x) * (1. - .6 * doze);
  float sy = 1. - (uPose.x > 0. ? .3 : .15) * uPose.x - .16 * snare, sx = 1. / sqrt(max(sy, .3));
  float mid = stand + r * sy, top = mid + r * sy;
  float sway = .2 * uPose.w - .12 * wind.x + .05 * kick;
  vec3 b = p;
  b.y -= .08 * kick;
  b.xy = turn(sway) * b.xy;

  bool pair = uKit.x == 2;
  float wide = mix(.68, 1.02, uForm.z), tall = mix(.36, .18, uForm.z);
  float gap = (pair ? .31 : .36) - .5 * tall + .28 * hat - .07 * wind.z + .06 * kick - .1 * uPose.x - .07 * doze;
  // The hat stays inside the frame, however high it jumps or far it leans.
  vec3 pin = vec3(0., min(top + gap, (uKit.y == 3 ? 2.2 : 2.3) - tall), -.14);
  pin.x = clamp(sway * pin.y, wide - 1.12, 1.12 - wide) - sway * pin.y;

  // From afar, a box around him is all there is to know.
  float reach = top + .33 + .14 * kick + .67 * wind.y;
  float roof = max(reach, pin.y + tall + (uKit.y == 0 ? .15 : .58) + .25 * hat) + .08 * kick + 1.2 * abs(sway);
  float far = max(max(abs(p.x) - 1.2, p.y - roof), max(p.z - max(1.15, sx * (.6 + .62 * boom)), -1.25 - p.z));
  if (far > .25) return vec2(far, 0.);

  // The drum. A kick blows the front skin up like a bubble.
  vec3 q = (b - vec3(0., mid, 0.)) / vec3(sx, sy, sx);
  float scale = min(sx, sy);
  float ring = length(q.xy), hoop = r - .05 + .08 * boom, pane = r - .11 + .16 * boom;
  vec2 drum = vec2(can(q.xzy, hoop + .02, deep + .035, .06), SKIN);
  if (ring - pane < drum.x) drum.x = min(drum.x, egg(q - vec3(0., 0., deep + .03 + .16 * boom), vec3(vec2(pane), .04 + .46 * boom)));
  float gape = 1.05 * perc + .24 * wind.w - .05;
  if (gape > 0.) {
    vec3 l = q - vec3(0., 0., deep + .07 + .62 * boom);
    // The mouth is a lens between two arcs: first a line, then lips, then a shout.
    vec2 lip = pane * vec2(min(.24 + 1.6 * gape, .72), max(.52 * gape, .01));
    float arc = dot(lip, lip) / (2. * lip.y);
    float hole = max(length(vec2(l.x, abs(l.y) + arc - lip.y)) - arc, -l.z - .3) + .03;
    if (-hole > drum.x - .03) drum.y = GUM;
    drum.x = smax(drum.x, -hole, .03);
    l.xy = turn(.3) * l.xy;
    l += vec3(0., .19 * perc, .4 - .43 * perc);
    l.yz = turn(-.35) * l.yz;
    float crease = .013 * (1. - smoothstep(0., .06, abs(l.x))) * smoothstep(-.19, -.05, l.y);
    put(drum, egg(l, vec3(.16, .23, .085) * (.2 + .8 * perc)) + crease, TONGUE);
  }
  if (drum.x * scale < res.x) {
    res = vec2(drum.x * scale, drum.y);
    // Marks are painted by height. Measured from the middle they become rings and a flower.
    float s = min(ring / pane, 1.);
    vec2 slack = q.xy * (r - .11) / pane;
    gRest = uKit.z == 1 || uKit.z == 2 ? vec3(slack.x * 1.4, uKit.z == 1 ? .48 * s : .1 + .72 * s, slack.y * 1.4)
      : vec3(slack.x, slack.y + .6, deep + max(deep - q.z, .07));
  }
  put(res, (length(vec2(ring - hoop, abs(q.z) - deep)) - .075) * scale, TRIM);

  // Left and right are never quite mirror images, so each side is measured on its own.
  for (float side = -1.; side < 2.; side += 2.) {
    vec3 l = vec3(side * p.x, p.yz), a = vec3(side * b.x, b.yz);
    if (max(l.y - .5 - .1 * wind.x, .03 - l.x) < res.x) {
      float lift = side > 0. ? .24 * wind.x : 0.;
      vec3 f = l - vec3(.33, .07 + lift, .3 + lift);
      f.xz = turn(.35 * doze) * f.xz;
      f.yz = turn(2.5 * lift) * f.yz;
      float foot = egg(f, vec3(.26 + .04 * kick, .15, .35));
      if (foot < res.x) { res = vec2(foot, TRIM); gRest = f; }
      float leg = pill(l, vec3(.31, .12 + lift, .12 + lift), vec3(.27, stand + .22, .02), .1);
      if (leg < res.x) { res = vec2(leg, SKIN); gRest = p + vec3(0., .5 - lift, .5); }
    }
    if (max(.26 - .8 * abs(sway) - a.x, a.y - reach) < res.x) {
      float head = mix(.14, .25, uForm.w);
      vec3 from = vec3(r * sx * .94, mid + .14, .02);
      vec3 hand = mix(vec3(.91, mid + r * .5 - .08 * side, .42), vec3(.92, head + .92 * side * sway, .3), doze);
      hand = mix(hand, vec3(.9, top + .75, .8), wind.y) + vec3(0., .14 * kick, wind.y * (1. - wind.y));
      hand = mix(hand, vec3(r * sx * .8 + head * .8, top - .06 + head * .3, .34), snare);
      hand.x = min(hand.x, 1.15 - head - side * sway * hand.y);
      float arm = cone(a, from, hand, .11, .07);
      if (arm < res.x) {
        vec3 bone = hand - from;
        float along = dot(a - from, bone) / dot(bone, bone);
        res = vec2(arm, SKIN); gRest = a - from - bone * along + vec3(0., .4 + .65 * along, .8 * side);
      }
      float mallet = egg(a - hand, vec3(head * (1. + .15 * snare), head * (1. - .2 * snare), head));
      if (mallet < res.x) { res = vec2(mallet, TRIM); gRest = a - hand + side; }
    }
  }

  // A hat that comes down squeezes the eyes out over the rim.
  float stare = .02 * max(hat, perc), sit = top + (pair ? .07 : .04) - .06 * doze;
  float duck = max(sit - pin.y + mix(.26, .18, uForm.z) - (pair ? .11 : 0.) + 1.5 * stare, 0.);
  vec3 e = b - vec3(0., sit - duck, .33 - .2 * doze + 1.4 * duck * (1. - doze));
  if (length(e) - .52 < res.x) {
    vec2 face = vec2(1e3, 0.);
    eyes(face, e, .21 + stare, .2 + stare);
    if (face.x < res.x) { res = face; gRest = e + vec3(0., .75, .35); }
  }

  if (top - .18 - b.y < res.x) {
    vec3 c = b - pin;
    c.xy = turn(.32 * hat * cos(uVoice[2].w * 22.) + .2 * doze) * c.xy;
    c.yz = turn(.1 + mix(.34, .27, uForm.z) * hat) * c.yz;
    vec2 u = vec2(length(c.xz), c.y - tall), run = vec2(wide, .14 * wide * wide - tall);
    u.y += .14 * min(u.x, wide) * min(u.x, wide);
    // Turned grooves, but only in front: on the far side they would fray the outline.
    float plate = length(u - run * clamp(dot(u, run) / dot(run, run), 0., 1.)) - .03 - .0045 * sin(u.x * 38.) * smoothstep(-.05, .4, c.z) * (1. - hat);
    plate = min(plate, length(u - run) - .05);
    plate = smin(plate, egg(c - vec3(0., tall - .03, 0.), vec3(.24, .15, .24)), .1);
    if (plate < res.x) { res = vec2(plate, TRIM); gRest = c; }
    put(res, pill(b, vec3(0., top - .05, -.14), pin + vec3(0., tall, 0.), .035), TRIM);
    topper(res, c - vec3(0., tall + .1, 0.), .85);
  }
  return res;
}`;
