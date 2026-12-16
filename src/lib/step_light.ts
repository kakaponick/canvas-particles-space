// Light: what the step does to the light of a particle it draws (field_step.ts joins it; the loops call
// it). The Doppler shift of its own motion as the observer at rest beside it counts it, along the way its
// light leaves it (the stroke turns it onto each image's ray), the climb out of a hole's well, a disc's heat, and the
// stretch of growing space. Each gives the share of the light kept and adds the doublings of its frequency
// to the stroke's shift, or a disc's heat to its heat, which the loop hands them ("shifted", "heat": the
// shift and the heat of what its loop hands on, Stepped in step_record.ts). A shift lights it by one law,
// shiftLight of shift_light.ts, which the step joins as every program that draws shifted light does. A disc's
// heat is the traced disc's text (DISC_HEAT_GLSL of disc_glsl.ts)
import { DISC_HEAT_GLSL } from './disc_glsl'
import { SHIFT_GLSL } from './shift_light'

// The laws of a body's shift that read no knob of the step: its motion as the observer at rest beside it
// counts it, the Doppler factor of that motion along the way its light leaves, and the climb out of a well
// at a Redshift and a Beaming handed in. The step joins them (LIGHT_GLSL), and so do the programs of the
// orbiting stars and the flows drawn as strokes (LINE_LIGHT_GLSL of line_shaders.ts), after SHIFT_GLSL and
// LEAST_CLIMB
export const MOTION_LIGHT_GLSL = `
  // A particle's motion as the observer at rest at its place measures it, the one by whose clock the climb
  // out of a hole's well is taken (climbed): "motion" is the speed its own clock counts, u in light's speed,
  // its part along a hole's radius dr / dtau in Schwarzschild's r. That observer's rule along the radius is
  // 1 / sqrt(1 - r_s / r) times r's and across it r's own, so of the motion's part along the radius ("from":
  // from the hole to the particle) it counts that many times as much: its Lorentz factor then is
  // sqrt(1 + u_t^2 + u_r^2 / (1 - r_s / r)), the body's energy over the root of the well (energySq). "well" is
  // the well there (wellOf; Kottler's in a growing space), held at LEAST_CLIMB, the least a horizon leaves
  // untaken; a hole of a pair moves at "holeMotion" (light's speed), which the part along its radius is
  // counted from, as the step counts a body's motion beside a hole (Galileo's sum; a hole's own boosted field
  // is E36's)
  vec3 heldStill (vec3 motion, vec3 from, float well, vec3 holeMotion) {
    float dist = length(from);
    if (dist <= 0.0) return motion;
    vec3 outward = from / dist;
    return motion + outward * (dot(motion - holeMotion, outward) * (inversesqrt(max(well, LEAST_CLIMB)) - 1.0));
  }

  // The doublings of its frequency the light of a body moving at "motion" is seen shifted by, as the observer
  // at rest beside it counts them (heldStill), toward the eye along "toEye" (a unit direction, the way its
  // light leaves it: the ray that reaches the eye, or with no ray the straight line): log2 of the Doppler
  // factor g = sqrt(1 - beta^2) / (1 - beta . n) = 1 / (gamma - u . n), with u the motion (gamma beta, which
  // has no limit) and gamma = sqrt(1 + u^2). The caller raises it to Doppler; light that comes in g times
  // bluer comes in g^Beaming times brighter (shiftLight). Written with no difference of near numbers: where
  // the body comes toward the eye, gamma^2 - (u . n)^2 = 1 + u_perp^2 makes it (gamma + u . n) / (1 +
  // u_perp^2), so a fall near a horizon, u some 32 times light's at LEAST_CLIMB, keeps its digits either way
  float motionShift (vec3 motion, vec3 toEye) {
    float uu = dot(motion, motion);
    float gamma = sqrt(1.0 + uu);
    float along = dot(motion, toEye);
    if (along <= 0.0) return -log2(gamma - along);
    return log2((gamma + along) / (1.0 + max(uu - along * along, 0.0)));
  }

  // What the climb out of a hole's well does to the light of a particle whose clock, if it did not turn
  // against space there, would run "climb" times as fast as a far camera's, squared: 1 - r_s / r round a hole
  // that does not spin (climbed), Sigma Delta / A round one that does (kerrLapse). Its light arrives the root
  // of it times redder, to the power of Redshift: those doublings of its frequency, held at four, are added to
  // the stroke's shift, "shifted", held at LEAST_CLIMB, the least a horizon leaves untaken, and it keeps
  // shiftLight of them, the climb squared at Redshift 1 and Beaming 4, so what nears a horizon reddens as it
  // fades. Its light is the climb to the power Redshift times Beaming over 2, taken whole where that is 2,
  // with no power taken. "redshift" and "beam" are the knobs the caller's light is shifted by
  float climbedAt (float climb, float redshift, float beam, inout float shifted) {
    shifted += redshift * 0.5 * log2(max(climb, LEAST_CLIMB));
    float power = 0.5 * redshift * beam;
    if (power == 2.0) return climb * climb;
    return climb > 0.0 ? shiftLight(redshift * 0.5 * log2(climb), beam) : 0.0;
  }

  // The doublings the turn of the observer who counts a body's motion round a spinning hole adds to its light
  // leaving along "toEye" (kerrSeen's "frame"): log2(1 + frame . n), 0 with no spin. Light that turns so far
  // against space that it has no energy far away never reaches the eye; a way handed in that has it so (the
  // straight line, or a still hole's ray, near a horizon) is held at LEAST_CLIMB, the least a horizon leaves.
  // The way each image's light leaves round a spin is Kerr's ray of its pixel as that observer sees it (kerrLeaving of
  // behind_glsl.ts, F40).
  // The step's and the orbiting stars' (starLight of line_shaders.ts, their frame kerrSeen's of shift_light.ts)
  float framed (vec3 frame, vec3 toEye) {
    return frame == vec3(0.0) ? 0.0 : log2(max(1.0 + dot(frame, toEye), LEAST_CLIMB));
  }
`

// The most doublings a stretch of the field's light blues it by, and the most doublings of light it multiplies it by
// (stretched below): what a float holds, 2^64 past which a stroke's light, a product of a few such, nears a float's
// 2^128 and goes infinite
const STRETCH_MOST = 64

export const LIGHT_GLSL = `${SHIFT_GLSL}
${MOTION_LIGHT_GLSL}
  // The climb of a particle of the step (climbedAt), at Redshift and Beaming
  float climbedBy (float climb, inout float shifted) {
    return climbedAt(climb, s_gravityRedshift, s_particleBeam, shifted);
  }

  // The climb out of the well of a hole that does not spin, for a particle at "dist" from a hole whose shadow
  // is "shadow" across (the same unit), its well's "lift": the well a body at rest there climbs out of (wellOf),
  // 1 - r_s / r at no growth, the shadow's radius being SHADOW_RADII Schwarzschild radii, nature's
  float climbed (float dist, float shadow, float lift, inout float shifted) {
    return climbedBy(wellOf(dist, shadow, lift), shifted);
  }

  // The climb out of a pair's field (F34): light climbs out of the pair's metric, g = sqrt(-g_00 at the source /
  // -g_00 at the camera), and -g_00 of two holes is the product of each hole's own well with the terms the two share
  // (pairPull's lapseSq, step_pair.ts): Einstein, Infeld and Hoffmann's interaction, r_s1 r_s2 / (2 d) (1 / r1 + 1 /
  // r2), and the gauge's term, -r_s1 r_s2 / 2 ((n1 . n2)(1 / r1^2 + 1 / r2^2) + e . n1 / r1^2 - e . n2 / r2^2), e the
  // line from the main hole to the second ("line", a unit, "gap" long), "from1" and "from2" the place from each hole,
  // "sizes" their r_s, all in one unit. "own" is the product of the holes' own wells as a body's observer takes them
  // (wellOf, kerrLapse; round a pair that moves or spins in each hole's own frame, F47, whose boosts count the holes'
  // velocities, so the metric's terms of them are not taken twice), "carried" what the holes' accelerations add,
  // -(r_s / 2)(n . w) / c^2 of each (E36), which no boost counts. Inside a horizon (own 0) nothing climbs out; at one
  // the pair's first post-Newtonian lapse stands some r_s2 / (2 d) above 0, held at LEAST_CLIMB by climbedBy past it.
  // The camera's climb is the same metric's (pairMetric of pair_metric.ts, cameraClimb in scene.ts), so a body at rest
  // beside the camera is seen unshifted
  float pairLapse (float own, float carried, vec3 from1, vec3 from2, vec3 line, float gap, vec2 sizes) {
    if (own <= 0.0) return 0.0;
    float r1 = max(length(from1), 0.000001);
    float r2 = max(length(from2), 0.000001);
    float across = 0.5 * sizes.x * sizes.y;
    float inverseSq = 1.0 / (r1 * r1) + 1.0 / (r2 * r2);
    float shared = across / max(gap, 0.000001) * (1.0 / r1 + 1.0 / r2) -
      across * (dot(from1, from2) / (r1 * r2) * inverseSq + dot(line, from1) / (r1 * r1 * r1) - dot(line, from2) / (r2 * r2 * r2));
    return max(own + shared + carried, 0.0);
  }

  // heldStill's twin round a hole that spins (F28): a particle's motion as the observer who turns with space
  // beside it counts it, the one by whose clock the climb out of that hole's well is taken (kerrLapse, alpha^2
  // = Sigma Delta / A). "motion" is the speed the step keeps, Kerr's w in light's speed: along the radius dr /
  // ds, ds = (r^2 / Sigma) dtau, round the axis L / (r sin(theta)) and along theta p_theta / r (kerrHeld reads
  // the body's constants off it so). That observer counts u along the radius sqrt(Sigma / Delta) dr / dtau,
  // along theta p_theta / sqrt(Sigma) and round the axis L / sqrt(g_phi_phi), so each part of the motion
  // against the hole ("holeMotion", as heldStill counts it) is r^2 / sqrt(Sigma Delta), r / sqrt(Sigma) and r
  // sqrt(Sigma / A) times as large; the turn of space that carried the body is that observer's own, and no part
  // of it. 1 / sqrt(1 - r_s / r) along the radius and the rest as kept at no spin, heldStill's. "from" is the
  // hole to the particle, "schwarzschild" the hole's r_s in its unit, "axis" the spin's unit axis, held no
  // nearer than the nearest a horizon takes (leastCapture), as Kerr's terms are. The observer itself moves
  // round the axis against the far camera's frame at omega sqrt(g_phi_phi) / alpha = a r sin(theta) / (Sigma
  // sqrt(Delta)) of light's speed, which is added to "frame" (in the step's directions, as "motion"): a photon
  // of energy 1 far away it sends along n comes to it 1 / (alpha + omega sqrt(g_phi_phi) n_phi) as energetic,
  // so its light leaves (1 + frame . n) times bluer than alpha alone has it (framed)
  vec3 kerrSeen (vec3 motion, vec3 from, float schwarzschild, vec3 axis, float spin, vec3 holeMotion, inout vec3 frame) {
    float dist = length(from);
    if (dist <= 0.0) return motion;
    float a = 0.5 * spin;
    float a2 = a * a;
    vec3 outward = from / dist;
    float r = max(dist / schwarzschild, leastCapture(spin));
    float r2 = r * r;
    float cosTheta = dot(outward, axis);
    float sinSq = max(1.0 - cosTheta * cosTheta, 0.0);
    float sigma = r2 + a2 * cosTheta * cosTheta;
    float delta = r2 - r + a2;
    float big = (r2 + a2) * (r2 + a2) - a2 * delta * sinSq;
    // round: the way the hole turns, its length sin(theta)
    vec3 round = cross(axis, outward);
    vec3 own = motion - holeMotion;
    float alongR = dot(own, outward);
    float alongRound = sinSq > 0.000001 ? dot(own, round) / sinSq : 0.0;
    vec3 polar = own - outward * alongR - round * alongRound;
    float rootSigma = sqrt(sigma);
    frame += round * (a * r / (sigma * sqrt(delta)));
    return motion + outward * (alongR * (r2 * inversesqrt(sigma * delta) - 1.0)) + round * (alongRound * (r * rootSigma * inversesqrt(big) - 1.0)) +
      polar * (r / rootSigma - 1.0);
  }

  // The motion "motion" (u, in light's speed) a body of the flight keeps in McVittie's comoving frame "frame" round a
  // lone still hole (comoving, E61), "from" the hole, as the far clock's own observer there counts it, the one the
  // climb above is taken by: at rest within the turnaround radius, where it climbs the well, and past it the free fall
  // that leaves the radius at rest, whose clock is the far one, so its climb is 1 (climbed). Boosted along the radius
  // by that observer's speed against the frame, beta: so the body's clock runs 1 / gamma of that observer's, as
  // comovingClock has it, and its light goes on through the radius as the body is handed over (handOver)
  vec3 comovingSeen (vec3 motion, vec3 from, vec4 frame) {
    vec3 outward = normalize(from);
    float along = dot(motion, outward);
    float gamma = sqrt(1.0 + dot(motion, motion));
    return motion + outward * (inversesqrt(max(1.0 - frame.y * frame.y, 0.000001)) * (along - frame.y * gamma) - along);
  }

  // The motion of a body of a pair that moves or spins (F47), in light's speed in the camera's frame, as the
  // observers beside the holes count it, from its 4-velocity (c T, u) in the pair's coordinates ("u", "time" T)
  // and its place from each hole in that hole's own frame ("fromFirst", "fromSecond"; ownPlace), the holes' boosts
  // ("boostFirst", "boostSecond"; ownBoostOf), shadows, lifts, spins ("spun", chi) and unit axes. Near a moving
  // hole alone the metric is its own boosted (E36), so the observer beside it is that of its own metric in its
  // frame, where the body moves at u' and dt' / dtau (ownSpeedOf, ownTimeOf): round a hole that does not spin the
  // observer at rest there, who counts u' so (heldStill); round one that spins, the observer who turns with space
  // there (F28), who counts Kerr's w of u' and dt' / dtau so (kerrBeside, kerrSeen), its own turn round the axis
  // against the hole's far frame added to "frame" (framed shifts the light by it). That observer's own motion with
  // the hole carries what it counts into the camera's frame, a boost (labSpeedOf), so a body at rest in the frame
  // is seen moving as the hole does. The other hole's observer counts what that carries along its own radius
  // beside its motion (heldStill), round a spinning other hole and round its axis too (kerrSeen), as round a
  // still pair. The coordinates' u, less the hole's velocity as heldStill counts it, kept gamma beta c (dt' / dtau
  // - 1) along the hole's motion: a body falling from rest 4 r_s from a hole of the default pair (0.110 c) was
  // seen 2.0 c faster at its floor and 0.08 c at 2 r_s; and round a spinning hole the coordinates' u was handed to
  // kerrSeen as w, which it is not, and its velocity added by Galileo's sum inside its floor (E66). "otherwise"
  // where no well counts in a float; "frame" is set where one does.
  // A simplification, taken on the operator's standing word of 09.12.2026 (CLAUDE.md, "Working here": a decision is
  // taken as recommended), 13.12.2026, F47 of docs/physics_plan.md. What it leaves out: the shift a moving pair's
  // field gives light on its way out, its metric changing under the ray as the holes move, which no observer
  // beside a body holds where neither hole's well is the whole of it; the step takes each hole's frame by the
  // fourth power of its well's depth there, 1 / alpha^2 - 1 (1 / (1 - r_s / r) - 1 round a hole that does not
  // spin), against the other's: the nearer hole's frame alone near it, the two frames' mean where both wells are as
  // deep, a body's motion and the observer's turn going smoothly from one to the other. And round a spinning moving
  // hole the turn of its observer is read along the way the light leaves in the camera's frame, not in the hole's,
  // where the light leaves along a way aberrated by the hole's beta. Where it stops holding: between the holes,
  // where the farther well is a share of the nearer's; there the two frames part by some 2 beta (T - 1), 0.06 c in
  // the middle of the default pair for a body at rest in the coordinates, and the mean is off by up to half of it;
  // near a hole by the other's well times beta, 0.01 c round the default pair; and the turn's 1 + frame . n off by
  // up to beta |frame|, 0.017 at 2 r_s in the equator of a hole spinning at 0.9 of the default pair, more toward its
  // floor, where the climb leaves the light some 3e-4 of itself [inferred: from the frames' boosts and Kerr's
  // metric alone, not measured]. What nature's law would cost: the light's frequency followed along its ray
  // through the pair's metric as the holes move, a ray solved for every particle a frame, Ray Image's solve
  // (imageShift) with the metric's time in it, where a pair with Ray Image off is to take no more time than before;
  // the turn alone, the holes' boosts carried into the stroke and the way of each image's light aberrated into the
  // nearer hole's frame there (rayShift)
  vec3 pairSeen (vec3 u, float time, vec3 fromFirst, vec3 fromSecond, vec4 boostFirst, vec4 boostSecond, vec2 shadows, vec2 lifts,
    vec2 spun, vec3 axisFirst, vec3 axisSecond, float light, vec3 otherwise, inout vec3 frame) {
    vec3 froms[2] = vec3[2](fromFirst, fromSecond);
    vec4 boosts[2] = vec4[2](boostFirst, boostSecond);
    vec3 axisOf[2] = vec3[2](axisFirst, axisSecond);
    vec3 seen = vec3(0.0);
    vec3 turned = vec3(0.0);
    float weights = 0.0;
    for (int k = 0; k < 2; k++) {
      int o = 1 - k;
      float dist = length(froms[k]);
      float schwarzschild = shadows[k] / SHADOW_RADII;
      vec3 own = ownSpeedOf(u, time, boosts[k], light);
      vec3 turn = vec3(0.0);
      vec3 near;
      float well;
      if (spun[k] > 0.0) {
        well = max(kerrLapse(dist / schwarzschild, dot(froms[k], axisOf[k]) / max(dist, 0.000001), spun[k]), LEAST_CLIMB);
        vec3 w = kerrBeside(froms[k], own, ownTimeOf(u, time, boosts[k], light), axisOf[k], spun[k], schwarzschild, light);
        near = kerrSeen(w / light, froms[k], schwarzschild, axisOf[k], spun[k], vec3(0.0), turn);
      } else {
        well = max(wellOf(dist, shadows[k], lifts[k]), LEAST_CLIMB);
        near = heldStill(own / light, froms[k], well, vec3(0.0));
      }
      near = labSpeedOf(near, sqrt(1.0 + dot(near, near)), boosts[k], 1.0);
      if (spun[o] > 0.0) near = kerrSeen(near, froms[o], shadows[o] / SHADOW_RADII, axisOf[o], spun[o], boosts[o].xyz, turn);
      else near = heldStill(near, froms[o], wellOf(length(froms[o]), shadows[o], lifts[o]), boosts[o].xyz);
      // The well's depth, 1 / well - 1, written with no difference of near numbers where it has a closed form: far
      // from both holes 1 / well is 1 and a few hundredths, and its difference with 1 kept some 3e-6 of it in a
      // float, 1.2e-5 at the fourth power, which the mean of two frames' motions of opposite signs carried to 1.8e-4
      // of what it gives (the mirror row pairSeen on the card, 14.12.2026). Beside a hole that does not spin and
      // does not grow it is 1 / (r - 1), r in its r_s; beside a spinning one (1 - alpha^2) / alpha^2, A - Sigma Delta
      // being r (r^2 + a^2), so r (r^2 + a^2) / (Sigma Delta); in a growing space, and at LEAST_CLIMB, as it stands
      float deep = 1.0 / well - 1.0;
      if (well > LEAST_CLIMB) {
        float r = dist / schwarzschild;
        if (spun[k] > 0.0 && s_spinGrowth <= 0.0) {
          float a = 0.5 * spun[k];
          float up = dot(froms[k], axisOf[k]) / max(dist, 0.000001);
          deep = r * (r * r + a * a) / ((r * r + a * a * up * up) * (r * r - r + a * a));
        } else if (spun[k] <= 0.0 && lifts[k] <= 0.0) {
          deep = 1.0 / (r - 1.0);
        }
      }
      deep *= deep;
      deep *= deep;
      seen += near * deep;
      turned += turn * deep;
      weights += deep;
    }
    if (!(weights > 0.0)) return otherwise;
    frame = turned / weights;
    return seen / weights;
  }

  // What the camera's own climb out of the holes' wells does to all it sees: it stands at rest where its clock
  // runs slower than a far one's, so every light reaches it s_cameraClimb doublings bluer, whichever way it
  // comes (worked out once a frame on the main thread, restWell and climbSeen of shift_light.ts, to the power
  // of Redshift as climbedBy's). Adds them to the stroke's shift, "shifted", and gives the share of the light
  // kept, shiftLight of them
  float seenClimbing (inout float shifted) {
    shifted += s_cameraClimb;
    return shiftLight(s_cameraClimb, s_particleBeam);
  }

${DISC_HEAT_GLSL}

  // What Disc Heat does to the light of matter in orbit whose heat is "doublings" of the disc's hottest: the
  // gas is a black body, its heat that many doublings of Disc Temperature to the power of Orbit Heat. Its
  // whole light goes as the fourth power of its heat, which this gives; its colour is the black body's at the
  // heat seen, the heat it keeps in "heat" times the stroke's shift, which the stroke reads (heatColor)
  float heated (float doublings, inout float heat) {
    heat = s_fieldOrbitHeat * doublings;
    return exp2(4.0 * heat);
  }

  // The doublings of its frequency the light of the field's matter, the flight's and that in orbit, is stretched by
  // on its way through growing space to the camera that moves with the growth, its light having taken "time" 60 Hz
  // frames to come (E9; the stars, the flows and the traced disc by grownPerPixel of shift_light.ts). Space
  // grows at one steady H, Expansion (s_expansion, a 60 Hz frame's share), so its scale goes as a(t) = e^(H t), and
  // light between two places that move with the growth arrives a(now) / a(then) = e^(H time) longer in wave: 1 + z =
  // e^(H time), -H time / ln 2 doublings. "time" is by de Sitter's cosmic clock, which past a still hole's turnaround
  // radius is the far one, and McVittie's along the image's path while the camera moves with the growth round a lone
  // still hole (mcVittieTime, F41). In flat space it is Hubble's law, z = H d / c for a small z, and exactly 1 + z =
  // 1 + H d / c, d the place's distance now. Bluer by as much while space shrinks, H below 0. Far Redshift is a
  // multiple of the doublings, of ln(1 + z), which is z for a small z: 1 the real thing, and a shrinking space's blue
  // never passes 1 + z = 0. Its light goes as shiftLight, as any shift's does. Gives the share of the light kept and
  // adds the doublings to the stroke's shift, "shifted". Near a shrinking space's cone, whose light took ever longer
  // to come, the blue grows without bound; what a float holds stops it: the doublings at ${STRETCH_MOST}, past which a
  // body's colour seen is the black body's at its hottest (Rayleigh and Jeans's), and the light they multiply by at
  // 2^${STRETCH_MOST}, past the 2^17 a trail's half float holds (TRAIL_MOST of particle_renderer.ts) by more than any share
  // its stroke is laid at takes back, so no stroke's light, colour or second image is infinite
  float stretched (float time, inout float shifted) {
    float shift = min(-s_expansionRedshift * s_expansion * time * 1.44269504, ${STRETCH_MOST.toFixed(1)});
    shifted += shift;
    return shiftLight(min(shift, ${STRETCH_MOST.toFixed(1)} / max(s_particleBeam, 1.0)), s_particleBeam);
  }
`
