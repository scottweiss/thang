/** Bass: a big gumdrop. Its whole upper half is the lid of its mouth. */
export const bass = /* glsl */ `
float drop(vec3 q, float w, float h) { return slab(q, vec3(w, h * .5, w * .82), min(w * .8, h * .48)); }

vec2 map(vec3 p) {
  vec2 res = vec2(1e3, 0.);
  float h = mix(1.16, 1.5, uForm.y) * (1. + .15 * uPose.y);
  float w = mix(.74, .9, uForm.x) * (1. - .08 * uPose.y);
  feet(res, p, w * .5, 1.);

  p.y -= .08;
  p.x -= uPose.w * p.y * .35;
  float sy = 1. - .3 * uPose.x, sx = 1. / sqrt(max(sy, .3));
  vec3 q = p / vec3(sx, sy, sx);
  gRest = q;
  float scale = min(sx, sy);
  float cut = h * mix(.36, .46, uForm.z);
  float swing = uPose.z * .9;

  float low = drop(q, w, h);
  float floor_ = q.y - cut + .008;
  float below = smax(low, floor_, .035);
  put(res, below * scale, floor_ > low - .045 ? GUM : SKIN);

  vec3 hinge = vec3(0., cut, -w * .5);
  vec3 u = q - hinge;
  u.yz = turn(swing) * u.yz;
  u += hinge;
  float high = drop(u, w, h);
  float roof = cut + .008 - u.y;
  float above = smax(high, roof, .035);
  if (above * scale < res.x) { res = vec2(above * scale, roof > high - .045 ? GUM : SKIN); gRest = u; }

  put(res, egg(q - vec3(0., cut - .035, w * .2), vec3(w * .52, .075 + .05 * uPose.z, w * .5)) * scale, TONGUE);
  if (uForm.w > .55) put(res, slab(vec3(abs(u.x) - .1, cut + .03 - u.y, u.z - w * .66), vec3(.085, .11, .04), .03) * scale, TOOTH);

  vec2 face = vec2(1e3, 0.);
  eyes(face, u - vec3(0., h * .8, w * .62), .25, .19);
  topper(face, u - vec3(0., h * .985, 0.), 1.);
  put(res, face.x * scale, face.y);
  return res;
}`;
