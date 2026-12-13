// Where each image of a field particle is drawn: where the particle stood when the light the camera sees now
// left it (field_step.ts joins it before step_stroke.ts). The light that reaches the camera now left a body at the
// crossing of its world line with the camera's past light cone, t_e = t - T(x(t_e)), T the light's time along
// that image's own ray (imageTime of LIGHT_TIME_GLSL, Schwarzschild's coordinate time along the null geodesic,
// light_time.ts), x(t_e) where the body's own path put it then. A delay every body shares only moves the scene's
// clock, so it is counted from the light that leaves the pivot's depth straight ahead, focal / c in the camera's
// measure: what stands nearer the camera is drawn where it will stand, what stands farther where it stood.
//
// The world line is the body's past to third order from where the frame ends (lineOf): its speed, the pull and
// the pull's rate along its motion, Schwarzschild's geodesic in the far camera's time. Its speed is the chord
// of the frame the loop stepped, made the speed at the frame's end by the pull and its rate, so the line passes
// through both places of the frame whatever the loop did (Kerr's turn, Expansion's carry, Inertia, a flight's
// push); the pull and its rate are the holes' alone.
// A simplification, yes of 13.12.2026 by the operator's standing word of 09.12.2026 (F43's first part): the
// past to third order everywhere, where nature's is the body's own geodesic stepped back. What it leaves out:
// the past's fourth order and up; in the pull, the turn of space round a spinning hole, a pair's motion,
// Orbital Force's medium, the jets' field, Inertia below 1 and Expansion (each in the chord's speed, none in its
// rate). Where it stops holding: within some 4 r_s of a hole, where on a circle of 3 r_s it leaves an image
// 4.4 px off (0.14 px at 6 r_s; F43's size), and where the line stops being a body's, past the time its speed
// could reach light's (lineReach: a second image of matter within some 3 r_s, a line through a horizon), the image
// stands where the line still was one, as far off as the body moved over the rest of its delay; over a long past,
// Base Speed 0.3 a quarter of the hole's depth from the camera 24 px (0.39 at the defaults; scripts/laws/rays.mjs);
// and off the knobs' nature. Nature's would cost the geodesic stepped back over the delay in pieces, a loop of the
// step's own law in each round (F43's remainder)
//
// Lengths of the camera's measure are those the stroke reads ("away", CSS pixels seen straight on at the
// pivot's depth), times 60 Hz frames, the light's speed s_light of that measure a frame.
import { CLOSEST_CAMERA } from './lens_trace'
import { SHADOW_RADII } from './units'

export const RETARDED_GLSL = `  // The pull of a hole of Schwarzschild radius "size" on a body "from" its centre moving at "speed", in the far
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

  // The world line written into "did" (worldLine), whose places seenStroke and stroke draw the images at
  void lineOf (vec3 was, vec3 at, float span, vec3 kept, vec3 first, vec3 second, vec2 sizes, vec2 reaches, float light, inout Stepped did) {
    if (light <= 0.0) return;
    did.retarded = true;
    did.lineSpan = span;
    worldLine(was, at, span, kept, first, second, sizes, reaches, light, did.lineSpeed, did.linePull, did.lineRate);
  }

  // Where the world line "line" (its place where the frame ends, its speed, the pull and the pull's rate, as
  // lineOf writes them) put the body "s" frames before the frame's end
  vec3 linePlace (vec3 at, vec3 speed, vec3 pull, vec3 rate, float s) {
    return at + s * (-speed + s * (0.5 * pull - s * rate / 6.0));
  }

  // How many frames the light of an image of a place "at" of the camera's measure takes to the camera: its time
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
    return imageTime(point, sweep + cameraLeg(b, seen), b, seen) * unit / light;
  }

  // The most the delay can change along the line at "s" frames before the frame's end, by a frame: the body's
  // speed there over the speed of light where it stands, which in Schwarzschild's time is c (1 - r_s / r) along
  // the radius and more across it, so no image's light time changes faster than v / (c (1 - r_s / r)); under
  // light's own however near the horizon, where the line itself no longer holds
  float delaySlope (vec3 at, vec3 speed, vec3 pull, vec3 rate, float s, vec4 hole, vec3 eye, float light) {
    float moving = length(speed + s * (-pull + s * 0.5 * rate)) / light;
    if (hole.z <= 0.0) return min(moving, 0.999);
    vec3 centre = vec3((hole.xy - eye.xy) * (hole.w / eye.z), hole.w);
    float unit = hole.z * hole.w * imageMass / (eye.z * ${SHADOW_RADII.toFixed(8)});
    float far = max(length(linePlace(at, speed, pull, rate, s) - centre) / unit, 1.01);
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
  vec2 retardedDelay (vec3 at, vec3 speed, vec3 pull, vec3 rate, vec4 hole, vec3 eye, float light, float shared, float span, bool other, inout vec2 kept) {
    float reach = lineReach(speed, pull, rate, light);
    bool seeded = kept.y > 0.0;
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
        float slope = i > 1 && abs(s1 - s0) > 0.000001 ? clamp((d1 - d0) / (s1 - s0), -most, most) : 0.0;
        float s = clamp((d1 - slope * s1) / (1.0 - slope), -reach, reach);
        if (i == 1) seed = 0.0;
        s0 = s1;
        d0 = d1;
        s1 = s;
      }
      d1 = lightDelay(linePlace(at, speed, pull, rate, s1), hole, eye, light, other, seed) - shared;
    }
    float most = delaySlope(at, speed, pull, rate, s1, hole, eye, light);
    float slope = abs(s1 - s0) > 0.000001 ? clamp((d1 - d0) / (s1 - s0), -most, most) : 0.0;
    float end = clamp((d1 - slope * s1) / (1.0 - slope), -reach, reach);
    float start = end + clamp((seeded ? kept.x + span : end + span / (1.0 - slope)) - end, span / (1.0 + most), span / (1.0 - most));
    kept = vec2(end, seed);
    return vec2(end, min(start, reach + span));
  }

  // The hole whose rays show a place "at" of the camera's measure, the one it stands nearer in that hole's
  // own radii (imagedBy), as the stroke holds it: no hole while none stands in front of the camera
  vec4 imagingHole (vec3 at, vec3 eye) {
    if (s_frontAway <= 0.0) return vec4(0.0);
    vec4 main = vec4(s_holeX, s_holeY, s_holeSeen, s_holeFront);
    vec4 second = vec4(s_companionX, s_companionY, s_companionSeen, s_companionFront);
    if (second.z <= 0.0) return main;
    vec3 fromMain = at - vec3((main.xy - eye.xy) * (main.w / eye.z), main.w);
    vec3 fromSecond = at - vec3((second.xy - eye.xy) * (second.w / eye.z), second.w);
    float mainUnit = main.z * main.w;
    float secondUnit = second.z * second.w;
    return dot(fromSecond, fromSecond) * mainUnit * mainUnit < dot(fromMain, fromMain) * secondUnit * secondUnit ? second : main;
  }

  // The two ends of an image ("other": the second) of the world line "did" holds, of the camera's measure: "to"
  // where the light of that image the camera sees now left the body, "from" where the light it saw a frame before
  // left it, through that frame's pose (the place taken back to the scene's frame by this pose, then on by that).
  // "kept" is that image's delay and b as the frame before left them (lightLeft), and comes back this frame's
  void retardedEnds (Stepped did, vec4 hole, bool other, inout vec2 kept, out vec3 to, out vec3 from) {
    vec3 eye = vec3(s_vanishX, s_vanishY, s_focal);
    // counted from the light that leaves the pivot's depth straight ahead, focal / c in the camera's measure
    vec2 delay = retardedDelay(did.lineAt, did.lineSpeed, did.linePull, did.lineRate, hole, eye, s_light, s_focal / s_light, did.lineSpan, other, kept);
    to = linePlace(did.lineAt, did.lineSpeed, did.linePull, did.lineRate, delay.x);
    float unit = s_holeDepth / s_focal;
    vec3 start = linePlace(did.lineAt, did.lineSpeed, did.linePull, did.lineRate, delay.y) * unit -
      vec3(u_pose[0].w, u_pose[1].w, u_pose[2].w);
    vec3 scene = u_pose[0].xyz * start.x + u_pose[1].xyz * start.y + u_pose[2].xyz * start.z;
    from = (vec3(dot(u_poseFrom[0].xyz, scene), dot(u_poseFrom[1].xyz, scene), dot(u_poseFrom[2].xyz, scene)) +
      vec3(u_poseFrom[0].w, u_poseFrom[1].w, u_poseFrom[2].w)) / unit;
  }

  // The world line of the loop's scene's frame turned into the camera's measure through this frame's pose, the
  // body seen at "seen" (scene units) where the frame ends
  void seeLine (vec3 seen, inout Stepped did) {
    float unit = s_holeDepth / s_focal;
    did.lineAt = seen / unit;
    did.lineSpeed = vec3(dot(u_pose[0].xyz, did.lineSpeed), dot(u_pose[1].xyz, did.lineSpeed), dot(u_pose[2].xyz, did.lineSpeed)) / unit;
    did.linePull = vec3(dot(u_pose[0].xyz, did.linePull), dot(u_pose[1].xyz, did.linePull), dot(u_pose[2].xyz, did.linePull)) / unit;
    did.lineRate = vec3(dot(u_pose[0].xyz, did.lineRate), dot(u_pose[1].xyz, did.lineRate), dot(u_pose[2].xyz, did.lineRate)) / unit;
  }
`
