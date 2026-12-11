import { SHADOW_SAMPLES } from './kerr_shadow'
import { CLOSEST_CAMERA } from './lens_trace'
import { RAY_IMAGE_SIDE } from './ray_image'
import { SHADOW_RADII } from './units'

// In 3D what lies nearer the camera than the nearer black hole is drawn where it is, over the holes, and
// what lies far behind it is seen through the lens. Between the two the share seen through the lens grows
// with the depth behind the hole as a thin lens's bend does, d / (D + d) of the sky's for light from d
// behind a lens D from the camera, scaled to be whole at Front Depth and raised to Front Curve: the share of
// a thing "away" from the camera, with the hole "plane" from it and that depth behind the plane, all in one
// measure. 0 depth is a hard plane. Whatever lies behind the hole and is seen within a shadow ("main" and
// "second": the centre on the screen, where "at" is measured, and the radius; 0 for no hole), a spinning
// hole's outline for the main one, is the lens's whole, which the shadow covers.
// Ray Image: matter near a hole is seen where the hole's rays show it, its primary image and its second, and
// that is nowhere the lens's layer can draw it (the lens reads that layer as sky infinitely far behind). So
// matter at any distance from a hole is drawn in front whole, each end of a stroke moved along the line on
// the picture from the hole's centre through its straight projection to where the hole's rays show it
// (ray_image.ts): the far side of a disc lifted over the shadow, what stands beside the hole pushed half a
// Schwarzschild radius out, what stands in front left where it is, what stands far behind on the Einstein
// ring; and a particle's second image, on the far side of the centre. The field's step and the line
// shaders read this one text
export const BEHIND_GLSL = `  uniform sampler2D u_behindShape;  // a spinning main hole's shadow (kerr_shadow.ts): its radius all the way round, in round-shadow radii
  uniform sampler2D u_rayImage;     // what a hole's rays add to a point's straight projection, as a multiple of the weak field's, and its second image's b, as a multiple of sqrt(b2w^2 + b_c^2) (ray_image.ts): rows of sqrt(r_s / r) from 0 to 1, each of the angle round the hole from the camera's way, 0 to pi

  // The angle, 0 to pi, whose sine and cosine are "sine" and "cosine" times one length, "sine" never below 0:
  // the arctangent by arithmetic alone. A card's own atan of two arguments is a polynomial its compiler writes
  // out, good to 0.000012 of a radian and to 0.00013 of a small angle (Direct3D, read off the RTX 3070 on
  // 11.12.2026): the pair's rate read through it stood that far from the law's (pairTurned of step_pair.ts),
  // and the light of an image of a point 10 000 r_s off, a difference of two such angles, 1.4% (imageShift).
  // The lesser of the two over the greater is a tangent of 1 at most; past tan(pi / 8) it is taken as the
  // tangent of what the angle is past pi / 4, so the arctangent's series is summed below 0.4143, where its
  // nine terms leave out under 3e-9. The turns are pi / 4, pi / 2 and pi
  float angleOf (float sine, float cosine) {
    float along = abs(cosine);
    float greater = max(sine, along);
    if (greater <= 0.0) return 0.0;
    float t = min(sine, along) / greater;
    float from = 0.0;
    if (t > 0.41421356) {
      t = (t - 1.0) / (t + 1.0);
      from = 0.78539816;
    }
    float sq = t * t;
    float angle = from + t * (1.0 - sq * (1.0 / 3.0 - sq * (1.0 / 5.0 - sq * (1.0 / 7.0 - sq * (1.0 / 9.0 - sq * (1.0 / 11.0 -
      sq * (1.0 / 13.0 - sq * (1.0 / 15.0 - sq / 17.0))))))));
    if (sine > along) angle = 1.5707963 - angle;
    return cosine < 0.0 ? 3.1415927 - angle : angle;
  }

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
  // from the hole whose direction from it stands at the angle of this sine and cosine from the camera's way,
  // K / (2 (b0 + sqrt(b0^2 + K))) with b0 = far sine and K = 2 far (1 - cosine)^2: the thin lens straight
  // behind the hole, half a radius beside it, nothing in front; and where it shows the point's second image,
  // on the far side of the hole's centre (the thin lens's two images stand b0 apart)
  float weakAdds (float far, float sine, float cosine) {
    float straight = far * sine;
    // 1 - cosine, which in front of the hole is the small difference of two near numbers
    float turn = cosine > 0.0 ? sine * sine / (1.0 + cosine) : 1.0 - cosine;
    float lens = 2.0 * far * turn * turn;
    return lens / max(2.0 * (straight + sqrt(straight * straight + lens)), 0.000001);
  }

  // The impact parameter of the ray from a far camera that sweeps "sweep" round the hole, 0 to 2 pi, to a
  // point "far" from it: within half a turn the primary image's, the table's first number a multiple of the
  // weak field's; past it the ray that goes the other way round, the second image's, the table's second
  // number a multiple of sqrt(b2w^2 + b_c^2) (b2w the weak field's second image) at the point's own angle,
  // 2 pi less the sweep. Past a whole turn the ray winds closer round the photon sphere, b - b_c falling as
  // e^-sweep (Darwin's strong deflection, b / b_c - 1 = 216 (7 - 4 sqrt 3) e^-(deflection + pi))
  float sweptImpact (float far, float sweep) {
    bool other = sweep > 3.14159265;
    float angle = clamp(other ? 6.2831853 - sweep : sweep, 0.0, 3.14159265);
    float sine = sin(angle);
    float weak = weakAdds(far, sine, cos(angle));
    vec2 multiples = texture(u_rayImage, (vec2(angle / 3.14159265, inversesqrt(far)) * RAY_LAST + 0.5) / RAY_SIDE).rg;
    if (!other) return far * sine + multiples.x * weak;
    float b = multiples.y * sqrt(weak * weak + SHADOW_RADII * SHADOW_RADII);
    return sweep > 6.2831853 ? SHADOW_RADII + (b - SHADOW_RADII) * exp(6.2831853 - sweep) : b;
  }

  // How far round a hole a ray of the impact parameter b sweeps from a camera "camera" from the hole, on its
  // way out, to where it leaves for ever: the integral of du / sqrt(1 / b^2 - u^2 + u^3) from 0 to 1 / camera,
  // written with u = sin(t) / b as the integral of dt / sqrt(1 + b^2 u^3 / cos^2 t) from 0 to asin(b /
  // camera), which is smooth to its end even where the camera stands at the ray's nearest point, and taken
  // at Gauss-Legendre's four points: within 0.0019 radians of the sum from 12 r_s out, which holds the
  // laws of scripts/laws/rays.mjs (six, 0.00017, cost the step as much).
  // asin(b / camera) alone, the line's, put a point beside a camera 12 r_s off 13% from where its rays show it
  float cameraLeg (float b, float camera) {
    float middle = 0.5 * asin(min(b / camera, 1.0));
    vec4 t = middle * (1.0 + vec4(-0.8611363116, -0.3399810436, 0.3399810436, 0.8611363116));
    vec4 u = sin(t) / b;
    vec4 c = cos(t);
    vec4 f = inversesqrt(1.0 + b * b * u * u * u / max(c * c, vec4(0.000001)));
    return middle * dot(f, vec4(0.3478548451, 0.6521451549, 0.6521451549, 0.3478548451));
  }

  // The impact parameter of the image of a point "far" from a hole whose ray sweeps "sweep" round it from a
  // camera "camera" from the hole: psi, the point's angle round the hole from the camera's way, for its
  // primary image, 2 pi - psi the other way round for its second. Past the camera the ray sweeps
  // cameraLeg(b) more before it leaves for ever, so it is the far camera's ray of the two sweeps together,
  // b = sweptImpact(far, sweep + cameraLeg(b)), which a secant solves from "start", the thin lens's b of
  // that image (imageShift): six steps hold every point of a frame, from 1.8 r_s to 10 000 and a camera 12
  // r_s or 29 r_s off, where the rays followed directly show it, and its light; five left the light of a
  // point 10 000 r_s out 6% off (scripts/laws/rays.mjs). A "seed" above 0, the b of a place beside it
  // already solved, needs four
  float imageImpact (float far, float sweep, float camera, float seed, float start) {
    float a = 0.0;
    float missA = 0.0;
    float b = seed > 0.0 ? seed : start;
    // A count the compiler is not told, and the first miss taken in the loop too, so it writes the sweep
    // and the table's read out once: written twice, they cost the step 0.5 ns a particle at 200 000 (RTX)
    int steps = seed > 0.0 ? 5 : 7;
    for (int i = 0; i < steps; i++) {
      float miss = sweptImpact(far, sweep + cameraLeg(b, camera)) - b;
      float next = i == 0 ? b + miss : abs(miss - missA) > 0.000001 * b ? b - miss * (b - a) / (miss - missA) : b;
      a = b;
      missA = miss;
      b = next;
    }
    return b;
  }

  // Where a static camera "camera" from a hole sees a ray of the impact parameter b: tan of its angle from
  // the hole's direction, sin = b sqrt(1 - r_s / D) / D, as the lens draws the shadow (shadowSeen in
  // lens_trace.ts)
  float seenTan (float b, float camera) {
    float sine = min(b * sqrt(1.0 - 1.0 / camera) / camera, 0.999);
    return sine * inversesqrt(1.0 - sine * sine);
  }

  // From a hole's centre to a point seen at "at" on the picture, "away" from the camera, in the measure of
  // "away" (hole: its centre on the picture, its shadow's radius there, its distance from the camera; eye:
  // the vanishing point on the picture and the focal length there). w is the shadow's radius in that measure
  vec4 fromHole (vec2 at, float away, vec4 hole, vec3 eye) {
    vec3 point = vec3((at - eye.xy) * (away / eye.z), away);
    vec3 centre = vec3((hole.xy - eye.xy) * (hole.w / eye.z), hole.w);
    return vec4(point - centre, hole.z * hole.w / eye.z);
  }

  // How far a hole's rays move a point of the picture to one of its images, in the picture's own pixels.
  // The primary image stands outward along the line from the hole's centre through the point, by the tan of
  // its ray's angle at the camera less the straight line's, over the focal length; so what stands in front
  // of the hole stays where it is, and far from it the move is the weak lens's. The second ("other") stands
  // on the far side of the centre, where the camera sees its ray: the shadow's edge, the ray of b_c, is where
  // the lens draws it. A spinning hole's outline toward the image stretches both
  // "seed" is the b of a place beside it already solved (0: none), and comes back this image's
  vec2 imageShift (vec2 at, float away, vec4 hole, vec3 eye, vec2 spin, bool other, inout float seed) {
    vec4 from = fromHole(at, away, hole, eye);
    vec3 point = vec3((at - eye.xy) * (away / eye.z), away);
    vec3 centre = point - from.xyz;
    float unit = from.w / SHADOW_RADII;
    // No nearer than the horizon, where the table ends, and the camera no nearer than the lens holds it
    float far = max(length(from.xyz) / unit, 1.0);
    float apart = length(centre);
    float camera = max(apart / unit, CLOSEST_CAMERA);
    float psi = angleOf(length(cross(from.xyz, centre)), -dot(from.xyz, centre));
    // The thin lens's two images of the point, from its straight line's b and its depth behind the hole's
    // plane: where the secant starts
    float straight = camera * length(cross(point, centre)) / (length(point) * apart);
    float behind = -far * cos(psi);
    float ring = behind > 0.0 ? 2.0 * behind * camera / (camera + behind) : 0.0;
    float root = sqrt(straight * straight + 4.0 * ring);
    float start = other ? max(0.5 * (root - straight), SHADOW_RADII) : 0.5 * (straight + root);
    float b = imageImpact(far, other ? 6.2831853 - psi : psi, camera, seed, start);
    seed = b;
    vec2 across = at - hole.xy;
    float offset = length(across);
    vec2 outward = offset > 0.0001 ? across / offset : vec2(1.0, 0.0);
    if (other) return -outward * (shadowToward(-outward, eye.z, spin) * seenTan(b, camera)) - across;
    return outward * (shadowToward(outward, eye.z, spin) * (seenTan(b, camera) - seenTan(straight, camera)));
  }

  // The primary image's move
  vec2 rayShift (vec2 at, float away, vec4 hole, vec3 eye, vec2 spin) {
    float seed = 0.0;
    return imageShift(at, away, hole, eye, spin, false, seed);
  }

  // The step outward on the picture, in a hole's shadow radii, by which an image's stretch along the line
  // from the centre is taken (imageGain): against rays followed directly the light is right to 0.7% of the
  // point's from 1.8 r_s out (scripts/laws/rays.mjs), where a step of a fiftieth falls within a row of the
  // table
  const float IMAGE_NUDGE = 0.05;

  // The light a hole's image of a point "across" from the hole's centre on the picture carries, as a multiple
  // of the point's own: the image's area over the area the point would cover unbent, since light keeps its
  // brightness along a ray (I / nu^3, the shift aside): its stretch across the line from the centre, b / b0,
  // times its stretch along it, db / db0, from "moved", the image's move of the point (imageShift), and
  // "movedBeyond", its move of the point "nudge" farther out along that line. A particle is no point but a
  // disc, twice "least" in radius on the picture: straight behind the hole a point's images would carry light
  // without end, a disc's two carry 2 b / radius of it (the mean of a point's over the disc), which b0 taken
  // no nearer the centre than "least" gives, each image half of it
  float imageGain (vec2 across, vec2 moved, vec2 movedBeyond, float nudge, float least) {
    float offset = length(across);
    vec2 outward = offset > 0.0001 ? across / offset : vec2(1.0, 0.0);
    float seen = length(across + moved);
    float seenBeyond = length(across + outward * nudge + movedBeyond);
    return seen / max(offset, least) * abs(seenBeyond - seen) / nudge;
  }

  // The hole whose image a point seen at "at", "away" from the camera, is (0 the main hole, 1 the second):
  // the one it stands nearer in that hole's own radii
  int imagedBy (vec2 at, float away, vec4 main, vec4 second, vec3 eye) {
    if (second.z <= 0.0) return 0;
    vec4 fromMain = fromHole(at, away, main, eye);
    vec4 fromSecond = fromHole(at, away, second, eye);
    return dot(fromSecond.xyz, fromSecond.xyz) * fromMain.w * fromMain.w < dot(fromMain.xyz, fromMain.xyz) * fromSecond.w * fromSecond.w ? 1 : 0;
  }

  // The share of an end that is Ray Image's, drawn in front whatever its depth: Ray Image's own ("image")
  // wherever there is a hole, since every hole's rays show everything at any distance
  float rayNear (vec4 main, vec4 second, float image) {
    return main.z > 0.0 || second.z > 0.0 ? image : 0.0;
  }

  // Ray Image for an end seen at "at", "away" from the camera: the way the holes' rays move it to its primary
  // image on the picture, and in z the share of it that is the image's (rayNear, of Ray Image's "image").
  // Each hole moves it, each in its own Schwarzschild radius: the table has no far edge. The field's step
  // finds its moves in one loop of its own (stroke)
  vec3 rayMove (vec2 at, float away, vec4 main, vec4 second, vec3 eye, float image, vec2 spin) {
    float near = rayNear(main, second, image);
    if (near <= 0.0) return vec3(0.0);
    vec2 moved = vec2(0.0);
    int holes = second.z > 0.0 ? 2 : 1;
    for (int i = 0; i < holes; i++) {
      vec4 hole = i == 0 ? main : second;
      if (hole.z > 0.0) moved += rayShift(at, away, hole, eye, i == 0 ? spin : vec2(0.0));
    }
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
  .replace(/RAY_LAST/g, `${RAY_IMAGE_SIDE - 1}.0`)
  .replace(/RAY_SIDE/g, `${RAY_IMAGE_SIDE}.0`)
  .replace(/CLOSEST_CAMERA/g, CLOSEST_CAMERA.toFixed(1))
  .replace(/SHADOW_RADII/g, SHADOW_RADII.toFixed(8))
