import { SHADOW_SAMPLES } from './kerr_shadow'
import { SHADOW_RADII } from './orbiters'
import { RAY_IMAGE_SIDE } from './ray_image'

// In 3D what lies nearer the camera than the nearer black hole is drawn where it is, over the holes, and
// what lies far behind it is seen through the lens. Between the two the share seen through the lens grows
// with the depth behind the hole as a thin lens's bend does, d / (D + d) of the sky's for light from d
// behind a lens D from the camera, scaled to be whole at Front Depth and raised to Front Curve: the share of
// a thing "away" from the camera, with the hole "plane" from it and that depth behind the plane, all in one
// measure. 0 depth is a hard plane. Whatever lies behind the hole and is seen within a shadow ("main" and
// "second": the centre on the screen, where "at" is measured, and the radius; 0 for no hole), a spinning
// hole's outline for the main one, is the lens's whole, which the shadow covers.
// Ray Image: matter near a hole is seen where the hole's rays show it, its primary image, and that is
// nowhere the lens's layer can draw it (the lens reads that layer as sky infinitely far behind). So what
// stands within Image Reach of a hole, by the true distance, is drawn in front whole, each end of a stroke
// moved outward along the line on the picture from the hole's centre through its straight projection by
// what the hole's rays add there (ray_image.ts): the far side of a disc lifted over the shadow, what stands
// beside the hole pushed half a Schwarzschild radius out, what stands in front left where it is. Past the
// reach the matter is let go smoothly to the sides it has without it. The field's step and the line shaders
// read this one text
export const BEHIND_GLSL = `  uniform sampler2D u_behindShape;  // a spinning main hole's shadow (kerr_shadow.ts): its radius all the way round, in round-shadow radii
  uniform sampler2D u_rayImage;     // what a hole's rays add to a point's straight projection, as a multiple of the weak field's (ray_image.ts): rows of sqrt(r_s / r) from 0 to 1, each of the angle round the hole from the camera's way, 0 to pi

  // How far a shadow of "radius" reaches toward "from" on the picture: round, or while "spin.x" is 1 the
  // outline of a spinning hole whose axis is turned "spin.y" on the picture (the second hole does not spin)
  float shadowToward (vec2 from, float radius, vec2 spin) {
    if (spin.x <= 0.0) return radius;
    float around = (atan(-from.y, from.x) - spin.y) / 6.2831853;
    return radius * texture(u_behindShape, vec2(around + HALF_SAMPLE, 0.5)).r;
  }

  // The thin lens's share of a thing "behind" the plane of a hole "plane" from the camera, whole at "depth"
  // behind it, raised to "power"
  float lensShare (float behind, float plane, float depth, float power) {
    if (behind <= 0.0) return 0.0;
    if (behind >= depth) return 1.0;
    float share = behind * (plane + depth) / ((plane + behind) * depth);
    return power == 1.0 ? share : pow(share, power);
  }

  // 1 when a hole's shadow covers a point of the picture
  float shadowed (vec2 at, vec4 hole, vec2 spin) {
    vec2 from = at - hole.xy;
    return length(from) < shadowToward(from, hole.z, spin) ? 1.0 : 0.0;
  }

  // The share of a thing "away" from the camera seen at "at" that is seen through the layer behind the holes
  // (main, second: each hole's shadow there and its distance from the camera). band: Front Depth, how far
  // the nearer hole's lens reaches on the picture in its shadow's radii, the multiple of that by which it
  // lets go, Front Curve. spin: 1 while the main hole spins, its axis's turn on the picture.
  // Behind both holes it is all the lens's. What stands behind the nearer hole and before the farther is the
  // nearer one's alone to bend, which the layer behind cannot draw (it is read through both lenses): it goes
  // there only where the nearer hole's lens reaches it on the picture, and is drawn in front elsewhere,
  // so the matter round the farther hole is not bent by its own hole's lens
  float behindShare (float away, vec2 at, vec4 main, vec4 second, vec4 band, vec2 spin) {
    float rawOne = main.z > 0.0 ? lensShare(away - main.w, main.w, band.x, band.w) : 0.0;
    float one = rawOne > 0.0 && rawOne < 1.0 ? max(rawOne, shadowed(at, main, spin)) : rawOne;
    if (second.z <= 0.0) return one;
    float rawTwo = lensShare(away - second.w, second.w, band.x, band.w);
    float two = rawTwo > 0.0 && rawTwo < 1.0 ? max(rawTwo, shadowed(at, second, vec2(0.0))) : rawTwo;
    vec4 nearer = main.w <= second.w ? main : second;
    float reached = 1.0 - smoothstep(band.y, band.z * band.y, length(at - nearer.xy) / nearer.z);
    return max(min(one, two), max(one, two) * reached);
  }

  // ---- Ray Image: where a hole's rays show what stands near it (ray_image.ts holds the law) ----
  // Lengths are in Schwarzschild radii. What the weak field adds to the straight projection of a point "far"
  // from the hole whose direction from it stands at the angle of this sine and cosine from the ray's way to
  // the camera, K / (2 (b0 + sqrt(b0^2 + K))) with b0 = far sine and K = 2 far (1 - cosine)^2 "share": the
  // thin lens straight behind the hole, half a radius beside it, nothing in front. "share" is 1 for a camera
  // far away; a camera D from the hole sees what lies d behind the hole by D / (D + d) of that lens
  float weakAdds (float far, float sine, float cosine, float share) {
    float straight = far * sine;
    // 1 - cosine, which in front of the hole is the small difference of two near numbers
    float turn = cosine > 0.0 ? sine * sine / (1.0 + cosine) : 1.0 - cosine;
    float lens = 2.0 * far * turn * turn * share;
    return lens / max(2.0 * (straight + sqrt(straight * straight + lens)), 0.000001);
  }

  // The exact image's multiple of the weak field's, from the table: past straight behind the hole (a sine
  // below 0) it is read as far before it
  float rayMultiple (float far, float sine, float cosine) {
    vec2 at = vec2(atan(abs(sine), cosine) / 3.14159265, inversesqrt(far));
    return texture(u_rayImage, (at * RAY_LAST + 0.5) / RAY_SIDE).r;
  }

  // From a hole's centre to a point seen at "at" on the picture, "away" from the camera, in the measure of
  // "away" (hole: its centre on the picture, its shadow's radius there, its distance from the camera; eye:
  // the vanishing point on the picture and the focal length there). w is the shadow's radius in that measure
  vec4 fromHole (vec2 at, float away, vec4 hole, vec3 eye) {
    vec3 point = vec3((at - eye.xy) * (away / eye.z), away);
    vec3 centre = vec3((hole.xy - eye.xy) * (hole.w / eye.z), hole.w);
    return vec4(point - centre, hole.z * hole.w / eye.z);
  }

  // How far a hole's rays move a point of the picture, in the picture's own pixels: outward along the line
  // from the hole's centre through it, by what the rays add to its straight projection. The table is a far
  // camera's. A camera D from the hole sees the bent ray leave it "turned" farther round, by what the lens
  // adds over D, so the ray has swept that much more at the point: the sum is taken there too, from a first
  // guess by the weak lens of a camera at D, and the two give the place where what the lens adds is what
  // the turn was taken for (a secant's step; against rays found directly it stands within 0.01 of a shadow's
  // radius for a ring 4 radii out seen from 23 radii, and 0.08 from 9). The picture's measure of a
  // Schwarzschild radius is the shadow's own toward the point, a spinning hole's outline with it
  vec2 rayShift (vec2 at, float away, vec4 hole, vec3 eye, vec2 spin) {
    vec4 from = fromHole(at, away, hole, eye);
    vec3 point = vec3((at - eye.xy) * (away / eye.z), away);
    float dist = max(length(from.xyz), 0.000001 * from.w);
    // No nearer than the horizon, where the table ends
    float far = max(dist * SHADOW_RADII / from.w, 1.0);
    vec3 toEye = -normalize(point);
    float cosine = dot(from.xyz, toEye) / dist;
    float sine = length(cross(from.xyz, toEye)) / dist;
    float camera = hole.w * SHADOW_RADII / from.w;
    float multiple = rayMultiple(far, sine, cosine);
    float first = multiple * weakAdds(far, sine, cosine, 1.0);
    float guess = multiple * weakAdds(far, sine, cosine, camera / (camera + max(-far * cosine, 0.0)));
    float turned = guess / camera;
    float c = cos(turned);
    float s = sin(turned);
    float sineThere = sine * c + cosine * s;
    float cosineThere = cosine * c - sine * s;
    float second = far * (sineThere - sine) + rayMultiple(far, sineThere, cosineThere) * weakAdds(far, sineThere, cosineThere, 1.0);
    float missed = second - guess;
    float adds = first - missed > 0.000001 ? guess * first / (first - missed) : guess;
    vec2 across = at - hole.xy;
    float offset = length(across);
    vec2 outward = offset > 0.0001 ? across / offset : vec2(1.0, 0.0);
    return outward * (max(adds, 0.0) * shadowToward(across, hole.z, spin) / SHADOW_RADII);
  }

  // Ray Image for an end seen at "at", "away" from the camera: the way the holes' rays move it on the
  // picture, and in z the share of it that is the image's, drawn in front whatever its depth. ray: Ray
  // Image, Image Reach in a hole's radii, the multiple of that by which the image lets go. An end within
  // reach of either hole is moved by both, each in its own Schwarzschild radius: the table has no far edge
  vec3 rayMove (vec2 at, float away, vec4 main, vec4 second, vec3 eye, vec3 ray, vec2 spin) {
    float near = 0.0;
    for (int i = 0; i < 2; i++) {
      vec4 hole = i == 0 ? main : second;
      if (hole.z <= 0.0) continue;
      vec4 from = fromHole(at, away, hole, eye);
      // Past where the image lets go, which nearly every end is, by the squares: no root is taken
      float gone = ray.y * ray.z * from.w;
      float apartSq = dot(from.xyz, from.xyz);
      if (apartSq < gone * gone) near = max(near, 1.0 - smoothstep(ray.y, ray.y * ray.z, sqrt(apartSq) / from.w));
    }
    if (near <= 0.0) return vec3(0.0);
    vec2 moved = vec2(0.0);
    for (int i = 0; i < 2; i++) {
      vec4 hole = i == 0 ? main : second;
      if (hole.z > 0.0) moved += rayShift(at, away, hole, eye, i == 0 ? spin : vec2(0.0));
    }
    near *= ray.x;
    return vec3(moved * near, near);
  }

  // A stroke whose two ends the rays move apart round a hole: what passes straight behind a hole is seen
  // sweeping round its ring, and a straight stroke between two places far apart on that ring would cross
  // the shadow. True when the two moves ("from", "to") stand more than a sixth of a turn apart and both are
  // longer than a quarter of the shadow's radius "radius"; what passes in front of the hole is barely moved
  bool rayTorn (vec2 from, vec2 to, float radius) {
    float least = 0.25 * radius;
    float fromSq = dot(from, from);
    float toSq = dot(to, to);
    float along = dot(from, to);
    // A cosine below a half, by the squares
    return fromSq > least * least && toSq > least * least && (along < 0.0 || along * along < 0.25 * fromSq * toSq);
  }
`.replace('HALF_SAMPLE', (0.5 / SHADOW_SAMPLES).toFixed(8))
  .replace('RAY_LAST', `${RAY_IMAGE_SIDE - 1}.0`)
  .replace('RAY_SIDE', `${RAY_IMAGE_SIDE}.0`)
  .replace(/SHADOW_RADII/g, SHADOW_RADII.toFixed(8))
