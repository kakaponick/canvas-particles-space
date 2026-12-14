// Where each image of a field particle is drawn: where the particle stood when the light the camera sees now
// left it (field_step.ts joins it before step_stroke.ts). The light that reaches the camera now left a body at the
// crossing of its world line with the camera's past light cone, t_e = t - T(x(t_e)), T the light's time along
// that image's own ray (imageTime of LIGHT_TIME_GLSL, Schwarzschild's coordinate time along the null geodesic,
// light_time.ts; round the main hole while it spins Kerr's, kerrImageTime, F45), x(t_e) where the body's own path
// put it then. A delay every body shares only moves the scene's
// clock, so it is counted from the light that leaves the pivot's depth straight ahead, focal / c in the camera's
// measure: what stands nearer the camera is drawn where it will stand, what stands farther where it stood.
//
// The world line is the body's past to third order from where the frame ends (lineOf): its speed, the pull and
// the pull's rate along its motion, Schwarzschild's geodesic in the far camera's time. Its speed is the chord
// of the frame the loop stepped, made the speed at the frame's end by the pull and its rate, so the line passes
// through both places of the frame whatever the loop did (Kerr's turn, Expansion's carry, Inertia, a flight's
// push); the pull and its rate are the holes' alone.
// A simplification, yes of 13.12.2026 by the operator's standing word of 09.12.2026 (F43's first part), narrowed
// 14.12.2026 (F43's Target, the same word): the past to third order wherever its image stays within half a pixel,
// and the body's own geodesic stepped back over the delay in pieces everywhere else (PAST_GLSL of step_past.ts,
// whose three facts say what the stepped past leaves out), the step's text alone (RETARDED_STEPPED_GLSL). What the
// third order leaves out: the past's fourth order and up; in the pull, the turn of space round a spinning hole, a
// pair's motion, Orbital Force's medium, the jets' field, Inertia below 1 and Expansion (each in the chord's speed,
// none in its rate). Where it stops holding: within some 4 r_s of a hole, where on a circle of 3 r_s it leaves an
// image 4.4 px off (0.14 px at 6 r_s; F43's size), past the time its speed could reach light's (lineReach), and over
// a long past (Base Speed 0.3 a quarter of the hole's depth from the camera 24 px, 0.39 at the defaults;
// scripts/laws/rays.mjs): there the past is stepped (seeLine opens it within PAST_NEAR r_s, past half the line's
// reach, and where the line's next term would be half a pixel), save under Expansion, a camera moving with the growth
// or Inertia below 1, where nature's would cost McVittie's comoving geodesic (F41's) or Inertia's drag stepped back
//
// Lengths of the camera's measure are those the stroke reads ("away", CSS pixels seen straight on at the
// pivot's depth), times 60 Hz frames, the light's speed s_light of that measure a frame.
import { CLOSEST_CAMERA } from './lens_trace'
import { SHADOW_RADII } from './units'

// The main hole's spin the light's time of an image is taken round (F45), which retardedEnds sets in the step and
// the flows' program sets from the spin its gas turns round (flowKerrWay of line_shaders.ts)
const IMAGE_KERR_GLSL = `  // The main hole's spin while the field's images are solved round it (F45): its unit axis in the camera's frame and
  // chi, which retardedEnds sets; 0 round the second hole, which does not spin in Ray Image, and at Spin 0
  vec4 imageKerr = vec4(0.0);

`

// The light's time of an image along its own ray (lightDelay): the field's step joins it in RETARDED_GLSL, and the
// flows' program, whose particles are drawn where they stood when their light left (F4), joins it alone
// (LIGHT_DELAY_GLSL), so one text times both
const LIGHT_DELAY_TEXT = `  // How many frames the light of an image of a place "at" of the camera's measure takes to the camera: its time
  // along that image's ray ("other": the second's) round the hole "hole" (its centre on the picture, its
  // shadow's radius there, its distance from the camera; eye: the vanishing point and the focal length), its b
  // solved as imageShift solves it from "seed" (the b of a place beside it, 0 for none, coming back this
  // one's). With no hole in front of the camera, the straight line's time.
  // The light of a primary image from a place behind the camera (on the far side of the plane through the
  // camera square to the hole) reaches the camera on its way in toward the hole, where the table's ray, a far
  // camera's, is on its way out: the same ray run the other way, from the camera out to the place, is one, so
  // its time is the table's with the two ends traded (a static field's light takes the same time either way)
  float lightDelay (vec3 at, vec4 hole, vec3 eye, float light, bool other, inout float seed) {
    if (hole.z <= 0.0) return length(at) / light;
    vec3 centre = vec3((hole.xy - eye.xy) * (hole.w / eye.z), hole.w);
    vec3 from = at - centre;
    // in r_s of the hole's own mass, as imageShift's (imageMass)
    float unit = hole.z * hole.w * imageMass / (eye.z * ${SHADOW_RADII.toFixed(8)});
    float size = length(from);
    // no nearer than the horizon's hundredth, where the climb out of the well is finite
    float far = max(size / unit, 1.01);
    float apart = length(centre);
    float camera = max(apart / unit, ${CLOSEST_CAMERA.toFixed(1)});
    float psi = angleOf(length(cross(from, centre)), -dot(from, centre));
    // The thin lens's b of the image, where the secant starts (imageShift): the straight line's b, a floor
    // under it for a place on the sight itself, whose radial ray is that b's limit
    float straight = max(camera * length(cross(at, centre)) / max(length(at) * apart, 0.000001), 0.0001);
    float behind = -far * cos(psi);
    float ring = behind > 0.0 ? 2.0 * behind * camera / (camera + behind) : 0.0;
    float root = sqrt(straight * straight + 4.0 * ring);
    float start = other ? max(0.5 * (root - straight), ${SHADOW_RADII.toFixed(8)}) : 0.5 * (straight + root);
    // the two ends traded behind the camera, in one solve the compiler writes out once
    bool traded = !other && dot(at, centre) < 0.0;
    float point = traded ? camera : far;
    float seen = traded ? far : camera;
    float sweep = other ? 6.2831853 - psi : psi;
    // A seed is taken while it lies within a factor two of the thin lens's b: one of another geometry (a cut, a
    // hole the image passed to) sent the secant of b to another root, which its next step's seed then kept
    float begin = traded ? straight : start;
    float b = imageImpact(point, sweep, seen, seed > 0.5 * begin && seed < 2.0 * begin ? seed : 0.0, begin);
    seed = b;
    float swept = sweep + cameraLeg(b, seen);
    float time = imageTime(point, swept, b, seen);
    // Round a spinning hole Kerr's (F45): chi cos i of the ray's plane, the light's angular momentum about the hole
    // toward the spin's pole above 0. It runs from the place round to the camera the short way for a primary image,
    // along cross(centre, from), and the long way for the second; the table's ray from the camera out to a place
    // behind it (traded) runs the other way, and a ray reversed turns against the hole where it turned with it
    if (imageKerr.w > 0.0) {
      vec3 turn = cross(centre, from);
      float turning = length(turn);
      float spin = turning > 0.000001 * apart * size ? imageKerr.w * dot(turn, imageKerr.xyz) / turning : 0.0;
      if (other || traded) spin = -spin;
      if (spin != 0.0) time = kerrImageTime(point, sweep, swept, seen, spin);
    }
    // By McVittie's clock to the camera that moves with the growth (F41), the clock the place's line is taken back by
    if (imageGrowth > 0.0) time = mcVittieTime(time, far, swept, b, camera, traded);
    return time * unit / light;
  }

`

export const LIGHT_DELAY_GLSL = IMAGE_KERR_GLSL + LIGHT_DELAY_TEXT

const retardedGlsl = (stepped: boolean) => `${IMAGE_KERR_GLSL}  // The pull of a hole of Schwarzschild radius "size" on a body "from" its centre moving at "speed", in the far
  // camera's time, light's speed "light": the geodesic d^2x / dt^2 = c^2 / r_s (n (-f / (2 r^2) + 3 (v_r / c)^2 /
  // (2 r^2 f) - (v_side / c)^2 / r^2) + (v_side / c)(v_r / c) / (r^2 f)), r in r_s, f = 1 - 1 / r, v_r along the
  // radius n and v_side square to it (a circle's rate is sqrt(r_s c^2 / (2 r^3)), Kepler's in the far time),
  // written in q = r_s / distance, so a size below 0 pushes; no nearer than a hundredth of r_s outside the horizon
  vec3 holePull (vec3 from, vec3 speed, float size, float light) {
    float away = length(from);
    if (size == 0.0 || away <= 0.0) return vec3(0.0);
    vec3 along = from / away;
    float q = min(size / away, 0.99);
    float f = 1.0 - q;
    float radial = dot(speed, along) / light;
    vec3 side = speed / light - along * radial;
    return (light * light * q / away) * (along * (-0.5 * f + 1.5 * radial * radial / f - dot(side, side)) + side * (radial / f));
  }

  // The pull of the holes on a body at "at" moving at "speed": the main hole at "first", the second at
  // "second", their Schwarzschild radii "sizes" (Gravity's times their own; 0 for none), each out to its reach
  vec3 holesPull (vec3 at, vec3 speed, vec3 first, vec3 second, vec2 sizes, vec2 reaches, float light) {
    vec3 pull = vec3(0.0);
    vec3 fromFirst = at - first;
    if (dot(fromFirst, fromFirst) < reaches.x * reaches.x) pull += holePull(fromFirst, speed, sizes.x, light);
    vec3 fromSecond = at - second;
    if (sizes.y != 0.0 && dot(fromSecond, fromSecond) < reaches.y * reaches.y) pull += holePull(fromSecond, speed, sizes.y, light);
    return pull;
  }

  // The world line a body came along, in the scene's frame: its speed where the frame ends, the pull there and
  // the pull's rate along its motion, so its place "s" frames before the frame's end is at - speed s + pull s^2 /
  // 2 - rate s^3 / 6. Its speed is the chord of the frame, from "was" to "at" over "span" frames, less what the
  // pull and its rate bent it by; the rate the pull's change along the motion a short time either side, a
  // twentieth of the time it takes to cross its distance or to fall it. A step of no time has no chord: the
  // speed it keeps by its own clock ("kept")
  void worldLine (vec3 was, vec3 at, float span, vec3 kept, vec3 first, vec3 second, vec2 sizes, vec2 reaches, float light,
    out vec3 speed, out vec3 pull, out vec3 rate) {
    vec3 chord = span > 0.0 ? (at - was) / span : kept * inversesqrt(1.0 + dot(kept, kept) / (light * light));
    pull = holesPull(at, chord, first, second, sizes, reaches, light);
    speed = chord + pull * (0.5 * span);
    pull = holesPull(at, speed, first, second, sizes, reaches, light);
    float away = max(min(length(at - first), sizes.y != 0.0 ? length(at - second) : 1.0e18), 0.000001);
    float pace = 0.05 * min(away / max(length(speed), 0.000001), sqrt(away / max(length(pull), 0.000001)));
    rate = (holesPull(at + speed * pace, speed + pull * pace, first, second, sizes, reaches, light) -
      holesPull(at - speed * pace, speed - pull * pace, first, second, sizes, reaches, light)) / (2.0 * pace);
    speed = chord + pull * (0.5 * span) - rate * (span * span / 6.0);
  }

  // The world line written into "did" (worldLine), whose places seenStroke and stroke draw the images at; with it
  // the speed it keeps by its own clock and the holes where the frame ends, from which its geodesic is stepped
  // back where the line's third order would not hold (PAST_GLSL of step_past.ts)
  void lineOf (vec3 was, vec3 at, float span, vec3 kept, vec3 first, vec3 second, vec2 sizes, vec2 reaches, float light, inout Stepped did) {
    if (light <= 0.0) return;
    did.retarded = true;
    did.lineSpan = span;
    did.lineKept = kept;
    did.lineFirst = first;
    did.lineSecond = second;
    worldLine(was, at, span, kept, first, second, sizes, reaches, light, did.lineSpeed, did.linePull, did.lineRate);
  }

  // Where the world line "line" (its place where the frame ends, its speed, the pull and the pull's rate, as
  // lineOf writes them) put the body "s" frames before the frame's end
  vec3 linePlace (vec3 at, vec3 speed, vec3 pull, vec3 rate, float s) {
    return at + s * (-speed + s * (0.5 * pull - s * rate / 6.0));
  }

${LIGHT_DELAY_TEXT}  // The most the delay can change along the line at "s" frames before the frame's end, by a frame: the body's
  // speed there over the speed of light where it stands, which in Schwarzschild's time is c (1 - r_s / r) along
  // the radius and more across it, so no image's light time changes faster than v / (c (1 - r_s / r)); under
  // light's own however near the horizon, where the line itself no longer holds
  // While the camera moves with the growth (F41) a place carried with it recedes at any speed, so light's own bound
  // alone holds the slope from above, and none from below (pastPlace)
  // Where the geodesic is stepped back, its speed and place where the cursor stands, at "s" when the solve asks
  float delaySlope (vec3 at, vec3 speed, vec3 pull, vec3 rate, float s, vec4 hole, vec3 eye, float light) {
    if (imageGrowth > 0.0 && hole.z > 0.0) return 0.999;
    float moving = length(speed + s * (-pull + s * 0.5 * rate)) / light;
${stepped ? '    if (pastOn) moving = length(pastMoving) / light;\n' : ''}    if (hole.z <= 0.0) return min(moving, 0.999);
    vec3 centre = vec3((hole.xy - eye.xy) * (hole.w / eye.z), hole.w);
    float unit = hole.z * hole.w * imageMass / (eye.z * ${SHADOW_RADII.toFixed(8)});
    vec3 place = linePlace(at, speed, pull, rate, s);
${stepped ? '    if (pastOn) place = pastAt;\n' : ''}    float far = max(length(place - centre) / unit, 1.01);
    return min(moving / (1.0 - 1.0 / far), 0.999);
  }

  // How far back and on the line stays a body's: the time over which the most its speed, pull and rate can make
  // of its speed stays under light's, |speed| + |pull| s + |rate| s^2 / 2 = c. Past it the third order draws a
  // path faster than light, which no body took, and a delay solved along it ran to thousands of frames
  float lineReach (vec3 speed, vec3 pull, vec3 rate, float light) {
    float spare = max(light - length(speed), 0.0);
    float b = length(pull);
    return 2.0 * spare / max(b + sqrt(b * b + 2.0 * length(rate) * spare), 1.0e-12);
  }

  // A place carried with the growth round the still hole (F41): McVittie's comoving line, dR / dt = g R s by
  // McVittie's clock t, along which artanh(s) moves by g t / 2 (comovingPast of lens_trace.ts): the 1 / R it stood
  // at "back" r_s / c before it stood at 1 / "now", the horizon (1) where its line goes back no farther. artanh(s) is
  // ln((1 + s)^2 / now) / 2 and 1 - tanh^2(a) 4 e^-2a / (1 + e^-2a)^2, no difference of near numbers far off
  float comovingPast (float now, float back) {
    float s = sqrt(max(1.0 - now, 0.0));
    float rapidity = 0.5 * log((1.0 + s) * (1.0 + s) / max(now, 1.0e-30)) - 0.5 * imageGrowth * back;
    if (rapidity <= 0.0) return 1.0;
    float grown = exp(-2.0 * rapidity);
    return 4.0 * grown / ((1.0 + grown) * (1.0 + grown));
  }

  // What the step's far clock's slice leads McVittie's by along the radius (sliceLead of lens_trace.ts): at "r" r_s
  // from the hole, of growth imageGrowth, whose turnaround radius "turn" stands "lift" past the photon sphere, dt / dR
  // of McVittie's time across the far clock's slice. Within the turnaround radius the far clock is Kottler's static
  // time, gR / (s f); past it the free fall's from there at rest, of energy e = sqrt(lift / turn),
  // (s^2 - e^2) / (e s (e g R + s sqrt(e^2 - f))), which meets it at the turnaround radius and holds no 1 / f
  vec4 sliceTerm (vec4 r, float lift, float turn, bool within) {
    vec4 s2 = max(1.0 - 1.0 / r, vec4(0.000001));
    vec4 s = sqrt(s2);
    vec4 gr = imageGrowth * r;
    vec4 f = s2 - gr * gr;
    if (within) return gr / (s * max(f, vec4(0.000001)));
    float e2 = lift / turn;
    float e = sqrt(e2);
    return (s2 - e2) / (e * s * (e * gr + s * sqrt(max(e2 - f, vec4(0.0)))));
  }

  // How much later by McVittie's clock, in r_s / c, the step's slice of the frame's end stands at "far" r_s from the
  // hole than at the camera "camera" r_s from it (F41): the far clock is t_far = e t + k(R) on McVittie's time t, its
  // slice t_far = T so t - t_camera = (k(camera) - k(far)) / e, the integral of sliceTerm from "far" to "camera".
  // Within the turnaround radius at Gauss-Legendre's eight points in ln(R - R_h), R_h the hole's horizon in the growth
  // (s = g R, two Newton steps from r_s), where sliceTerm goes as 1 / (R - R_h); past it at eight in ln R
  float sliceLead (float far, float camera, float lift, float turn) {
    if (imageGrowth <= 0.0 || lift <= 0.0) return 0.0;
    float g2 = imageGrowth * imageGrowth;
    float horizon = 1.0 + g2 / (1.0 - 2.0 * g2);
    horizon -= (1.0 - 1.0 / horizon - g2 * horizon * horizon) / (1.0 / (horizon * horizon) - 2.0 * g2 * horizon);
    float low = max(min(far, camera), horizon + 0.0001);
    float high = max(max(far, camera), low);
    vec4 x = 0.5 + 0.5 * vec4(0.1834346425, 0.5255324099, 0.7966664774, 0.9602898565);
    vec4 y = 1.0 - x;
    vec4 w = vec4(0.3626837834, 0.3137066459, 0.2223810345, 0.1012285363);
    float lead = 0.0;
    if (low < turn) {
      float zl = log(low - horizon);
      float span = log(min(high, turn) - horizon) - zl;
      vec4 a = exp(zl + span * x);
      vec4 b = exp(zl + span * y);
      lead += 0.5 * span * (dot(w, a * sliceTerm(horizon + a, lift, turn, true)) + dot(w, b * sliceTerm(horizon + b, lift, turn, true)));
    }
    if (high > turn) {
      float zl = log(max(low, turn));
      float span = log(high) - zl;
      vec4 a = exp(zl + span * x);
      vec4 b = exp(zl + span * y);
      lead += 0.5 * span * (dot(w, a * sliceTerm(a, lift, turn, false)) + dot(w, b * sliceTerm(b, lift, turn, false)));
    }
    return far < camera ? lead : -lead;
  }

  // sliceLead in frames for a place "at" (the camera's measure, the camera where it is measured from) round the hole
  // "hole", the comoving camera's lighter one (imageMass) of the step's lift
  float sliceFrames (vec3 at, vec4 hole, vec3 eye, float light) {
    vec3 centre = vec3((hole.xy - eye.xy) * (hole.w / eye.z), hole.w);
    float unit = hole.z * hole.w * imageMass / (eye.z * ${SHADOW_RADII.toFixed(8)});
    return sliceLead(length(at - centre) / unit, length(centre) / unit, s_holeLift, s_holeTurn) * unit / light;
  }

  // How many frames back from the camera's moment the comoving line of a place "at" (the camera's measure) round the
  // hole "hole" leaves the hole's horizon, by McVittie's clock: 2 artanh(s) / g r_s / c (comovingPast) less what the
  // step's slice leads McVittie's by there (sliceFrames), none past 0. No delay solved reaches past it
  float growthReach (vec3 at, vec4 hole, vec3 eye, float light) {
    vec3 centre = vec3((hole.xy - eye.xy) * (hole.w / eye.z), hole.w);
    float unit = hole.z * hole.w * imageMass / (eye.z * ${SHADOW_RADII.toFixed(8)});
    float now = min(unit / max(length(at - centre), 0.000001), 1.0);
    float s = sqrt(1.0 - now);
    return max(log((1.0 + s) * (1.0 + s) / max(now, 1.0e-30)) / imageGrowth * unit / light - sliceFrames(at, hole, eye, light), 0.0);
  }

  // Where the world line put the body "s" frames before the frame's end (linePlace), while the camera moves with the
  // growth (F41, imageGrowth above 0) "s" of McVittie's clock, which the image's light time is counted by
  // (mcVittieTime): the body's own move beside the growth's carry, to the line's order by the step's far clock, then
  // the place carried back along McVittie's comoving line (comovingPast), as comovingImage of lens_trace.ts takes a
  // place carried with the growth. The step's place stands on its far clock's slice of the frame's end, which here
  // is sliceFrames later by McVittie's clock than the camera's moment, so it is taken back s and that. The carry is
  // McVittie's flow, H R by the clock of one carried with it, which the far clock reads "pace" of (comoving of
  // step_expansion.ts): H pace R a frame of the far clock, and a frame of McVittie's is sqrt(1 - r_s / R) / pace of
  // the far clock's along the line. The move beside the carry is taken in the lengths of the frame's end and carried
  // back with the place; within the line's reach (lineReach) of its own speed.
  // A simplification, taken by F41's remainder on the operator's standing word of 09.12.2026 (CLAUDE.md, "Working
  // here": a decision is taken as recommended), 13.12.2026. What it leaves out: the body's own move beside the carry
  // to third order, as RETARDED_GLSL's yes has it, and not stretched by the growth over the delay but carried back
  // whole; the camera's own clock, s of McVittie's, in the stroke's span. Where it stops holding: a body whose own
  // speed beside the carry is a share of light's over a delay of the growth's time, 1 / H (the default hole at
  // Expansion 3, H r_s / c 0.0235 of the comoving camera's r_s, 43 r_s / c), and a fall within some 4 r_s
  // (RETARDED_GLSL's) (not measured: no tests, 13.12.2026). What nature's law would cost: the body's geodesic in
  // McVittie's comoving frame stepped back over the delay, F43's Target
  // Where the geodesic is stepped back (pastOn, PAST_GLSL), the place the cursor reaches, stepped toward "s"
  vec3 pastPlace (vec3 at, vec3 speed, vec3 pull, vec3 rate, float s, vec4 hole, vec3 eye, float light) {
${stepped ? `    if (pastOn) {
      pastStep(s);
      return pastAt;
    }
` : ''}    if (imageGrowth <= 0.0 || hole.z <= 0.0) return linePlace(at, speed, pull, rate, s);
    vec3 centre = vec3((hole.xy - eye.xy) * (hole.w / eye.z), hole.w);
    float unit = hole.z * hole.w * imageMass / (eye.z * ${SHADOW_RADII.toFixed(8)});
    vec3 from = at - centre;
    float far = max(length(from) / unit, 1.000001);
    float pace = max(comoving(from * (s_holeDepth / s_focal)).x, 0.000001);
    vec3 own = speed - from * (pace * imageGrowth * light / unit);
    float reach = lineReach(own, pull, rate, light);
    // From the step's slice, which stands sliceFrames later than McVittie's slice of the camera's moment here
    float back = s + sliceFrames(at, hole, eye, light);
    vec3 moved = linePlace(at, own, pull, rate, clamp(back * sqrt(1.0 - 1.0 / far) / pace, -reach, reach)) - centre;
    float size = max(length(moved), 0.000001 * unit);
    return centre + moved * (unit / (comovingPast(unit / size, back * light / unit) * size));
  }

  // How long before the frame's end the body on the world line (the camera's measure, through this frame's
  // pose) stood where the light of its image that the camera sees now left it, t_e = t - T(x(t_e)), T counted
  // from "shared" frames, the delay every body shares (x); and where it stood when the light the camera saw "span"
  // frames before left it (y). "kept" is what this image's solve left at the frame before (lightLeft): its delay,
  // frames before that frame's end, and its b, and comes back this frame's.
  // Seeded (a kept b above 0), one light's time: at the place the kept delay puts the body, its b the seed of
  // the image's, then a secant through it and the kept delay's own place, a span on along the line, whose light's
  // time was that delay; the start is the kept delay itself, where the light the camera saw a frame before left.
  // A light's time changes along the line by at most the body's speed over light's, so each frame's solve meets
  // its root that much nearer than the last, and the step after a jump of the camera (a cut, a seek) is as near
  // as the delay changed by it times that slope.
  // Unseeded (a birth, a rebirth, a first image, every particle of a scene's first frame), three: the light's
  // time at its place now, at the place that time puts it, the first move taking no seed (a b solved far along the
  // line sent the secant of b to another root), and at the secant of those two; the end at the secant of the last
  // two, the start a frame's span on at its slope. Two left a body at Base Speed 0.3 a quarter of the hole's depth
  // from the camera 550 px off on its first frame (scripts/laws/rays.mjs).
  // Each slope is held within what the body's speed allows (delaySlope), every time within the line's reach
  // (lineReach: past it a delay drew strokes thousands of frames long), and the stroke within light's bound
  // While the camera moves with the growth (F41) each place is taken back along McVittie's flow (pastPlace) and
  // its light's time by McVittie's clock (mcVittieTime): the reach is where the place's comoving line leaves the
  // hole's horizon (growthReach), and a slope may lie far below -1, the light time growing as the place recedes.
  // Where the geodesic is stepped back (pastOn) no line's reach holds it, only PAST_REACH, and each time is the one
  // the cursor reached, which falls short of the one asked where a call's pieces ran out
  vec2 retardedDelay (vec3 at, vec3 speed, vec3 pull, vec3 rate, vec4 hole, vec3 eye, float light, float shared, float span, bool other, inout vec2 kept) {
    bool grown = imageGrowth > 0.0 && hole.z > 0.0;
    float reach = grown ? growthReach(at, hole, eye, light) : lineReach(speed, pull, rate, light);
${stepped ? '    if (pastOn) reach = PAST_REACH;\n' : ''}    bool seeded = kept.y > 0.0;
    float seed = kept.y;
    float s0 = kept.x + span;
    float d0 = kept.x;
    float s1 = seeded ? clamp(kept.x, -reach, reach) : 0.0;
    float d1 = 0.0;
    // A count the compiler is not told, so it writes lightDelay out once
    int rounds = seeded ? 1 : 3;
    for (int i = 0; i < rounds; i++) {
      if (i > 0) {
        float most = delaySlope(at, speed, pull, rate, s1, hole, eye, light);
        float slope = i > 1 && abs(s1 - s0) > 0.000001 ? clamp((d1 - d0) / (s1 - s0), grown ? -1000.0 : -most, most) : 0.0;
        float s = clamp((d1 - slope * s1) / (1.0 - slope), -reach, reach);
        if (i == 1) seed = 0.0;
        s0 = s1;
        d0 = d1;
        s1 = s;
      }
      d1 = lightDelay(pastPlace(at, speed, pull, rate, s1, hole, eye, light), hole, eye, light, other, seed) - shared;
${stepped ? '      if (pastOn) s1 = pastS;\n' : ''}    }
    float most = delaySlope(at, speed, pull, rate, s1, hole, eye, light);
    float least = grown ? 1000.0 : most;
    float slope = abs(s1 - s0) > 0.000001 ? clamp((d1 - d0) / (s1 - s0), -least, most) : 0.0;
    float end = clamp((d1 - slope * s1) / (1.0 - slope), -reach, reach);
    float start = end + clamp((seeded ? kept.x + span : end + span / (1.0 - slope)) - end, span / (1.0 + least), span / (1.0 - most));
    kept = vec2(end, seed);
    return vec2(end, min(start, reach + span));
  }

  // The two ends of an image ("other": the second) of the world line "did" holds, of the camera's measure: "to"
  // where the light of that image the camera sees now left the body, "from" where the light it saw a frame before
  // left it, through that frame's pose (the place taken back to the scene's frame by this pose, then on by that).
  // "kept" is that image's delay and b as the frame before left them (lightLeft), and comes back this frame's
  void retardedEnds (Stepped did, vec4 hole, bool other, inout vec2 kept, out vec3 to, out vec3 from) {
    vec3 eye = vec3(s_vanishX, s_vanishY, s_focal);
    // Round the main hole while it spins and Gravity holds (F45), its spin in the camera's frame as the stroke turns it
    // for kerrLeaving; the camera that moves with a growth stands round a still hole alone
    vec3 spinning = vec3(s_spinRight, -s_spinUp, -s_spinToward);
    float chi = s_gravityStrength > 0.0 && imageGrowth <= 0.0 && hole == vec4(s_holeX, s_holeY, s_holeSeen, s_holeFront) ? length(spinning) : 0.0;
    imageKerr = chi > 0.0 ? vec4(vec3(dot(u_pose[0].xyz, spinning), dot(u_pose[1].xyz, spinning), dot(u_pose[2].xyz, spinning)) / chi, chi) : vec4(0.0);
    // counted from the light that leaves the pivot's depth straight ahead, focal / c in the camera's measure
    vec2 delay = retardedDelay(did.lineAt, did.lineSpeed, did.linePull, did.lineRate, hole, eye, s_light, s_focal / s_light, did.lineSpan, other, kept);
    // A body born in place (lineAge, 0 and up while it is young) is drawn from where it was born: no light left it
    // before, so the stroke starts no earlier than its birth
    if (did.lineAge >= 0.0) delay.y = min(delay.y, max(did.lineAge, delay.x));
    // The start first, so the stepped past (PAST_GLSL) is left where the light of the end left, whose motion the
    // image's Doppler takes (pastSeen)
    float unit = s_holeDepth / s_focal;
    vec3 start = pastPlace(did.lineAt, did.lineSpeed, did.linePull, did.lineRate, delay.y, hole, eye, s_light) * unit -
      vec3(u_pose[0].w, u_pose[1].w, u_pose[2].w);
    to = pastPlace(did.lineAt, did.lineSpeed, did.linePull, did.lineRate, delay.x, hole, eye, s_light);
    vec3 scene = u_pose[0].xyz * start.x + u_pose[1].xyz * start.y + u_pose[2].xyz * start.z;
    from = (vec3(dot(u_poseFrom[0].xyz, scene), dot(u_poseFrom[1].xyz, scene), dot(u_poseFrom[2].xyz, scene)) +
      vec3(u_poseFrom[0].w, u_poseFrom[1].w, u_poseFrom[2].w)) / unit;
  }
`

// The laws' stand-ins' text, the third order alone (scripts/laws/rays.mjs), and the step's, stepped where seeLine opens
export const RETARDED_GLSL = retardedGlsl(false)
export const RETARDED_STEPPED_GLSL = retardedGlsl(true)
