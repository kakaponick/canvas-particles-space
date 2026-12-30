// How the camera sees a particle's move (field_step.ts joins it before step_stroke.ts): seenStroke, through the
// camera's pose now and in the frame before, the near plane's cut and the disc; with a world line, where each image
// stands when its light left (step_retarded.ts), both images in one call of the retarded solve. It takes what the
// particle's loop hands on, Stepped of step_record.ts, and writes into it what the stroke draws (step_stroke.ts).
// Before it, joined after the retarded text, LINE_SEEN_GLSL: the hole that images a place and seeLine, which turns the
// world line into the camera's measure and opens the stepped past (step_past.ts)

import { SEEN_BALL_GLSL } from './step_ball'

export const SEEN_GLSL = `  // Strokes are cut where they pass this close in front of the camera, in scene units
  const float NEAR = 1.0;

  // A place of the scene in the camera's frame, scene units
  vec3 inView (vec3 at) {
    vec3 fromPivot = vec3(at.xy, at.z - s_holeDepth);
    return vec3(dot(u_pose[0].xyz, fromPivot), dot(u_pose[1].xyz, fromPivot), dot(u_pose[2].xyz, fromPivot)) + vec3(u_pose[0].w, u_pose[1].w, u_pose[2].w);
  }

  // How the camera sees a particle that went from "from" to "at" in this step: its stroke from where it
  // stood, through the camera of the frame before, to where it stands, through this one, cut where it
  // crosses the near plane; a particle that stood still on the screen draws its disc there. Writes the
  // stroke's ends and its distances into "did", what the loop hands on, and gives where the particle stands
  // as this camera sees it; false for a stroke that is not seen or lies off the picture. A move behind the camera
  // comes back with its distances below 0, for its second image alone
  bool seenStroke (vec3 from, vec3 at, inout Stepped did, out vec3 seenTo) {
    float pivot = s_holeDepth;
    vec3 fromPivot = vec3(from.xy, from.z - pivot);
    vec3 seenFrom = vec3(dot(u_poseFrom[0].xyz, fromPivot), dot(u_poseFrom[1].xyz, fromPivot), dot(u_poseFrom[2].xyz, fromPivot)) +
      vec3(u_poseFrom[0].w, u_poseFrom[1].w, u_poseFrom[2].w);
    seenTo = inView(at);
    // With a world line (lineOf) its primary image's ends stand where it stood when their light left
    // (step_retarded.ts): the end where the light this camera sees left it, the start where the light the camera
    // of the frame before saw did, solved from when the last step found it left (lightLeft). Without one no
    // image's time is kept.
    // A body born in place ("lineAge" its age, seenParticle's) is young while its primary's b is kept 0, and is
    // solved unseeded: while the light the camera sees left before its birth nature draws nothing of it, and its
    // stroke starts where it was born (retardedEnds). It is grown once its age passes both images' delays by two
    // frames' spans, past which a delay, which changes slower than the clock, does not catch it
    vec3 eye = vec3(s_vanishX, s_vanishY, s_focal);
    vec2 solve = lightLeft.xy;
    vec4 hole = vec4(0.0);
    if (did.retarded) {
      seeLine(seenTo, did);
      if (solve.y > 0.0) did.lineAge = -1.0;
      hole = imagingHole(did.lineAt, eye);
    }
    else lightLeft = vec4(0.0);
    // Both images' ends in one call of the retarded solve, its first round the primary's and its second the second
    // image's, which the stroke draws (did.secondTo, did.secondBack, did.secondKept): a card's compiler writes a
    // function out again wherever it is called, and the solve holds the light's time, Kerr's and the stepped past
    // (PAST_GLSL). The second is solved once the primary's stroke is seen, by the hole whose image it is as the
    // stroke picks it, where the stroke draws it: with a world line, while Ray Image draws and a hole stands in front,
    // where the picture's margin leaves the stroke. Each round reads, where the past is stepped, the motion its light
    // left with where the cursor then stands (pastSeen), which the light block and the stroke take, and that place,
    // which the light block climbs the image's light from
    int images = 1;
    for (int image = 0; image < images; image++) {
      vec3 to = vec3(0.0);
      vec3 back = vec3(0.0);
      vec3 frame = vec3(0.0);
      vec3 motion = vec3(0.0);
      vec3 left = vec3(0.0);
      if (did.retarded) {
        retardedEnds(did, hole, image > 0, solve, to, back);
        if (pastOn) {
          motion = pastSeen(frame);
          left = pastAt;
        }
        // An image whose solve met no root (imageLost) is not drawn, its kept solve none, so the next frame's starts
        // afresh from the place where it ends: the primary's stroke nothing, the second's ends on the camera's plane,
        // which the stroke draws no second image between
        if (imageLost) {
          if (image == 0) {
            lightLeft = vec4(0.0);
            return false;
          }
          to = vec3(0.0);
          back = vec3(0.0);
        }
        // An image whose solve ended past the growth's cone or at its line's reach (imagePastCone): no light of the place
        // it ended at is found to reach the camera, so nothing of it is drawn this frame, and the primary's time is kept,
        // from which the next frame's solve goes on (pastCone). Drawn there, its light took the time it was held at, some
        // 7 000 to 50 000 frames, and a shrinking space blued it past what a float holds (Expansion -0.1 to -1)
        if (imagePastCone) {
          if (image == 0) {
            lightLeft.xy = solve;
            return false;
          }
          to = vec3(0.0);
          back = vec3(0.0);
        }
      }
      if (image > 0) {
        if (to != vec3(0.0)) secondLeftAt = to * (pivot / s_focal);
        did.secondSolved = true;
        did.secondTo = to;
        did.secondBack = back;
        did.secondKept = solve;
        did.secondMotion = motion;
        did.secondFrame = frame;
        did.secondPlace = left;
        continue;
      }
      if (did.retarded) {
        lightLeft.xy = solve;
        if (did.lineAge >= 0.0) {
          if (solve.x > did.lineAge) return false;
          if (did.lineAge > max(solve.x, lightLeft.z) + 2.0 * did.lineSpan) did.lineAge = -1.0;
        }
        // What stood behind the camera when the light this camera sees left it is out of its primary image's view,
        // as a body that has flown past it: the near plane below cuts the stroke there and its share of the light
        seenTo = to * (pivot / s_focal);
        leftAt = seenTo;
        seenFrom = back * (pivot / s_focal);
      }
      // The move nearer than the near plane is cut away, and with it its share of the particle's light. A move wholly
      // past the near plane on the camera's far side shows nothing of its primary image, whose light passed the
      // camera, but a hole's second image of it, its light come round the hole, may stand in view (stroke): its ends
      // are taken through the camera's centre, at the picture's point opposite the place, which imageShift reads back
      // to the place by its depth below 0. Its disc is drawn as wide as a body's at its distance seen straight on, and
      // carries the light of the disc footprint gives the point opposite, the area its depth and its stretch off the
      // picture's middle give it: the second image's gain reads the place in that flat measure (imageGain), whose
      // stretch the area takes back, as in front, so the image carries its share of the inverse square of the distance
      // A body is cut no nearer than its own radius, half its width at the hole's depth (ownSize) in the scene's
      // measure, where the camera would stand inside it: its disc on the picture is then 2 focal lengths across at
      // most, where the near plane of one CSS pixel let it reach Size times the hole's depth (2 250 px at the
      // defaults, 6 000 at Size 4), every pixel of it shaded and blended by the stamp (F10's footprint).
      // A simplification, taken on the operator's standing word of 09.12.2026 (CLAUDE.md, "Working here": a
      // decision is taken as recommended), 15.12.2026. What it leaves out: the camera inside a body sees it all
      // round, its light on every pixel of the picture for the share of the frame it stays inside; that light is
      // cut away with the move. Where it stops holding: a body that passes within its own radius of the camera
      // (0.75 hole-depth CSS pixels at Size 1.5, 1.4 scene units at the defaults' depth and a 1600-pixel-wide
      // frame, where the plane stood at 1), which the flight's bodies do in passing; most at a large Size or a field
      // gathered at the camera, where each such body lit the whole frame.
      // What nature's law would cost: a blend of the whole frame into both trails' targets for every such body
      // (0.09 ms each at 1600 x 900 on the RTX 3070, read off Min Size 64 over the default field, 5 ms a step for
      // 77 million pixels; 2.2 s a frame for a field of 24 000 gathered there), or a pass
      // that sums their light for the composite, a texture unit of its own, none being free
      float near = max(NEAR, 0.5 * ownSize() * pivot / s_focal);
      float kept = 1.0;
      bool behind = did.retarded && seenFrom.z <= -NEAR && seenTo.z <= -NEAR && s_rayImage > 0.0 && s_frontAway > 0.0;
      if (!behind && (seenFrom.z < near || seenTo.z < near)) {
        if (seenFrom.z < near && seenTo.z < near) return false;
        float cut = (near - seenFrom.z) / (seenTo.z - seenFrom.z);
        if (seenFrom.z < near) {
          seenFrom = vec3(seenFrom.xy + (seenTo.xy - seenFrom.xy) * cut, near);
          kept = 1.0 - cut;
        } else {
          seenTo = vec3(seenFrom.xy + (seenTo.xy - seenFrom.xy) * cut, near);
          kept = cut;
        }
      }
${SEEN_BALL_GLSL}      vec2 vanish = vec2(s_vanishX, s_vanishY);
      vec2 start = seenFrom.xy * (s_focal / seenFrom.z) + vanish;
      vec2 end = seenTo.xy * (s_focal / seenTo.z) + vanish;
      vec2 away = vec2(seenFrom.z, seenTo.z) / (pivot / s_focal);
      vec3 disc = behind ? discOf(vec2(length(seenFrom), length(seenTo)) / (pivot / s_focal), vanish) : discOf(away, end);
      if (behind) disc.z *= length(seenFrom) * length(seenTo) * length(vec3((end - vanish) / s_focal, 1.0)) / (seenFrom.z * seenTo.z);
#if STEP_GROW
      // A shrinking space's camera moves in and sees the sky drawn in toward the hole (comovingTan): a place the straight
      // line puts past the picture's edge comes into it, so the stroke cuts it where the rays put it. Cut here, the
      // field showed in a rectangle 0.46 of the frame at Expansion -1, with straight edges
      else if (imageGrowth >= 0.0 && offPicture(start, end, disc.x)) return false;
#else
      else if (offPicture(start, end, disc.x)) return false;
#endif
      did.drawn = true;
      leftAt = seenTo;
      did.start = start;
      did.end = end;
      did.away = away;
      did.kept = kept;
      did.disc = disc;
      did.pastMotion = motion;
      did.pastFrame = frame;
      did.pastPlace = left;
      // The second image's round, where the stroke draws it (did.retarded, imaged, rayShare above 0): its hole the one
      // the stroke picks from the end as the picture's margin leaves it (the stroke's own cut, before imagedBy)
      vec4 mainHole = vec4(s_holeX, s_holeY, s_holeSeen, s_holeFront);
      vec4 secondHole = b_row(1, 0);
      if (!did.retarded || s_frontAway <= 0.0 || !(s_rayImage > 0.0 && !isClaimed(look)) || rayNear(mainHole, secondHole, s_rayImage) <= 0.0) continue;
      float margin = max(MIN_CLIP_MARGIN, disc.x * 0.5 + 2.0);
      vec2 low = vec2(-margin);
      vec2 high = vec2(s_width, s_height) + margin;
      if (!(away.y < 0.0) && (any(lessThan(start, low)) || any(greaterThan(start, high)) || any(lessThan(end, low)) || any(greaterThan(end, high)))) {
        vec2 delta = end - start;
        vec2 span = vec2(0.0, 1.0);
        if (!clipAgainst(-delta.x, start.x - low.x, span) || !clipAgainst(delta.x, high.x - start.x, span) ||
          !clipAgainst(-delta.y, start.y - low.y, span) || !clipAgainst(delta.y, high.y - start.y, span)) continue;
        end = start + delta * span.y;
        away = mix(away.xx, away.yy, span);
      }
      int which = imagedBy(end, away.y, mainHole, secondHole, eye);
      did.secondHole = which;
      hole = which == 0 ? mainHole : secondHole;
      solve = lightLeft.zw;
      images = 2;
    }
    return true;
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
    if (main.z <= 0.0) return second;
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

#if STEP_PAIR
  // A pair's hole is drawn where it stood when the light that shows it left it (layHolesSeen of camera_pose.ts), and the
  // matter in its own space by where that matter stands from the hole, both when its light left: the past of a body
  // there is counted in the hole's frame, the one that moves and falls with it, with the hole held where it is drawn.
  // So matter that keeps a place beside a hole keeps it beside the hole's shadow however the pair turns, and the light
  // that takes long to climb from near a horizon is carried on with the hole meanwhile. "centres" hold the two holes
  // where the frame ends, in the camera's measure, and are moved with the frame; the line's four vectors and the speed
  // the body keeps go into it by the share the place is the hole's own (ownSpace's measure), 0 half way to the other
  // hole and past it, where the past is the scene's. To the first order of the hole's speed over light's:
  // - the frame's axes stand turned by v x n / c against the scene's, n the way to the hole, as the sight of a moving
  //   hole is turned by its aberration (Terrell 1959; Penrose 1959);
  // - and its clock's now by v . x / c^2 a place x from the hole (retardedDelay takes it off the light's time).
  // A simplification, the operator's yes under the standing word of 09.12.2026, taken 27.12.2026. What it leaves out:
  // the squares of that speed and the hole's turn round the pair past the third order of the delay. Where it stops
  // holding: v^2 / c^2 of the matter's way from its hole, 1% of it for two equal holes 8 shadow radii apart and 8% where
  // their horizons meet. What nature's law would cost: the pair's metric stepped back with the body (pairMotion of
  // step_pair.ts), the step's own loop for a pair run backward for every image
  // Written of the line's vectors alone (ownLine), so a law runs it (scripts/laws/pair_sight.mjs): "at", the place where the
  // frame ends, its "speed", the "pull" on it and that one's "rate", and the speed it keeps ("kept", "pace" of its clock to
  // the frame's), by the "share" they are the hole's own: "centre" where the hole is, "stands" where it is drawn, "moving"
  // its speed, "fall" its acceleration, whose rate is -"turn2" of its speed. Hands back how far the frame is moved
  vec3 ownLine (inout vec3 at, inout vec3 speed, inout vec3 pull, inout vec3 rate, inout vec3 kept, float pace, float share, vec3 centre, vec3 stands,
    vec3 moving, vec3 fall, float turn2, float light) {
    vec3 moved = share * (stands - centre);
    vec3 axis = cross(moving, stands) * (share / (max(length(stands), 0.000001) * light));
    vec3 from = at - centre;
    at += moved + cross(axis, from);
    speed -= share * moving;
    speed += cross(axis, speed);
    pull -= share * fall;
    pull += cross(axis, pull);
    rate += (share * turn2) * moving;
    rate += cross(axis, rate);
    kept -= moving * (share * pace);
    kept += cross(axis, kept);
    return moved;
  }

  void inHoleFrame (inout Stepped did, inout vec3 centres[2], vec3 eye, float unit) {
    vec2 sizes = vec2(s_holeRadius * s_holeMass, b_size(1));
    vec3 apart = centres[1] - centres[0];
    vec2 far = vec2(length(did.lineAt - centres[0]), length(did.lineAt - centres[1]));
    int k = far.y * sizes.x < far.x * sizes.y ? 1 : 0;
    vec4 seen = k == 0 ? vec4(s_holeX, s_holeY, s_holeSeen, s_holeFront) : b_row(1, 0);
    float gap2 = dot(apart, apart);
    float reach = sqrt(gap2) * sizes[k] / (sizes.x + sizes.y);
    float share = ownShare(far[k] / max(reach, 0.000001));
    if (share <= 0.0 || seen.w <= 0.0) return;
    vec3 moves[2] = vec3[2](seenWay(bodyVel(0), unit), seenWay(bodyVel(1), unit));
    vec3 along = moves[1] - moves[0];
    // Kepler's turn of the two about each other, squared, and what it makes of the hole's place from their middle
    float turn2 = max(dot(along, along) - dot(along, apart) * dot(along, apart) / gap2, 0.0) / gap2;
    vec3 moving = moves[k];
    vec3 fall = apart * (turn2 * (k == 0 ? sizes.y : -sizes.x) / (sizes.x + sizes.y));
    vec3 stands = vec3((seen.xy - eye.xy) * (seen.w / eye.z), seen.w);
    float pace = did.lineSpeed == vec3(0.0) ? 0.0 : length(did.lineKept) / max(length(did.lineSpeed), 0.000001);
    vec3 moved = ownLine(did.lineAt, did.lineSpeed, did.linePull, did.lineRate, did.lineKept, pace, share, centres[k], stands, moving, fall, turn2, s_light);
    centres[0] += moved;
    centres[1] += moved;
    pastFall = share * fall;
    pastCarry = share * moving;
  }
#endif

  // The world line of the loop's scene's frame turned into the camera's measure through this frame's pose, the
  // body seen at "seen" (scene units) where the frame ends; and the cursor on its geodesic (PAST_GLSL) opened there
  // where the third order would leave its image half a pixel off: within PAST_NEAR r_s of a hole, where the delay
  // the image last took (lightLeft; with none the straight line's) reaches past half the line's reach, or where the
  // line's next term, its third over its second times its third, is half a pixel at the body's depth; while Gravity
  // pulls, Expansion is off or the camera moves with the growth, and the body keeps its speed (Inertia
  // above 0, or matter in orbit); and for what keeps none, whose flow the holes' reaches alone bend, where its past may
  // have been within one
  void seeLine (vec3 seen, inout Stepped did) {
    float unit = s_holeDepth / s_focal;
    did.lineAt = seen / unit;
    did.lineSpeed = seenWay(did.lineSpeed, unit);
    did.linePull = seenWay(did.linePull, unit);
    did.lineRate = seenWay(did.lineRate, unit);
    did.lineKept = seenWay(did.lineKept, unit);
    vec3 offset = vec3(u_pose[0].w, u_pose[1].w, u_pose[2].w);
    vec3 centres[2] = vec3[2](
      seenWay(did.lineFirst - vec3(0.0, 0.0, s_holeDepth), 1.0) / unit + offset / unit,
      seenWay(did.lineSecond - vec3(0.0, 0.0, s_holeDepth), 1.0) / unit + offset / unit);
#if STEP_PAIR
    if (b_size(1) > 0.0 && s_hasHole > 0.5 && s_light > 0.0) inHoleFrame(did, centres, vec3(s_vanishX, s_vanishY, s_focal), unit);
#endif
    pastOn = false;
#if STEP_DRIFT
    pastDrifts = false;
#endif
    pastShifted = false;
    // (and a hole in front of it, which McVittie's slice is read round)
    pastGrown = imageGrowth != 0.0 && s_holeSeen > 0.0;
#if STEP_SYSTEM
    // (the bodies of a star system pull with no hole too)
    if ((system_count > 0.0 ? system_gravity : s_gravityStrength * s_hasHole) <= 0.0 || (s_expansion != 0.0 && !pastGrown) || s_light <= 0.0) return;
#else
    if (s_gravityStrength <= 0.0 || s_hasHole < 0.5 || (s_expansion != 0.0 && !pastGrown) || s_light <= 0.0) return;
#endif
    // At Inertia 0 the flight's matter keeps no speed, and its past is the flow of its place (pastDrifts)
#if STEP_DRIFT
    pastDrifts = !(s_inertial > 0.5 || !isFlight(place));
    if (pastDrifts && s_expansion != 0.0) return;
    pastSwirl = seenWay(vec3(s_swirlX, s_swirlY, s_swirlZ), 1.0);
#else
    if (!(s_inertial > 0.5 || !isFlight(place))) return;
#endif
#if STEP_PAIR
    pastHoles = b_size(1) > 0.0 ? 2 : 1;
#endif
#if STEP_SYSTEM
#if !STEP_PAIR
    pastHoles = 1;
#endif
    if (s_hasHole < 0.5) pastHoles = 0;
#endif
    pastCentre = centres;
    pastShadow = vec2(s_holeRadius * s_holeMass, b_size(1));
    float reach = isFlight(place) ? s_gravityReach : 1.0e18;
    pastReach = vec2(reach, reach * b_size(1) / max(s_holeRadius, 0.000001));
    pastCapture = vec2(s_captureRadius, b_capture(1));
    bool near = false;
    float outside = 1.0e18;
    for (int k = 0; k < pastHoles; k++) {
      vec3 spin = bodySpin(k);
      pastSpin[k] = length(spin);
      pastAxis[k] = pastSpin[k] > 0.0 ? seenWay(spin, pastSpin[k]) : vec3(0.0);
      float apart = length(did.lineAt - pastCentre[k]);
      outside = min(outside, apart - pastReach[k]);
      near = near || (!pastDrifts && apart < PAST_NEAR * pastShadow[k] / SHADOW_RADII);
    }
    if (pastHoles < 2) pastSpin.y = 0.0;
    float shared = s_pivotAway / s_light;
    float back = (lightLeft.y > 0.0 ? max(abs(lightLeft.x), lightLeft.w > 0.0 ? abs(lightLeft.z) : 0.0) :
      abs(length(did.lineAt) / s_light - shared)) + did.lineSpan;
    float second = 0.5 * length(did.linePull) * back * back;
    float third = length(did.lineRate) * back * back * back / 6.0;
    float ratio = third / max(second, 1.0e-12);
    float seenBy = s_focal / max(did.lineAt.z, s_focal / s_holeDepth);
    pastOn = near || (pastDrifts && outside < back * length(did.lineSpeed)) || back > 0.5 * lineReach(did.lineSpeed, did.linePull, did.lineRate, s_light) || ratio >= 1.0 ||
      third * ratio * seenBy > 0.5;
    if (!pastOn) return;
    pastAt = did.lineAt;
    pastKept = did.lineKept;
#if STEP_SYSTEM
    systemOpens(pastAt, pastKept, back, seenBy);
#endif
    pastMoving = did.lineSpeed;
    pastS = 0.0;
    pastFar = 0.0;
    pastPieces = PAST_PIECES;
    if (!pastGrown) return;
    // The body where the frame ends stands on the step's slice, sliceFrames later by McVittie's clock than the camera's
    // moment there; its speed in the frame the record keeps it in, the static one below 0 (drift's w), which the step
    // hands over at a frame's start where the body stands (step_space_carry.ts): a body that crossed the turnaround
    // radius this frame keeps the comoving frame's, which read as the static's put its past elsewhere for that frame,
    // its image on another root, 5% of a body's strokes at Expansion -1
    pastMiddle = offset / unit;
    pastHole = vec4(s_holeX, s_holeY, s_holeSeen, s_holeFront);
    pastLead = sliceFrames(pastAt, pastHole, vec3(s_vanishX, s_vanishY, s_focal), s_light);
    pastS = -pastLead;
    pastStill = drift.w < 0.0;
  }
`
