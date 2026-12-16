// The body's own geodesic stepped back over its light's delay (F43's Target), for the images step_retarded.ts draws
// where a body stood when their light left it. field_step.ts joins PAST_GLSL before the retarded text, which reads
// the cursor it keeps (pastPlace of RETARDED_STEPPED_GLSL), and LINE_SEEN_GLSL after it, before the stroke.
//
// Where the third order of the world line leaves an image half a pixel off (within PAST_NEAR r_s of a hole; where
// the delay reaches past half the line's reach, lineReach; where the line's fourth order, by the ratio of its third
// to its second, is half a pixel on the picture) the body's past is its geodesic stepped back from where the frame
// ends, in the step's own law with the knobs it is stepped by: each hole's pull by the body's own time, Newton's at
// Gravity's strength and Pull Falloff's power times Relativity's term (pullAt, wellPull), round a spinning hole
// Kerr's pull, its turn and its constants at Frame Drag, Drag Falloff and Relativity (kerrOpen's constants,
// kerrClose, kerrRate of step_kerr.ts), the body's clock at Far Clock's share (ownClock, kerrClock) and its time s
// round a spinning hole (Sigma / r^2), a leapfrog in its time s run backward, a piece no longer than the step's own
// bound (pieceSpan). The far camera's time a piece takes is its s over the pace of s, the trapezoid of the pace at
// its two ends; a spinning hole's turn of the piece the trapezoid of its rate. The cursor (pastAt, pastKept,
// pastS) is one for the body's two images: the primary's solve leaves it where that image's light left, and the
// second's steps on from there, so a frame steps the body's past about once over its longer delay.
// A simplification, taken on the operator's standing word of 09.12.2026 (CLAUDE.md, "Working here": a decision is
// taken as recommended), 14.12.2026, F43's Target. What it leaves out: the holes' motion over the delay (a pair's
// orbit, a hole's flight; each stands where the frame ends, as the third order has them), the exact pair's metric
// where both holes pull (each hole's own term summed, as the step takes a pair off nature's knobs), Orbital Force's
// medium, Inertia below 1 (no flight matter that does not keep its speed is stepped), Expansion where the camera does
// not move with the growth (a shrinking space, a spin, a pair: nothing is stepped there), the jets' field and the
// gas's push. Where it stops
// holding: matter a jet holds, matter round a pair that moves within some ten times the pair's separation over its
// orbit's time, and a delay past PAST_PIECES pieces a call, where the image stands where the stepped past got (not
// measured: no tests, 13.12.2026). What nature's law would cost: the pair's orbit and the medium's flow stepped back
// with the body, the step's whole loop run backward.
//
// While the camera moves with the growth (F41's remainder, 14.12.2026; imageGrowth above 0, round a lone still hole)
// the past is the body's geodesic in McVittie's comoving frame stepped back as the step steps it forward (step_space.ts,
// step_space_carry.ts, step_expansion.ts): within the turnaround radius the hole's static frame, the pull less the
// growth's push H^2 r; past it the comoving frame, McVittie's comoving pull (comovingPull), the move as the scene sees
// it (comovingMove), the frame's clock (comovingClock), Hubble's drag by it (hubbleDrag) and the carry along McVittie's
// comoving line (expanded, at comoving's pace), half before each piece's move and half after it, as the step splits a
// frame's; a body handed over between the two frames where it crosses the radius (handOver). The pieces run on the
// far clock, the delay solved on McVittie's (mcVittieTime): a place "s" of McVittie's before the camera's moment is
// e (s + sliceFrames) of the far clock's before the frame's end, e = sqrt(lift / turn) (sliceLead of step_mcvittie.ts).
//
// Lengths are those of the camera's measure (CSS pixels seen straight on at the pivot's depth, as step_retarded.ts
// counts them), times 60 Hz frames, speeds the step's own: the speed a body keeps by its own clock (the step's
// "kept"), turned into the camera's frame.

// How near a hole, in its Schwarzschild radii, the past is stepped whatever the line's terms say: F43's size put the
// third order's image 4.4 px off on a circle of 3 r_s and 0.14 px at 6 r_s
const PAST_NEAR = 6
// The most pieces one call steps the cursor: a bound the shader's time holds, past which the image stands where
// the stepped past got
const PAST_PIECES = 48
// The most of the growth's time, 1 / H, a piece of the stepped past takes while the camera moves with the growth: the
// carry is exact over a piece at one pace, and the pace changes along the line as the place nears the hole (a bound
// the step's own pieces keep by its frames, not measured: no tests, 13.12.2026)
const PAST_GROWTH_SHARE = 0.1

export const PAST_GLSL = `  const float PAST_NEAR = ${PAST_NEAR.toFixed(1)};
  const int PAST_PIECES = ${PAST_PIECES};
  // How many of the light's times past the main hole's r_s / c a delay along the stepped past may take past the
  // straight line's across the field (pastMost): light that winds round a photon sphere for the light time's table's two
  // and a half half turns (some 12 r_s / c) and climbs from LEAST_CLIMB's place by a horizon (some 7) takes less
  const float PAST_WINDS = 100.0;
  // How far back, or on, a delay solved along the stepped past may reach while the camera moves with the growth, in
  // frames: a floor under a solve that ran off, as lineReach is the line's (a bound the shader's numbers hold, not
  // nature's); McVittie's clock (pastCone) tells a place none of whose light reaches the camera
  const float PAST_REACH = 100000.0;
  const float PAST_GROWTH_SHARE = ${PAST_GROWTH_SHARE.toFixed(2)};

  // The cursor on the body's past (LINE_SEEN_GLSL opens it, pastStep moves it): whether this body's images take it,
  // where it stands, the speed it keeps there by its own clock, its speed in the far camera's time, and how many
  // frames before the frame's end it stands; the holes where the frame ends in the camera's measure, their axes and
  // spins, shadows, reaches and capture radii, and the pieces a call may take (a count the compiler is not told, so
  // it writes the piece out once)
  bool pastOn = false;
  // whether the light block took the primary image's Doppler from the stepped past (pastSeen), as the second takes it
  bool pastShifted = false;
  vec3 pastAt;
  vec3 pastKept;
  vec3 pastMoving;
  float pastS;
  int pastHoles;
  int pastPieces;
  vec3 pastCentre[2];
  vec3 pastAxis[2];
  vec2 pastSpin;
  vec2 pastShadow;
  vec2 pastReach;
  vec2 pastCapture;
  // While the camera moves with the growth (pastGrown): the cursor's far clock's frames before the frame's end
  // (pastFar; pastS then McVittie's, else the far clock's), the slice's lead where it stands (sliceFrames), whether the
  // hole's static frame holds its speed (within the turnaround radius) and the field's middle space carries from, and
  // the hole as the picture has it (sliceFrames reads it)
  bool pastGrown = false;
  float pastFar;
  float pastLead;
  bool pastStill;
  vec3 pastMiddle;
  vec4 pastHole;

  // The camera's measure in the scene's units, which comoving and comovingMove read
  float pastScale () {
    return s_holeDepth / s_focal;
  }

  // The longest the light of a place of the field takes to the camera, frames past the delay every body shares
  // ("shared"; "light" its speed a frame): twice the field's depth straight and PAST_WINDS of the heavier hole's r_s / c
  // round it. A delay solved along the stepped past is held within it, and one that comes to it, or below -shared (light
  // that reaches the camera before it left), met no root: the secant ran off along a past the cursor could not reach in
  // its pieces, and a kept delay so lost seeded the next frame's solve there and kept the past open for good, which drew
  // strokes thousands of frames long through the shadow (round a hole of Spin 0.998, Size 25, seen from its plane: 401
  // of 24 000 particles with a delay past 1 000 frames, to 30 767, where PAST_REACH held it; 15.12.2026). While the
  // camera moves with the growth PAST_REACH holds it still
  float pastMost (float shared, float light) {
    return 2.0 * s_farZ / (pastScale() * light) + shared + PAST_WINDS * max(pastShadow[0], pastShadow[1]) / (SHADOW_RADII * light);
  }

  // Whether a place "from" the lone still hole stands within its turnaround radius, where its static frame holds what
  // keeps its speed (step_space_carry.ts)
  bool pastWithin (vec3 from) {
    return length(from) < (PHOTON_SPHERE + s_holeLift) * pastShadow[0] / SHADOW_RADII;
  }

  // The carry of a place "at" by "far" frames of the far clock (below 0 back) along McVittie's comoving line, from the
  // field's middle at the pace of light along the hole's radius (expanded, carryPace's)
  vec3 pastCarried (vec3 at, float far) {
    float pace = mix(1.0, comoving((at - pastCentre[0]) * pastScale()).x, s_gravityFarClock);
    return pastMiddle + (at - pastMiddle) * exp(pace * s_expansion * far);
  }

  // Hubble's drag by the comoving frame's clock over "far" frames of the far clock (expandHalf's) on "kept" at "at",
  // beside the body's flight, which is along the scene's depth: the speed turned into the scene's frame and back
  vec3 pastDragged (vec3 kept, vec3 at, float far) {
#if STEP_GROW
    if (s_inertial <= 0.5) return kept;
    float light = s_light;
    float flight = s_speed * flightShare(place) / pastScale();
    vec3 scene = u_pose[0].xyz * kept.x + u_pose[1].xyz * kept.y + u_pose[2].xyz * kept.z;
    vec3 own = flightKick(scene, flight, 0.0, light);
    vec3 from = at - pastCentre[0];
    vec3 outward = normalize(u_pose[0].xyz * from.x + u_pose[1].xyz * from.y + u_pose[2].xyz * from.z);
    vec3 o = own / light;
    float dragged = mix(1.0, sqrt(1.0 + dot(o, o)) * comovingClock(comoving(from * pastScale()), outward, own, light), s_gravityFarClock);
    scene = hubbleDrag(scene, flight, exp(-dragged * far * s_expansion), light);
    return vec3(dot(u_pose[0].xyz, scene), dot(u_pose[1].xyz, scene), dot(u_pose[2].xyz, scene));
#else
    return kept;
#endif
  }

  // What the holes do to a body on its past at "at" keeping "w": the push a unit of its time s (each still hole's
  // pull by its own time, wellPull's term with it, times s's pace against its own time; each spinning hole's
  // Kerr pull with the constants "held", which "opens" takes anew from w, as kerrOpen does); into "clock" the far
  // camera's pace of its own clock (x), of s against its own (y) and the most s a piece may take (z, pieceSpan);
  // into "rates" each spinning hole's turn a unit of s (kerrRate), as stepSpace reads them
  vec3 pastPush (vec3 at, vec3 w, bool opens, inout vec4 held[2], out vec3 clock, out vec2 rates) {
    float light = s_light;
    vec3 force = vec3(0.0);
    vec3 spun = vec3(0.0);
    float pace = 1.0;
    float sPace = 1.0;
    float nearest = 1.0e18, room = 1.0e18, wide = 1.0e18, turnSpeed = 0.0;
    vec3 toward = vec3(0.0);
    int within = 0;
    float comovedPace = -1.0;
    rates = vec2(0.0);
    for (int k = 0; k < pastHoles; k++) {
      vec3 from = at - pastCentre[k];
      float distSq = dot(from, from);
      if (distSq >= pastReach[k] * pastReach[k]) continue;
      within++;
      // no nearer than a unit of the scene, as stepSpace reads a hole
      float away = max(sqrt(distSq), s_focal / s_holeDepth);
      float shadow = pastShadow[k];
      float rs = shadow / SHADOW_RADII;
      float spin = pastSpin[k];
      float space = fieldRoom(away, pastCapture[k], rs, spin, s_gravityFarClock);
      wide = min(wide, sqrt(space * away));
      if (spin <= 0.0) space = away;
      nearest = min(nearest, away);
      if (space < room) { room = space; toward = from / away; }
#if STEP_SPIN
      if (spin > 0.0) {
        if (opens) held[k] = kerrHeld(from / rs, w / light, pastAxis[k], spin);
        spun += kerrClose(from, away, pastAxis[k], spin, held[k], shadow, 1.0, true);
        float lean = 0.5 * spin * rs * dot(from, pastAxis[k]) / (away * away);
        sPace *= 1.0 + s_gravityRelativity * lean * lean;
        if (s_gravityFarClock > 0.0) pace *= mix(1.0, kerrClock(from / rs, pastAxis[k], spin, held[k]).x, s_gravityFarClock);
        float rate = kerrRate(from, away, pastAxis[k], spin, held[k], shadow, light);
        rates[k] = rate;
        turnSpeed += abs(rate) * length(cross(pastAxis[k], from));
      } else {
#endif
        vec3 momentum = cross(from, w);
        float newton = pullAt(away, shadow, 1.0) / away;
        float pull = newton * wellPull(dot(momentum, momentum), away, light);
        // In a growing space past the turnaround radius McVittie's comoving pull and the frame's clock (bodyPull of
        // step_bodies.ts, the step's clock), within it the static frame's pull less the growth's push H^2 r
        if (k == 0 && pastGrown && !pastStill) {
          vec4 frame = comoving(from * pastScale());
          force -= comovingPull(from, away, w, newton, pull, frame, light);
          if (s_gravityFarClock > 0.0) comovedPace = mix(1.0, comovingClock(frame, from / away, w, light), s_gravityFarClock);
          continue;
        }
        force -= from * (pull - (k == 0 && pastGrown ? s_expansion * s_expansion : 0.0));
        if (s_gravityFarClock > 0.0) pace *= mix(1.0, ownClock(from, max(away, pastCapture[k]), shadow, w, light, k == 0 ? s_holeLift : 0.0), s_gravityFarClock);
#if STEP_SPIN
      }
#endif
    }
    // Away from every reach its speed alone slows its clock; where both pull, that slowing is in each hole's clock
    // and is taken once (E13b), as stepSpace's clock has it
    float moving = mix(1.0, inversesqrt(1.0 + dot(w, w) / (light * light)), s_gravityFarClock);
    if (s_gravityFarClock > 0.0 && within == 0) pace = moving;
    else if (s_gravityFarClock > 0.0 && within == 2) pace /= moving;
    // the comoving frame's clock at any distance, as space carries the body at any distance (the step's)
    if (pastGrown && !pastStill && s_gravityFarClock > 0.0) {
      if (comovedPace < 0.0) {
        vec3 from = at - pastCentre[0];
        comovedPace = mix(1.0, comovingClock(comoving(from * pastScale()), normalize(from), w, light), s_gravityFarClock);
      }
      pace = comovedPace;
    }
    vec3 push = force * sPace + spun;
    clock = vec3(pace, sPace, pieceSpan(w, length(push), toward, room, wide, nearest, turnSpeed, 1.0));
    return push;
  }

  // Steps the cursor toward "s" frames before the frame's end (below 0 after it), at most pastPieces pieces: each a
  // half kick, the move, a spinning hole's turn and a half kick with the pull where the move ended, its time s
  // below 0 back into the past. It stops at a capture radius, which a body's future may reach and its past does not.
  // While the camera moves with the growth "s" is McVittie's: the pieces run to the far clock's frames it is where the
  // cursor stands (e (s + sliceFrames), the lead read there), and pastS is McVittie's where they ended, the lead read anew
  // A piece is two rounds of one loop, so the compiler writes pastPush out once: the round that opens it (the push
  // where it starts, the move) and the round that closes it (the push where the move ended, the turn, the kick)
  void pastStep (float s) {
    vec4 held[2] = vec4[2](vec4(0.0), vec4(0.0));
    float energy = sqrt(max(s_holeLift / s_holeTurn, 0.000001));
    float goal = pastGrown ? energy * (s + pastLead) : s;
    float moved = 0.0;
    vec2 rates = vec2(0.0);
    float pace = 1.0;
    float span = 0.0;
    vec3 moving = vec3(0.0);
    vec3 was = vec3(0.0);
    bool carried = false;
    for (int i = 0; i < 2 * pastPieces; i++) {
      bool opens = i % 2 == 0;
      float left = goal - pastFar;
      if (opens && abs(left) <= 0.001) break;
      vec3 clock;
      vec2 turns;
      vec3 push = pastPush(pastAt, opens ? pastKept : moving, opens, held, clock, turns);
      if (opens) {
        rates = turns;
        pace = max(clock.x / clock.y, 1.0e-20);
        float most = clock.z / pace;
        if (pastGrown) most = min(most, PAST_GROWTH_SHARE / max(abs(s_expansion), 1.0e-12));
        span = -clamp(left, -most, most) * pace;
        moving = pastKept + push * (0.5 * span);
        was = pastAt;
        carried = pastGrown && !pastStill;
        // half the carry before the move and half after it, over the piece's far time
        if (carried) pastAt = pastCarried(pastAt, 0.5 * span / pace);
        vec3 move = moving * span;
        if (carried) move = comovingMove(move * pastScale(), (pastAt - pastCentre[0]) * pastScale(), true) / pastScale();
        pastAt += move;
        continue;
      }
      vec3 ended = clock;
      vec2 endRates = turns;
      vec3 close = push;
      bool caught = false;
      for (int k = 0; k < pastHoles; k++) {
        vec3 from = pastAt - pastCentre[k];
        caught = caught || dot(from, from) < pastCapture[k] * pastCapture[k];
        if (pastSpin[k] <= 0.0) continue;
        float turn = 0.5 * (rates[k] + endRates[k]) * span;
        pastAt = pastCentre[k] + turnAbout(from, pastAxis[k], turn);
        moving = turnAbout(moving, pastAxis[k], turn);
        close = turnAbout(close, pastAxis[k], turn);
      }
      if (caught) {
        pastAt = was;
        break;
      }
      pastKept = moving + close * (0.5 * span);
      float endPace = max(ended.x / ended.y, 1.0e-20);
      float far = 0.5 * span * (1.0 / pace + 1.0 / endPace);
      if (carried) {
        pastAt = pastCarried(pastAt, far - 0.5 * span / pace);
        pastKept = pastDragged(pastKept, pastAt, far);
      }
      pastMoving = pastKept * endPace;
      pastFar -= far;
      moved = 1.0;
      // handed over between the hole's static frame and the comoving one where it crosses the turnaround radius
      if (pastGrown && s_gravityStrength > 0.0) {
        vec3 from = pastAt - pastCentre[0];
        bool still = pastWithin(from);
        if (still != pastStill) pastKept = handOver(pastKept, from, s_expansion * (pastAt - pastMiddle), pastShadow[0], s_holeLift, s_light, still);
        pastStill = still;
      }
    }
    if (pastGrown && moved > 0.0) pastLead = sliceFrames(pastAt, pastHole, vec3(s_vanishX, s_vanishY, s_focal), s_light);
    pastS = pastGrown ? pastFar / energy - pastLead : pastFar;
  }

  // The body's motion where the cursor stands, as the observer at rest beside it counts it, u in light's speed in
  // the camera's frame, and that observer's own turn into "frame": the light block of stepSpace's (heldStill by
  // each still hole, kerrSeen by each spinning one), at the place and speed its light left with
  vec3 pastSeen (out vec3 frame) {
    frame = vec3(0.0);
    vec3 motion = pastKept / s_light;
    float unit = s_holeDepth / s_focal;
    for (int k = 0; k < pastHoles; k++) {
      vec3 from = pastAt - pastCentre[k];
      vec3 moves = bodyVel(k);
      vec3 holeMoves = vec3(dot(u_pose[0].xyz, moves), dot(u_pose[1].xyz, moves), dot(u_pose[2].xyz, moves)) / (unit * s_light);
#if STEP_SPIN
      if (pastSpin[k] > 0.0) motion = kerrSeen(motion, from, pastShadow[k] / SHADOW_RADII, pastAxis[k], pastSpin[k], holeMoves, frame);
      else if (k == 0 && pastGrown && !pastStill) motion = comovingSeen(motion, from, comoving(from * pastScale()));
#else
      if (k == 0 && pastGrown && !pastStill) motion = comovingSeen(motion, from, comoving(from * pastScale()));
#endif
      else motion = heldStill(motion, from, wellOf(length(from), pastShadow[k], k == 0 ? s_holeLift : 0.0), holeMoves);
    }
    return motion;
  }

`

// What the stroke reads to see a world line, joined after the retarded text (lineReach): the hole that images a
// place, and the line turned into the camera's measure, which opens the cursor where its past is stepped
export const LINE_SEEN_GLSL = `  // The hole whose rays show a place "at" of the camera's measure, the one it stands nearer in that hole's
  // own radii (imagedBy), as the stroke holds it: no hole while none stands in front of the camera
  vec4 imagingHole (vec3 at, vec3 eye) {
    if (s_frontAway <= 0.0) return vec4(0.0);
    vec4 main = vec4(s_holeX, s_holeY, s_holeSeen, s_holeFront);
    vec4 second = b_row(1, 0);
    if (second.z <= 0.0) return main;
    vec3 fromMain = at - vec3((main.xy - eye.xy) * (main.w / eye.z), main.w);
    vec3 fromSecond = at - vec3((second.xy - eye.xy) * (second.w / eye.z), second.w);
    float mainUnit = main.z * main.w;
    float secondUnit = second.z * second.w;
    return dot(fromSecond, fromSecond) * mainUnit * mainUnit < dot(fromMain, fromMain) * secondUnit * secondUnit ? second : main;
  }

  // A vector of the scene's frame in the camera's measure, turned through this frame's pose
  vec3 seenWay (vec3 way, float unit) {
    return vec3(dot(u_pose[0].xyz, way), dot(u_pose[1].xyz, way), dot(u_pose[2].xyz, way)) / unit;
  }

  // The world line of the loop's scene's frame turned into the camera's measure through this frame's pose, the
  // body seen at "seen" (scene units) where the frame ends; and the cursor on its geodesic (PAST_GLSL) opened there
  // where the third order would leave its image half a pixel off: within PAST_NEAR r_s of a hole, where the delay
  // the image last took (lightLeft; with none the straight line's) reaches past half the line's reach, or where the
  // line's next term, its third over its second times its third, is half a pixel at the body's depth; while Gravity
  // pulls, Expansion is off or the camera moves with the growth, and the body keeps its speed (Inertia 1, or matter in
  // orbit)
  void seeLine (vec3 seen, inout Stepped did) {
    float unit = s_holeDepth / s_focal;
    did.lineAt = seen / unit;
    did.lineSpeed = seenWay(did.lineSpeed, unit);
    did.linePull = seenWay(did.linePull, unit);
    did.lineRate = seenWay(did.lineRate, unit);
    pastOn = false;
    pastShifted = false;
    // (and a hole in front of it, which McVittie's slice is read round)
    pastGrown = imageGrowth != 0.0 && s_holeSeen > 0.0;
    if (s_gravityStrength <= 0.0 || s_hasHole < 0.5 || (s_expansion != 0.0 && !pastGrown) || s_light <= 0.0 ||
      !(s_inertial > 0.5 || !isFlight(place))) return;
    vec3 offset = vec3(u_pose[0].w, u_pose[1].w, u_pose[2].w);
    pastHoles = b_size(1) > 0.0 ? 2 : 1;
    pastCentre[0] = seenWay(did.lineFirst - vec3(0.0, 0.0, s_holeDepth), 1.0) / unit + offset / unit;
    pastCentre[1] = seenWay(did.lineSecond - vec3(0.0, 0.0, s_holeDepth), 1.0) / unit + offset / unit;
    pastShadow = vec2(s_holeRadius * s_holeMass, b_size(1));
    float reach = isFlight(place) ? s_gravityReach : 1.0e18;
    pastReach = vec2(reach, reach * b_size(1) / max(s_holeRadius, 0.000001));
    pastCapture = vec2(s_captureRadius, b_capture(1));
    bool near = false;
    for (int k = 0; k < pastHoles; k++) {
      vec3 spin = bodySpin(k);
      pastSpin[k] = length(spin);
      pastAxis[k] = pastSpin[k] > 0.0 ? seenWay(spin, pastSpin[k]) : vec3(0.0);
      near = near || length(did.lineAt - pastCentre[k]) < PAST_NEAR * pastShadow[k] / SHADOW_RADII;
    }
    if (pastHoles < 2) pastSpin.y = 0.0;
    float shared = s_focal / s_light;
    float back = (lightLeft.y > 0.0 ? max(abs(lightLeft.x), lightLeft.w > 0.0 ? abs(lightLeft.z) : 0.0) :
      abs(length(did.lineAt) / s_light - shared)) + did.lineSpan;
    float second = 0.5 * length(did.linePull) * back * back;
    float third = length(did.lineRate) * back * back * back / 6.0;
    float ratio = third / max(second, 1.0e-12);
    float seenBy = s_focal / max(did.lineAt.z, s_focal / s_holeDepth);
    pastOn = near || back > 0.5 * lineReach(did.lineSpeed, did.linePull, did.lineRate, s_light) || ratio >= 1.0 ||
      third * ratio * seenBy > 0.5;
    if (!pastOn) return;
    pastAt = did.lineAt;
    pastKept = seenWay(did.lineKept, unit);
    pastMoving = did.lineSpeed;
    pastS = 0.0;
    pastFar = 0.0;
    pastPieces = PAST_PIECES;
    if (!pastGrown) return;
    // The body where the frame ends stands on the step's slice, sliceFrames later by McVittie's clock than the camera's
    // moment there; its frame the static one within the turnaround radius (step_space_carry.ts)
    pastMiddle = offset / unit;
    pastHole = vec4(s_holeX, s_holeY, s_holeSeen, s_holeFront);
    pastLead = sliceFrames(pastAt, pastHole, vec3(s_vanishX, s_vanishY, s_focal), s_light);
    pastS = -pastLead;
    pastStill = pastWithin(pastAt - pastCentre[0]);
  }
`
