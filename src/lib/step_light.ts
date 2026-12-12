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
`

export const LIGHT_GLSL = `${SHIFT_GLSL}
${MOTION_LIGHT_GLSL}
  // The climb of a particle of the step (climbedAt), at Redshift and Beaming
  float climbedBy (float climb, inout float shifted) {
    return climbedAt(climb, s_redshift, s_beam, shifted);
  }

  // The climb out of the well of a hole that does not spin, for a particle at "dist" from a hole whose shadow
  // is "shadow" across (the same unit), its well's "lift": the well a body at rest there climbs out of (wellOf),
  // 1 - r_s / r at no growth, the shadow's radius being SHADOW_RADII Schwarzschild radii, nature's
  float climbed (float dist, float shadow, float lift, inout float shifted) {
    return climbedBy(wellOf(dist, shadow, lift), shifted);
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

  // What the camera's own climb out of the holes' wells does to all it sees: it stands at rest where its clock
  // runs slower than a far one's, so every light reaches it s_cameraClimb doublings bluer, whichever way it
  // comes (worked out once a frame on the main thread, restWell and climbSeen of shift_light.ts, to the power
  // of Redshift as climbedBy's). Adds them to the stroke's shift, "shifted", and gives the share of the light
  // kept, shiftLight of them
  float seenClimbing (inout float shifted) {
    shifted += s_cameraClimb;
    return shiftLight(s_cameraClimb, s_beam);
  }

${DISC_HEAT_GLSL}

  // What Disc Heat does to the light of matter in orbit whose heat is "doublings" of the disc's hottest: the
  // gas is a black body, its heat that many doublings of Disc Temperature to the power of Orbit Heat. Its
  // whole light goes as the fourth power of its heat, which this gives; its colour is the black body's at the
  // heat seen, the heat it keeps in "heat" times the stroke's shift, which the stroke reads (heatColor)
  float heated (float doublings, inout float heat) {
    heat = s_heat * doublings;
    return exp2(4.0 * heat);
  }

  // The doublings of its frequency the light of the flight's matter "away" from the camera is stretched
  // by on its way through growing space: 1 + z = 1 + Far Redshift times its share of Field Depth, Hubble's
  // law for light (z = H d / c), bluer by as much while space shrinks. Its light goes as shiftLight, as any
  // shift's does. Gives the share of the light kept and adds the doublings to the stroke's shift, "shifted"
  float stretched (float away, inout float shifted) {
    float shift = (s_expansion > 0.0 ? -1.0 : 1.0) * log2(1.0 + s_farRedshift * clamp(away / s_farZ, 0.0, 1.0));
    shifted += shift;
    return shiftLight(shift, s_beam);
  }
`
