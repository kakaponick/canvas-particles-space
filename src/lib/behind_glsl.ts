import { SHADOW_SAMPLES } from './kerr_shadow'
import { CLOSEST_CAMERA } from './lens_trace'
import { RAY_IMAGE_ROWS, RAY_IMAGE_SIDE } from './ray_image'
import { LEAST_CLIMB, SHADOW_RADII } from './units'

// The sweep of a ray past a camera near a hole, to where it leaves for ever: the step's and the line shaders'
// (BEHIND_GLSL below), and a neutron star's face's (NEUTRON_GLSL of composite_bodies.ts), one text
export const CAMERA_LEG_GLSL = `  // How far round a hole a ray of the impact parameter b sweeps from a camera "camera" from the hole, on its
  // way out, to where it leaves for ever: the integral of du / sqrt(1 / b^2 - u^2 + u^3) from 0 to 1 / camera,
  // written with u = sin(t) / beta, beta = b sqrt(1 - 1 / camera) (legTime of light_time.ts), as the integral
  // of dt / (g sqrt(1 - 1 / camera)), g = sqrt(1 - b^2 u^2 (1 / camera - u) / cos^2 t), from 0 to asin(beta /
  // camera): every ray through the camera has beta / camera at most 1, its nearest point there, and g is 1 at
  // the end, so the sum is smooth to its end even there. Taken at Gauss-Legendre's four points: within 6e-6
  // radians of the sum taken finely for every ray a 1920-wide frame shows from a camera 2 r_s off, 1.1e-5 from
  // 28.9 r_s within 0.95 of the largest b, 4e-4 at 0.999 of it from 12 r_s (six points cost the step as much).
  // F44 found u = sin(t) / b, whose end asin(b / camera) has no ray of b past the camera's distance, which a
  // camera nearer than 2.31 r_s shows in a 1920 x 1080 frame's corners: from 2 r_s a point there was drawn up to
  // 134 px from where its rays show it, the sweep cut short by up to 0.9 radians (13.12.2026, F40's landing).
  // asin(b / camera) alone, the line's, put a point beside a camera 12 r_s off 13% from where its rays show it
  float cameraLeg (float b, float camera) {
    float rise = sqrt(max(1.0 - 1.0 / camera, 0.000001));
    // The ray through the hole's middle sweeps nothing, and its u is 0 / 0: b is held off 0, as legTime holds it
    float beta = max(b, 0.000001) * rise;
    float middle = 0.5 * asin(min(beta / camera, 1.0));
    vec4 t = middle * (1.0 + vec4(-0.8611363116, -0.3399810436, 0.3399810436, 0.8611363116));
    vec4 u = sin(t) / beta;
    vec4 c = cos(t);
    vec4 f = inversesqrt(max(1.0 - b * b * u * u * (1.0 / camera - u) / max(c * c, vec4(0.000001)), vec4(0.000001)));
    return middle * dot(f, vec4(0.3478548451, 0.6521451549, 0.6521451549, 0.3478548451)) / rise;
  }`

// What lies nearer the camera than the nearer black hole is drawn where it is, over the holes, and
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
// The arctangent by arithmetic, which the matter's program of the field's step reads with no picture (step_pair.ts)
export const ANGLE_GLSL = `  // The angle, 0 to pi, whose sine and cosine are "sine" and "cosine" times one length, "sine" never below 0:
  // the arctangent by arithmetic alone. A card's own atan of two arguments is a polynomial its compiler writes
  // out, good to 0.000012 of a radian and to 0.00013 of a small angle (Direct3D, read off the RTX 3070 on
  // 11.12.2026): the pair's rate read through it stood that far from the law's (pairTurned of step_pair.ts),
  // and the light of an image of a point 10 000 r_s off, then a difference of two such angles, 1.4% (imageShift).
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

`

export const BEHIND_GLSL = `  uniform sampler2D u_behindShape;  // a spinning main hole's shadow (kerr_shadow.ts): its radius all the way round, in round-shadow radii
  uniform sampler2D u_rayImage;     // what a hole's rays add to a point's straight projection, as a multiple of the weak field's, and under it its second image's b, as a multiple of sqrt(b2w^2 + b_c^2), each with its two slopes (ray_image.ts): two blocks of rows of sqrt(r_s / r) from 0 to 1, each of the angle round the hole from the camera's way, 0 to pi
  // The camera that moves with the growth round a lone still hole (F41 of docs/physics_plan.md), which the field's
  // step sets from its numbers (s_lensMass, s_lensGrowth) before it solves an image, and the line shaders from theirs
  // (u_sideLens, pieceImage of line_shaders.ts): the hole's mass over the one its shadow on the picture gives (its r_s, worked out
  // from the shadow, comovingCamera of lens_trace.ts) and its growth H r_s / c, 0 for the static camera
  float imageMass = 1.0;
  float imageGrowth = 0.0;
  // 1 where two holes are seen (sent as the two above are): the camera's own space is then counted in every image. A camera
  // at rest beside a hole sees every way a little nearer the hole's than straight lines have it, as the composite's ray
  // round both holes does (pair_rays_glsl.ts), so what is moved without it, a hole and its matter by the other's rays, stood
  // up to 14 px from the shadow. Round a lone hole the straight line is measured by the same camera, and none is counted
  float imagePaired = 0.0;

${ANGLE_GLSL}  // How far a shadow of "radius" reaches toward "from" on the picture: round while "spin.x" is 0, else the
  // outline of a spinning hole whose axis is turned "spin.y" on the picture, read in the row "spin.x" of the
  // outlines' texture. It holds two rows, the main hole's and under it the second's, read between its texels at
  // the middle of each, 0.25 and 0.75 (OUTLINE_ROWS of lens_trace.ts; the composite's rows, shadowEdgeOf of
  // composite_bodies.ts). Read at 0.5 it was the mean of the two (fixed 15.12.2026); and the second hole was read
  // round, so a spinning second hole's images and the band behind it were laid off the outline the composite
  // draws (16.12.2026)
  float shadowToward (vec2 from, float radius, vec2 spin) {
    if (spin.x <= 0.0) return radius;
    float around = (atan(-from.y, from.x) - spin.y) / 6.2831853;
    return radius * texture(u_behindShape, vec2(around + HALF_SAMPLE, spin.x)).r;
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
  // lets go, Front Curve. spin: each hole's outline as shadowToward reads it, the main hole's (xy) and the
  // second's (zw): the row of the outlines' texture while it spins (0 round) and its axis's turn on the picture.
  // Behind both holes it is all the lens's. What stands behind the nearer hole and before the farther is the
  // nearer one's alone to bend, which the layer behind cannot draw (it is read through both lenses): it goes
  // there only where the nearer hole's lens reaches it on the picture, and is drawn in front elsewhere,
  // so the matter round the farther hole is not bent by its own hole's lens
  float behindShare (float away, vec2 at, vec4 main, vec4 second, vec4 band, vec4 spin) {
    float rawOne = main.z > 0.0 ? lensShare(away - main.w, main.w, band.x, band.w) : 0.0;
    float one = rawOne > 0.0 && rawOne < 1.0 ? max(rawOne, shadowed(at, main, spin.xy)) : rawOne;
    if (second.z <= 0.0) return one;
    // (the main hole behind the camera)
    if (main.z <= 0.0) main = second;
    float rawTwo = lensShare(away - second.w, second.w, band.x, band.w);
    float two = rawTwo > 0.0 && rawTwo < 1.0 ? max(rawTwo, shadowed(at, second, spin.zw)) : rawTwo;
    vec4 nearer = main.w <= second.w ? main : second;
    float reached = 1.0 - smoothstep(band.y, band.z * band.y, length(at - nearer.xy) / nearer.z);
    return max(min(one, two), max(one, two) * reached);
  }

  // The stretch of a stroke laid on the sheet that a hole hides, shares of the way from its one end "from" to its other
  // "to" (y below x: none of it): what lies behind the hole ("away" from the camera past the hole's own distance, in
  // the measure of hole.w) and is seen within its shadow, a spinning one's outline ("spin" as shadowToward reads it),
  // or within a surface seen "body" of the shadow's radii out. The sheet is a diagram drawn over the picture, so what
  // rides it is drawn over the holes where it is nearer than they are and hidden by them where it is not, as the
  // sheet's own lines are (gridFragmentShaderSource).
  // A simplification, the operator's yes under the standing word of 09.12.2026, taken 23.12.2026: behind two holes a
  // stroke is hidden from the first place either hides to the last (stroke in step_stroke.ts joins the two stretches).
  // What it leaves out: the bit of the stroke seen between the two shadows, with its light. Where it stops holding:
  // where one frame's stroke reaches behind both, so is longer than the gap between their outlines on the picture (the
  // pair close, or one hole seen past the other's edge); the bit lost is no longer than the gap. What nature's law
  // would cost: a third stroke a particle, its draw of the whole field some 6 us a frame at 22 000 particles, an
  // estimate from the second strokes' (the stamp 27.1 us with them, 21.0 without: RTX 3070, 1080p), and seven floats
  // more a record, unmeasured
  vec2 hiddenWithin (vec2 from, vec2 to, vec2 away, vec4 hole, vec2 spin, float body) {
    vec2 none = vec2(1.0, 0.0);
    if (hole.z <= 0.0 || max(away.x, away.y) <= hole.w) return none;
    vec2 first = from - hole.xy;
    vec2 path = to - from;
    float len2 = max(dot(path, path), 0.000001);
    float middle = -dot(first, path) / len2;
    vec2 nearest = first + path * clamp(middle, 0.0, 1.0);
    float radius = max(shadowToward(nearest, hole.z, spin), hole.z * body);
    float beside = first.x * path.y - first.y * path.x;
    float open = radius * radius - (dot(path, path) > 0.000001 ? beside * beside / len2 : dot(first, first));
    if (open <= 0.0) return none;
    vec2 span = clamp(middle + vec2(-1.0, 1.0) * sqrt(open / len2), 0.0, 1.0);
    // The part of a stroke that crosses the hole's distance nearer than the hole is in front of it
    if (away.x < hole.w) span.x = max(span.x, (hole.w - away.x) / (away.y - away.x));
    if (away.y < hole.w) span.y = min(span.y, (hole.w - away.x) / (away.y - away.x));
    return span;
  }

  // ---- Ray Image: where a hole's rays show what stands near it (ray_image.ts holds the law) ----
  // Lengths are in Schwarzschild radii. What the weak field adds to the straight projection of a point "far"
  // from the hole whose direction from it stands at the angle of this sine and cosine from the camera's way,
  // K / (2 (b0 + sqrt(b0^2 + K))) with b0 = far sine and K = 2 far (1 - cosine)^2: the thin lens straight
  // behind the hole, half a radius beside it, nothing in front; and where it shows the point's second image,
  // on the far side of the hole's centre (the thin lens's two images stand b0 apart). weakDelta of ray_image.ts is its
  // twin, held by the mirror row weakAdds
  float weakAdds (float far, float sine, float cosine) {
    float straight = far * sine;
    // 1 - cosine, which in front of the hole is the small difference of two near numbers
    float turn = cosine > 0.0 ? sine * sine / (1.0 + cosine) : 1.0 - cosine;
    float lens = 2.0 * far * turn * turn;
    return lens / max(2.0 * (straight + sqrt(straight * straight + lens)), 0.000001);
  }

  // Where Ray Image's table holds a point "far" from the hole, at "angle" round it from the camera's way: a
  // block's rows are 1 / sqrt(far) from 0 to 1, the primary image's block and under it the second's
  // ("other"); a read between a block's points never reaches the other block
  vec2 rayTexel (float far, float angle, bool other) {
    return vec2((angle / 3.14159265 * RAY_LAST + 0.5) / RAY_SIDE, (inversesqrt(far) * RAY_LAST + (other ? RAY_SIDE + 0.5 : 0.5)) / RAY_ROWS);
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
    float multiple = texture(u_rayImage, rayTexel(far, angle, other)).r;
    if (!other) return far * sine + multiple * weak;
    float b = multiple * sqrt(weak * weak + SHADOW_RADII * SHADOW_RADII);
    return sweep > 6.2831853 ? SHADOW_RADII + (b - SHADOW_RADII) * exp(6.2831853 - sweep) : b;
  }

  // The slopes of sweptImpact, by "far" (x) and by the sweep (y), where the image's stretch at the point
  // itself comes from (imageShift): the closed form's own slopes with the table's multiple, and the
  // multiple's slopes times the closed form, which the table holds beside it (rayMultiple in ray_image.ts):
  // along the row, by the angle over pi, and down the rows, by 1 / sqrt(far). The weak field's adding w is
  // (root - straight) / 2 with root = sqrt(straight^2 + lens), so its slope by far is (turn^2 - 2 sine w) /
  // (2 root) and by the angle far (turn sine - cosine w) / root
  vec2 sweptSlopes (float far, float sweep) {
    bool other = sweep > 3.14159265;
    float angle = clamp(other ? 6.2831853 - sweep : sweep, 0.0, 3.14159265);
    float sine = sin(angle);
    float cosine = cos(angle);
    float straight = far * sine;
    float turn = cosine > 0.0 ? sine * sine / (1.0 + cosine) : 1.0 - cosine;
    float lens = 2.0 * far * turn * turn;
    float root = sqrt(straight * straight + lens);
    float weak = lens / max(2.0 * (straight + root), 0.000001);
    float weakFar = (turn * turn - 2.0 * sine * weak) / max(2.0 * root, 0.000001);
    float weakTurn = far * (turn * sine - cosine * weak) / max(root, 0.000001);
    vec3 held = texture(u_rayImage, rayTexel(far, angle, other)).rgb;
    float rowFar = -0.5 * inversesqrt(far) / far;
    if (!other) return vec2(sine + held.x * weakFar + held.z * rowFar * weak, far * cosine + held.x * weakTurn + held.y * weak / 3.14159265);
    // The second image's closed form, sqrt(w^2 + b_c^2), whose angle falls as the sweep grows
    float both = sqrt(weak * weak + SHADOW_RADII * SHADOW_RADII);
    vec2 slopes = vec2(held.x * weak * weakFar / both + held.z * rowFar * both, -held.x * weak * weakTurn / both - held.y * both / 3.14159265);
    if (sweep <= 6.2831853) return slopes;
    // Past a whole turn b - b_c falls as e^-sweep from the ray of the whole turn, straight in front
    float wound = exp(6.2831853 - sweep);
    return vec2(slopes.x, SHADOW_RADII - held.x * both) * wound;
  }

${CAMERA_LEG_GLSL}

  // cameraLeg (x) with its slope by b, the camera held (y): at t held, b u is held, so the integrand's own slope
  // is f^3 b u^3 / (2 sqrt(1 - 1 / camera) cos^2 t), f = 1 / g, summed at the same four points, and the sum's
  // end moves out with b, where the integrand is 1 / sqrt(1 - 1 / camera): 1 / sqrt(camera^2 - b^2 (1 - 1 /
  // camera)); within 0.0001% of the slope of the sum taken finely, at every image of the laws
  vec2 cameraLegSlope (float b, float camera) {
    float rise = sqrt(max(1.0 - 1.0 / camera, 0.000001));
    float beta = b * rise;
    float middle = 0.5 * asin(min(beta / camera, 1.0));
    vec4 t = middle * (1.0 + vec4(-0.8611363116, -0.3399810436, 0.3399810436, 0.8611363116));
    vec4 u = sin(t) / beta;
    vec4 c = cos(t);
    vec4 cc = max(c * c, vec4(0.000001));
    vec4 f = inversesqrt(max(1.0 - b * b * u * u * (1.0 / camera - u) / cc, vec4(0.000001)));
    vec4 weights = vec4(0.3478548451, 0.6521451549, 0.6521451549, 0.3478548451);
    float sine = min(beta / camera, 0.999);
    return vec2(middle * dot(f, weights) / rise, 0.5 * middle * dot(f * f * f * b * u * u * u / cc, weights) / rise + inversesqrt(1.0 - sine * sine) / camera);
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

  // seenTan's slope by b
  float seenTanSlope (float b, float camera) {
    float scale = sqrt(1.0 - 1.0 / camera) / camera;
    float sine = min(b * scale, 0.999);
    float root = inversesqrt(1.0 - sine * sine);
    return scale * root * root * root;
  }

  // Where the camera that moves with the growth (imageGrowth not 0, below 0 in a shrinking space, the same law with
  // the observer moving in; comovingSeen in lens_trace.ts) sees the ray of
  // the impact parameter b that a static camera "camera" from the hole sees at sin = b sqrt(1 - r_s / D) / D: the
  // tan of its angle from the hole's direction and that tan's slope by b. The path is the same, Schwarzschild's of
  // b (Islam 1983), and its direction is carried as the comoving observer's motion, H D / c out from the hole,
  // carries it: stretch = g D cos + sqrt(s^2 - (g D sin)^2), sin' = stretch sin / s, cos' = (stretch cos - g D) / s.
  // A ray no ray of that camera has (past asin(s / (g D)) of the hole, once the camera stands past the growth's
  // horizon) carries none of its light, g b at or past 1: put off the picture, 10 000 focal lengths out, as is one it
  // sees a quarter turn or more from the hole. The field's step takes each image's place where the place stood when
  // its light left by McVittie's clock (mcVittieTime of light_time.ts, pastPlace of step_retarded.ts), and a place
  // past that cone back along its comoving line to where its light leaves within it (F41, 13.12.2026)
  vec2 comovingTan (float b, float camera) {
    float s = sqrt(1.0 - 1.0 / camera);
    float scale = s / camera;
    float sine = min(b * scale, 0.999);
    float cosine = sqrt(1.0 - sine * sine);
    float away = imageGrowth * camera;
    float root = s * s - away * away * sine * sine;
    if (root <= 0.0) return vec2(10000.0, 0.0);
    float rooted = sqrt(root);
    float stretch = away * cosine + rooted;
    float across = stretch * sine;
    float along = stretch * cosine - away;
    if (along <= 0.0001 * across) return vec2(10000.0, 0.0);
    // Each by the static sine, then by b
    float stretchSlope = -away * sine / cosine - away * away * sine / rooted;
    float acrossSlope = stretchSlope * sine + stretch;
    float alongSlope = stretchSlope * cosine - stretch * sine / cosine;
    return vec2(across / along, scale * (acrossSlope * along - across * alongSlope) / (along * along));
  }

  // From a hole's centre to a point seen at "at" on the picture, "away" from the camera, in the measure of
  // "away" (hole: its centre on the picture, its shadow's radius there, its distance from the camera; eye:
  // the vanishing point on the picture and the focal length there). w is the shadow's radius in that measure.
  // A point behind the camera, "away" below 0, is read back from the picture's point opposite it all the same
  vec4 fromHole (vec2 at, float away, vec4 hole, vec3 eye) {
    vec3 point = vec3((at - eye.xy) * (away / eye.z), away);
    vec3 centre = vec3((hole.xy - eye.xy) * (hole.w / eye.z), hole.w);
    return vec4(point - centre, hole.z * hole.w / eye.z);
  }

  // A hole off the middle of the picture. The camera, the hole and a place stand in one plane, which meets the picture
  // in the line through the two, so each image of the place stands on that line; how far from the centre is measured
  // as the composite measures the hole's shadow (seenFromHole of composite_lens.ts), on the plane square to the hole's
  // direction, F tan of the angle from it. Along the unit way "outward" of the picture a place p pixels from the
  // centre stands q = p y / (1 + p x) there and q pixels there p = q / (y - q x) on the picture, x and y this
  // function's: x = s / L^2 and y = F sqrt(F^2 + c^2) / L^2, s and c the parts of the hole's way from the vanishing
  // point along "outward" and across it, L^2 = F^2 + s^2 + c^2. Straight ahead x is 0 and y 1
  vec2 pictureLine (vec2 outward, vec4 hole, vec3 eye) {
    vec2 off = hole.xy - eye.xy;
    float beside = off.x * outward.y - off.y * outward.x;
    return vec2(dot(off, outward), eye.z * sqrt(eye.z * eye.z + beside * beside)) / (eye.z * eye.z + dot(off, off));
  }

  // A way of the picture from a hole's centre as that plane has it, right and down square to the hole's direction
  // (holeFrame of camera_pose.ts), where a spinning hole's outline is counted
  vec2 planeWay (vec2 way, vec4 hole, vec3 eye) {
    vec2 off = hole.xy - eye.xy;
    float across = eye.z * eye.z + off.y * off.y;
    return vec2(way.x * across - way.y * off.x * off.y, way.y * eye.z * sqrt(across + off.x * off.x));
  }

  // The place of the picture q pixels along that plane from the centre, by pictureLine's "line" of its way: a ray no
  // picture holds, a quarter turn and more from the camera's axis, 10 000 times as far out as straight ahead
  float onPicture (float q, vec2 line) {
    return q / max(line.y - q * line.x, 0.0001 * line.y);
  }

  // How far along the way "to" from the centre the ring runs on that stands "along" the way "from": the same tan from the
  // hole's direction, as the lines' sectors turn an image round its hole
  float roundTo (float along, vec2 from, vec2 to, vec4 hole, vec3 eye) {
    vec2 line = pictureLine(from, hole, eye);
    return onPicture(along * line.y / max(1.0 + along * line.x, 0.0001), pictureLine(to, hole, eye));
  }

  // How far a hole's rays move a point of the picture to one of its images, in the picture's own pixels.
  // The primary image stands outward along the line from the hole's centre through the point, by the tan of
  // its ray's angle at the camera less the straight line's (as the same camera has it round a lone hole, as it is round
  // two: imagePaired), over the focal length, on the plane square to the hole's
  // direction (pictureLine); so what stands in front
  // of the hole stays where it is, and far from it the move is the weak lens's. The second ("other") stands
  // on the far side of the centre, where the camera sees its ray: the shadow's edge, the ray of b_c, is where
  // the lens draws it. A spinning hole's outline toward the image stretches both ("spin", shadowToward's of this
  // hole: the main hole's row or the second's).
  // "seed" is the b of a place beside it already solved (0: none), and comes back this image's.
  // With "stretched", "stretch" comes back the image's stretch along that line at the point itself: how far
  // the image moves along it for a step of the point outward along it, at its depth, below 0 for the second
  // image, which moves the other way. It is the slope of the solve, not a second solve a step away: the
  // step moves the point's distance from the hole and its angle round it, b = sweptImpact(far, sweep +
  // cameraLeg(b)) moves by sweptSlopes of those over 1 less the sweep's slope times the leg's, and the
  // image by seenTan's slope of that (the primary's less the straight line's own, which the scene draws).
  // "leaving" comes back the way the image's light leaves the point, a unit direction in the camera's frame
  // (the picture's x and y and the depth): with "stretched" the image's own ray's, as the observer at rest
  // there sees it, else the straight line's to the camera. The ray of b stands at the angle from the radius
  // whose sine is b sqrt(1 - r_s / r) / r (rayLeave in ray_image.ts), outward where b grows with the sweep,
  // which is before the ray's nearest point, and inward past it; it turns round the hole toward the camera for
  // the primary image, the way it sweeps, and away from it for the second
  vec2 imageShift (vec2 at, float away, vec4 hole, vec3 eye, vec2 spin, bool other, inout float seed, bool stretched, out float stretch, out vec3 leaving) {
    vec4 from = fromHole(at, away, hole, eye);
    vec3 point = vec3((at - eye.xy) * (away / eye.z), away);
    vec3 centre = point - from.xyz;
    // In r_s of the hole's own mass: the lighter one the camera that moves with the growth works out (imageMass)
    float unit = from.w * imageMass / SHADOW_RADII;
    // No nearer than the horizon, where the table ends, and the camera no nearer than the lens holds it
    float size = length(from.xyz);
    float far = max(size / unit, 1.0);
    float apart = length(centre);
    float camera = max(apart / unit, CLOSEST_CAMERA);
    vec3 axis = cross(from.xyz, centre);
    float sideways = length(axis);
    float ahead = -dot(from.xyz, centre);
    float psi = angleOf(sideways, ahead);
    // The thin lens's two images of the point, from its straight line's b and its depth behind the hole's
    // plane: where the secant starts
    float straight = camera * length(cross(point, centre)) / (length(point) * apart);
    float behind = -far * cos(psi);
    float ring = behind > 0.0 ? 2.0 * behind * camera / (camera + behind) : 0.0;
    float root = sqrt(straight * straight + 4.0 * ring);
    float start = other ? max(0.5 * (root - straight), SHADOW_RADII) : 0.5 * (straight + root);
    float b = imageImpact(far, other ? 6.2831853 - psi : psi, camera, seed, start);
    seed = b;
    // Where the camera sees that ray, the tan of its angle and its slope by b: the static camera's (seenTan), or the
    // one that moves with the growth (comovingTan); the straight line's stays the static camera's, which the scene
    // draws the point at
    vec2 rayTan = imageGrowth != 0.0 ? comovingTan(b, camera) : vec2(seenTan(b, camera), seenTanSlope(b, camera));
    vec2 across = at - hole.xy;
    float offset = length(across);
    // A place behind the camera ("away" below 0) is read at the picture's point opposite it through the camera's
    // centre, the hole's centre between that point and the place's own side: its images lie the other way, its
    // second on that point's side, where its ray leaves the camera near the far edge of the ring
    vec2 outward = (offset > 0.0001 ? across / offset : vec2(1.0, 0.0)) * (away < 0.0 ? -1.0 : 1.0);
    float reach = spin.x > 0.0 ? shadowToward(planeWay(other ? -outward : outward, hole, eye), eye.z, spin) : eye.z;
    // Where the line through the centre and the point runs over the picture; a ray the growth's camera sees nowhere
    // (comovingTan) is put off the picture as it is
    vec2 line = rayTan.x < 10000.0 ? pictureLine(outward, hole, eye) : vec2(0.0, 1.0);
    // The point's own place over that plane's, below 0 past a quarter turn from the hole's direction, where the tans
    // are below 0 too
    float facing = 1.0 + dot(across, outward) * line.x;
    float bare = imagePaired > 0.0 ? straight * inversesqrt(1.0 - 1.0 / camera) : straight;
    float turned = reach * (rayTan.x - seenTan(bare, camera)) * abs(facing);
    float open = other ? line.y + reach * rayTan.x * line.x : line.y - turned * line.x;
    open = max(open, 0.0001 * line.y);
    stretch = 1.0;
    leaving = -point / max(length(point), 0.000001);
    if (stretched) {
      // A pixel's step of the point outward along the line, at its depth: by how much its distance from the
      // hole moves for it, its angle round the hole (psi is the arctangent of "sideways" over "ahead"; on
      // the line through the centre itself a step outward is a step sideways) and the straight line's b
      vec3 pace = vec3(outward * (away / eye.z), 0.0);
      vec3 paceAxis = cross(pace, centre);
      float sidewaysPace = sideways > 0.000001 * size * apart ? dot(axis, paceAxis) / sideways : length(paceAxis);
      float farPace = dot(from.xyz, pace) / (max(size, 0.000001) * unit);
      float psiPace = (ahead * sidewaysPace + sideways * dot(pace, centre)) / max(size * size * apart * apart, 0.000001);
      float sight = length(point);
      float straightPace = camera * (sidewaysPace - sideways * dot(point, pace) / (sight * sight)) / (sight * apart);
      vec2 leg = cameraLegSlope(max(b, 0.000001), camera);
      vec2 slopes = sweptSlopes(far, (other ? 6.2831853 - psi : psi) + leg.x);
      float impactPace = (slopes.x * farPace + slopes.y * (other ? -psiPace : psiPace)) / max(1.0 - slopes.y * leg.y, 0.000001);
      float seenPace = reach * rayTan.y * impactPace;
      // (on the picture, by the slopes of pictureLine's two forms)
      stretch = (other ? -seenPace : line.y + facing * abs(facing) * (seenPace - reach * seenTanSlope(bare, camera) * (imagePaired > 0.0 ? straightPace * inversesqrt(1.0 - 1.0 / camera) : straightPace))) * line.y / (open * open);
      // The way its light leaves: along the radius and round the hole in the plane of the hole, the point and
      // the camera, square to the radius toward the camera's side ("aside", sin psi toward the camera less cos
      // psi along the point's offset square to the camera's way, which on that way itself is the picture's
      // line from the centre)
      vec3 toCamera = -centre / max(apart, 0.000001);
      vec3 square = from.xyz - toCamera * dot(from.xyz, toCamera);
      float squareSize = length(square);
      vec3 picture = vec3(outward, 0.0) - toCamera * dot(vec3(outward, 0.0), toCamera);
      vec3 offAxis = squareSize > 0.000001 * size ? square / squareSize : picture / max(length(picture), 0.000001);
      float sizes = max(size * apart, 0.000001);
      vec3 aside = toCamera * (sideways / sizes) - offAxis * (ahead / sizes);
      float sine = min(b * sqrt(1.0 - 1.0 / far) / far, 1.0);
      float cosine = sqrt(1.0 - sine * sine);
      leaving = from.xyz / max(size, 0.000001) * (slopes.y < 0.0 ? -cosine : cosine) + aside * (other ? -sine : sine);
    }
    if (other) return -outward * (reach * rayTan.x / open) - across;
    return outward * (turned * facing / open);
  }

  // How wholly a place is the space of its own hole of a pair, 1 beside it and 0 from where the other hole's begins: "far"
  // its distance from its hole over the reach of that hole's space, the share of the gap between the two its mass is of the
  // pair's. Whole within a third of that reach, where the hole's own frame holds the matter round it: matter is moved by its
  // own hole's rays first, and the other's see it where those show it
  float ownShare (float far) {
    return 1.0 - smoothstep(0.35, 1.0, far);
  }

  // ownShare of a place "from" the middle of "own", in the measure of "own.w", both holes as the picture has them
  float ownSpace (vec3 from, vec4 own, vec4 other, vec3 eye) {
    if (own.z <= 0.0 || other.z <= 0.0) return 1.0;
    vec3 gap = vec3((other.xy - eye.xy) * (other.w / eye.z), other.w) - vec3((own.xy - eye.xy) * (own.w / eye.z), own.w);
    float mass = own.z * own.w;
    return ownShare(length(from) * (mass + other.z * other.w) / max(length(gap) * mass, 0.000001));
  }

  // The depth of a place "at" on the picture, "away" from the camera, once its own hole's rays have moved it "by" there:
  // an image stands on the plane through the place square to the direction of its hole
  float imageAway (vec2 at, vec2 by, float away, vec4 hole, vec3 eye) {
    vec2 off = hole.xy - eye.xy;
    float square = eye.z * eye.z + dot(off, at - eye.xy);
    float moved = square + dot(off, by);
    return square > 0.0 && moved > 0.1 * square ? away * square / moved : away;
  }

  // How far the rays of the hole beside it, "hole", move a place at the depth of a pair's other hole, "at" on the
  // picture where that one's own rays show it: imageShift's law for every place about that hole at once, as pair_sight.ts
  // lays it from the ray ("bent" its middle, level, slope and curve, "room" how far either side it is read). A place the
  // straight line puts at the tan x of its angle from the direction of "hole" is seen at s = x + P(s) / s, P read twice
  // where the last puts it; inside the places it is laid for, P falls as s^2 where the pair's other hole is the nearer
  // ("room" below 0). A hole's second images are moved by it, which lie along its shadow whatever the depth of
  // the matter. "map": how far
  // the place seen moves on the picture for a step of the place, along the line from the centre of "hole" (x) and across
  // it (y, the place taken no nearer that centre than half a pixel)
  vec2 besideMoved (vec2 at, vec4 hole, vec3 eye, vec4 bent, float room, out vec2 map) {
    vec2 across = at - hole.xy;
    float offset = length(across);
    map = vec2(1.0);
    if (room == 0.0 || offset < 0.0001) return vec2(0.0);
    vec2 line = pictureLine(across / offset, hole, eye);
    float open = max(1.0 + offset * line.x, 0.0001);
    float stands = offset * line.y / (open * eye.z);
    float reach = abs(room);
    float level = bent.y;
    float seen = 0.0;
    float off = 0.0;
    for (int i = 0; i < 3; i++) {
      seen = 0.5 * (stands + sqrt(max(stands * stands + 4.0 * level, 0.0)));
      off = clamp(seen - bent.x, -reach, reach);
      level = bent.y + off * (bent.z + off * bent.w);
    }
    float least = bent.x - reach;
    float pace;
    if (room < 0.0 && seen < least) {
      pace = 1.0 / max(1.0 - level / (least * least), 0.0001);
      seen = stands * pace;
    }
    else pace = 1.0 / max(1.0 + (level / max(seen, 0.000001) - (abs(off) < reach ? bent.z + 2.0 * off * bent.w : 0.0)) / seen, 0.0001);
    // (from that plane's tans to the picture, by the slopes of pictureLine's two forms)
    float shown = onPicture(seen * eye.z, line);
    float close = max(line.y - seen * eye.z * line.x, 0.0001 * line.y) * open / line.y;
    map = vec2(pace / (close * close), shown / max(offset, 0.5));
    return across * (shown / offset - 1.0);
  }

  // A step "by" of the picture beside an image, as another hole's rays map it: "map" along that hole's "outward" way, from
  // its centre to the image, and across it
  vec2 mappedBeside (vec2 by, vec2 outward, vec2 map) {
    return by * map.y + outward * (dot(by, outward) * (map.x - map.y));
  }

  // How much of a body's disc across its own ray an image holds on the plane of its depth, as 1 over this: the depth
  // of the ray's way through the place, "way" as imageShift hands it back (the observer at rest's), taken in the
  // measure the place and its stretches are in, Schwarzschild's r and the angles round the hole, over the share of
  // the body's own length that measure keeps along the radius. The image's place is the same for every point of the
  // body along its ray, so the image is the body carried along that ray onto the plane, whose stretches imageShift
  // takes. That observer measures a length along the radius 1 / sqrt(1 - r_s / r) times dr, so in r the ray's way
  // along the radius and the body's length along it are both sqrt(1 - r_s / r) times theirs: the disc carried onto
  // the plane is 1 / |n_z + (s - 1) n_r r_z| of its area times s, s = sqrt(1 - r_s / r), n_r and r_z the way's and
  // the depth's parts along the radius. Near a horizon the way leaves along the radius, n_z near n_r r_z, and its
  // depth taken alone, the observer's, ran to 0 beside the hole: the image of a body at the horizon held a thousand
  // times its light and was drawn from the hole's centre out (16.12.2026). Written as the way's part across the
  // radius over s, which near the horizon is b / r, and the part along it: where a horizon takes a body s is 0.03,
  // and the part across as large, which a float keeps to millionths of itself
  // The share of an image's area the camera that moves with the growth sees of what the static ray's map gives it
  // (imageShift, imageDepth), the ray of b (r_s of imageMass): e = sqrt(1 - (g b)^2), McVittie's E over L's share. The
  // map takes the body's length across its ray in the static observer's measure of Schwarzschild's well, sqrt(1 -
  // r_s / r) along the radius; Kottler's is sqrt(1 - r_s / r - (g r)^2), so across a ray of the static sine S = b
  // sqrt(1 - r_s / r) / r the body spans sqrt(C^2 + S^2 f_K / f_S) of what the map took: sqrt(1 - (g b)^2). The image of
  // a far body round the default hole was drawn up to 37% larger than the space that moves with it shows it at
  // Expansion -1, 7% at 10 (the laws of the body's size seen, rays.mjs); 1 with no growth
  float imageSpread (float b) {
    return sqrt(max(1.0 - imageGrowth * imageGrowth * b * b, 0.0));
  }

  float imageDepth (vec2 at, float away, vec4 hole, vec3 eye, vec3 way) {
    vec4 from = fromHole(at, away, hole, eye);
    float size = length(from.xyz);
    float unit = from.w * imageMass / SHADOW_RADII;
    if (!(size > 0.0) || !(unit > 0.0)) return way.z;
    vec3 radial = from.xyz / size;
    float rise = sqrt(max(1.0 - unit / size, 0.000001));
    float along = dot(way, radial);
    return (way.z - along * radial.z) / rise + along * radial.z;
  }

  // The way an image's light leaves a body round a spinning hole along Kerr's ray (F40), as the observer who
  // turns with space there sees it: the observer whose count of the body's motion the caller holds (kerrSeen of
  // step_light.ts and shift_light.ts, and the flows' gas, flowKerr of line_shaders.ts), so that 1 / (-p . u) is
  // (alpha + omega sqrt(g_phi_phi) n_phi) / (gamma (1 - v . n)) with this n. The body stands at "at", "away" from the
  // camera (fromHole's), its image is seen at "seen" on the picture, and "kerr" is the hole's spin, its unit axis in
  // the camera's frame and chi (a / M), "still" the way imageShift handed back, a still hole's ray. In M, Boyer and
  // Lindquist's coordinates, the photon of energy 1 far away: its lambda and eta are the pixel's (kerrAim of
  // kerr_trace.ts, the static camera's, as the lens reads them; round a spin the camera is static, imageGrowth
  // being a still hole's), its p_r = sqrt(R) / Delta and p_theta = sqrt(Theta) at the body's r and theta, and that
  // observer counts its parts sqrt(R / (Sigma Delta)), sqrt(Theta / Sigma) and lambda sqrt(Sigma / A) / sin(theta)
  // of its energy (1 - omega lambda) / alpha, which the unit way leaves out. The signs are the still hole's ray's:
  // outward past the ray's nearest point, inward before it, and toward the equator's side the ray swings to, which
  // its plane through the hole, the body and the camera gives; where they part from Kerr's, near a turning point,
  // its part there is near 0. r is held no nearer than leastCapture, as kerrSeen holds it.
  // A simplification, taken on the operator's standing word of 09.12.2026 (CLAUDE.md, "Working here": a decision is
  // taken as recommended), 13.12.2026, F40 of docs/physics_plan.md. What it leaves out: Kerr's own image of the body,
  // the pixel whose ray passes through it; the pixel read is where Ray Image draws the image, a still hole's ray in
  // the measure of the spinning hole's outline, and where that pixel's Kerr ray never reaches the body's r (R < 0)
  // or its theta (Theta < 0), the way is the ray's at its turning point there, that part 0. Where it stops holding:
  // as the spin grows and the image nears the shadow's edge, the second image most, where Ray Image's place stands
  // farthest from Kerr's; in front of the shadow and far from the hole the two pixels meet [inferred: from the
  // outline's stretch alone, not measured]. What nature's law would cost: Kerr's image solve for every image of
  // every body a frame, a secant over Kerr's ray integrals (kerrRayFrom's Carlson integrals and Jacobi's functions,
  // some hundreds of operations a step) where Ray Image's takes a table's read a step
  vec3 kerrLeaving (vec2 at, float away, vec2 seen, vec4 hole, vec3 eye, vec4 kerr, vec3 still) {
    vec4 from = fromHole(at, away, hole, eye);
    vec3 point = vec3((at - eye.xy) * (away / eye.z), away);
    vec3 centre = point - from.xyz;
    float unit = from.w * imageMass / SHADOW_RADII;
    float apart = length(centre);
    float size = length(from.xyz);
    if (apart <= 0.0 || size <= 0.0 || unit <= 0.0) return still;
    vec3 axis = kerr.xyz;
    float a = kerr.w;
    float a2 = a * a;
    // The camera at rest 2 / u M from the hole, looking at it: forward to the hole, up toward the spin's pole
    // square to forward, right = forward x up, the static frame's e_phi (kerrAim's)
    float rr = 2.0 * max(apart / unit, CLOSEST_CAMERA);
    vec3 forward = centre / apart;
    float ci = -dot(forward, axis);
    vec3 upward = axis + forward * ci;
    float across = length(upward);
    // On the axis any way square to forward is up, lambda 0
    vec3 up = across > 0.000001 ? upward / across : normalize(cross(forward, abs(forward.x) < 0.9 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0)));
    float si = max(across, 0.00001);
    vec3 right = cross(forward, up);
    vec3 look = normalize(vec3((seen - eye.xy) / eye.z, 1.0));
    float sigmaCamera = rr * rr + a2 * ci * ci;
    float rest = sigmaCamera - 2.0 * rr;
    float ell = -(dot(look, right) * sqrt(rr * rr - 2.0 * rr + a2) * sigmaCamera + 2.0 * a * rr * si) / rest;
    float lambda = si * ell;
    float polar = sigmaCamera * dot(look, up) / sqrt(rest);
    float eta = polar * polar + ci * ci * (ell * ell - a2);
    // The body: its r, held no nearer than leastCapture, and its theta, with the ways of its own frame
    vec3 outward = from.xyz / size;
    float kept = ${1 - LEAST_CLIMB};
    float r = max(2.0 * size / unit, (1.0 + sqrt(max(1.0 - kept * kept * a2, 0.0))) / kept);
    float cosTheta = dot(outward, axis);
    vec3 turning = cross(axis, outward);
    float sinTheta = length(turning);
    if (sinTheta < 0.0001) return still;
    vec3 around = turning / sinTheta;
    vec3 south = cross(around, outward);
    float r2 = r * r;
    float cos2 = cosTheta * cosTheta;
    float sigma = r2 + a2 * cos2;
    float delta = r2 - r - r + a2;
    float spread = r2 + a2;
    float big = spread * spread - a2 * delta * sinTheta * sinTheta;
    float lead = spread - a * lambda;
    float radial = lead * lead - delta * (eta + (lambda - a) * (lambda - a));
    float swing = eta + cos2 * (a2 - lambda * lambda / (sinTheta * sinTheta));
    float alongR = sqrt(max(radial, 0.0) / (sigma * delta));
    float alongTheta = sqrt(max(swing, 0.0) / sigma);
    vec3 n = outward * (dot(still, outward) < 0.0 ? -alongR : alongR) + south * (dot(still, south) < 0.0 ? -alongTheta : alongTheta) +
      around * (lambda * sqrt(sigma / big) / sinTheta);
    float length2 = dot(n, n);
    return length2 > 0.0 ? n * inversesqrt(length2) : still;
  }

  // The light a hole's image of a point "across" from the hole's centre on the picture carries, as a multiple
  // of the point's own: the image's area over the area the point would cover unbent, since light keeps its
  // brightness along a ray (I / nu^3, the shift aside): its stretch across the line from the centre, b / b0,
  // from "moved", the image's move of the point, times its stretch along it, db / db0 at the point itself
  // ("stretch"; both imageShift's). A particle is no point but a disc, twice "least" in radius on the
  // picture: straight behind the hole a point's images would carry light without end, a disc's two carry
  // 2 b / radius of it (the mean of a point's over the disc), which b0 taken no nearer the centre than
  // "least" gives, each image half of it
  float imageGain (vec2 across, vec2 moved, float stretch, float least) {
    return length(across + moved) / max(length(across), least) * abs(stretch);
  }

  // The hole whose image a point seen at "at", "away" from the camera, is (0 the main hole, 1 the second):
  // the one it stands nearer in that hole's own radii
  int imagedBy (vec2 at, float away, vec4 main, vec4 second, vec3 eye) {
    if (second.z <= 0.0) return 0;
    if (main.z <= 0.0) return 1;
    vec4 fromMain = fromHole(at, away, main, eye);
    vec4 fromSecond = fromHole(at, away, second, eye);
    return dot(fromSecond.xyz, fromSecond.xyz) * fromMain.w * fromMain.w < dot(fromMain.xyz, fromMain.xyz) * fromSecond.w * fromSecond.w ? 1 : 0;
  }

  // The share of an end that is Ray Image's, drawn in front whatever its depth: Ray Image's own ("image")
  // wherever there is a hole, since every hole's rays show everything at any distance
  float rayNear (vec4 main, vec4 second, float image) {
    return main.z > 0.0 || second.z > 0.0 ? image : 0.0;
  }

  // A stroke whose two ends the rays move apart round a hole: what passes straight behind a hole is seen
  // sweeping round its ring, and a straight stroke between two places far apart on that ring would cross
  // the shadow. True when the two moves ("from", "to") stand more than a sixth of a turn apart and both are
  // longer than a quarter of the shadow's radius "radius"; what passes in front of the hole is barely moved.
  // Both bounds are held by frame time (G9): a stroke is one straight capsule, and one whose ends the rays part
  // further would have to be bent along the ring in pieces, a stroke drawn many times; it is dropped instead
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
  .replace(/RAY_ROWS/g, `${RAY_IMAGE_ROWS}.0`)
  .replace(/CLOSEST_CAMERA/g, CLOSEST_CAMERA.toFixed(1))
  .replace(/SHADOW_RADII/g, SHADOW_RADII.toFixed(8))
