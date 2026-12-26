// McVittie's clock and comoving line, by which the field's images are seen while the camera moves with the growth
// (docs/scene/comoving_camera.md).
// - In a shrinking space (imageGrowth below 0) McVittie's metric at a steady H below 0 is Kottler's sliced the other
//   way in time: the same laws with g below 0, the step's far clock turned with it (sliceLead).
// - field_step.ts joins it before step_past.ts, whose stepped past reads it, and step_retarded.ts's text after it; the
//   laws' stand-ins take it with RETARDED_GLSL.
// - Reads imageMass and imageGrowth (behind_glsl.ts: the comoving camera's lighter hole and growth), s_holeLift and
//   s_holeTurn.
import { SHADOW_RADII } from './units'

// A shrinking space's reach back along a comoving line, in the growth's time r_s / (c |g|): the line taken back moves
// out, so no horizon ends the solve. At four artanh(s) has grown by two, the place some fifty times as far out; a bound
// of the shader's numbers, not nature's
const TURNED_REACH = 4

export const MCVITTIE_PAST_GLSL = `
  // McVittie's comoving line round the still hole, dR / dt = g R s, t McVittie's clock, along which artanh(s) moves by
  // g t / 2 (twin: comovingPast of lens_trace.ts). Returns the 1 / R that a place now at 1 / R = "now" stood at "back"
  // r_s / c before; the horizon (1) where its line goes back no farther. artanh(s) = ln((1 + s)^2 / now) / 2 and 1 -
  // tanh^2(a) = 4 e^-2a / (1 + e^-2a)^2: no difference of near numbers far off
  float comovingPast (float now, float back) {
    float s = sqrt(max(1.0 - now, 0.0));
    float rapidity = 0.5 * log((1.0 + s) * (1.0 + s) / max(now, 1.0e-30)) - 0.5 * imageGrowth * back;
    if (rapidity <= 0.0) return 1.0;
    float grown = exp(-2.0 * rapidity);
    return 4.0 * grown / ((1.0 + grown) * (1.0 + grown));
  }

  // dt / dR of McVittie's time across the far clock's slice, at "r" r_s from the hole, growth g (|imageGrowth|): what
  // that slice leads McVittie's by along the radius (twin: sliceLead of lens_trace.ts). "turn" is the turnaround
  // radius, "lift" how far it stands past the photon sphere. Within it the far clock is Kottler's static time: gR / (s
  // f). Past it, the time of a free fall from rest there, energy e = sqrt(lift / turn): (s^2 - e^2) / (e s (e g R + s
  // sqrt(e^2 - f))), which meets the first at the turnaround radius and holds no 1 / f
  vec4 sliceTerm (vec4 r, float lift, float turn, bool within, float g) {
    vec4 s2 = max(1.0 - 1.0 / r, vec4(0.000001));
    vec4 s = sqrt(s2);
    vec4 gr = g * r;
    vec4 f = s2 - gr * gr;
    if (within) return gr / (s * max(f, vec4(0.000001)));
    float e2 = lift / turn;
    float e = sqrt(e2);
    return (s2 - e2) / (e * s * (e * gr + s * sqrt(max(e2 - f, vec4(0.0)))));
  }

  // How much later by McVittie's clock, in r_s / c, the step's slice of the frame's end stands at "far" r_s from the
  // hole than at the camera, "camera" r_s from it (twin: sliceLead of lens_trace.ts). The far clock is t_far = e t +
  // k(R), t McVittie's time, so on a slice t_far = T, t - t_camera = (k(camera) - k(far)) / e, the integral of
  // sliceTerm from "far" to "camera". Gauss-Legendre at eight points: within the turnaround radius in ln(R - R_h),
  // where sliceTerm goes as 1 / (R - R_h), R_h the hole's horizon in the growth (s = g R, two Newton steps from r_s);
  // past it in ln R. In a shrinking space the step's far clock is the growing one's with time turned (comoving of
  // step_expansion.ts: its observer comes in to the turnaround radius and rests there): the lead of |g|, negated
  float sliceLead (float far, float camera, float lift, float turn) {
#if STEP_GROW
    if (imageGrowth == 0.0 || lift <= 0.0) return 0.0;
    float g = abs(imageGrowth);
    float g2 = g * g;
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
      lead += 0.5 * span * (dot(w, a * sliceTerm(horizon + a, lift, turn, true, g)) + dot(w, b * sliceTerm(horizon + b, lift, turn, true, g)));
    }
    if (high > turn) {
      float zl = log(max(low, turn));
      float span = log(high) - zl;
      vec4 a = exp(zl + span * x);
      vec4 b = exp(zl + span * y);
      lead += 0.5 * span * (dot(w, a * sliceTerm(a, lift, turn, false, g)) + dot(w, b * sliceTerm(b, lift, turn, false, g)));
    }
    return (far < camera ? lead : -lead) * sign(imageGrowth);
#else
    return 0.0;
#endif
  }

  // sliceLead in frames; "at" in the camera's measure, from the camera; "hole" is taken as the comoving camera's
  // lighter one (imageMass), at the step's lift
  float sliceFrames (vec3 at, vec4 hole, vec3 eye, float light) {
    vec3 centre = vec3((hole.xy - eye.xy) * (hole.w / eye.z), hole.w);
    float unit = hole.z * hole.w * imageMass / (eye.z * ${SHADOW_RADII.toFixed(8)});
    return sliceLead(length(at - centre) / unit, length(centre) / unit, s_holeLift, s_holeTurn) * unit / light;
  }

  // Frames back from the camera's moment at which the comoving line of "at" (camera's measure) leaves the hole's
  // horizon, by McVittie's clock: 2 artanh(s) / g r_s / c (comovingPast) less the slice's lead there (sliceFrames),
  // never below 0. No solved delay reaches past it. A shrinking space's line leaves no horizon (taken back it moves
  // out): TURNED_REACH of the growth's time instead
  float growthReach (vec3 at, vec4 hole, vec3 eye, float light) {
#if STEP_GROW
    vec3 centre = vec3((hole.xy - eye.xy) * (hole.w / eye.z), hole.w);
    float unit = hole.z * hole.w * imageMass / (eye.z * ${SHADOW_RADII.toFixed(8)});
    if (imageGrowth < 0.0) return max(${TURNED_REACH.toFixed(1)} / -imageGrowth * unit / light - sliceFrames(at, hole, eye, light), 0.0);
    float now = min(unit / max(length(at - centre), 0.000001), 1.0);
    float s = sqrt(1.0 - now);
    return max(log((1.0 + s) * (1.0 + s) / max(now, 1.0e-30)) / imageGrowth * unit / light - sliceFrames(at, hole, eye, light), 0.0);
#else
    return 0.0;
#endif
  }


  // McVittie time between the camera's moments of two frames, "span" frames of the step's far clock. The camera's
  // moment is read on the slice t_far = e t + k(R) (sliceLead) where the camera stands, at the same distance D from the
  // hole every frame (the scene holds the comoving camera's D); at a fixed R the slice moves span / e of McVittie's
  // clock, e = sqrt(lift / turn), in a shrinking space too (its time turned). Not the comoving line's span pace / s:
  // against it a carried body's slice lead (sliceFrames) changes by span (pace / s - 1 / e) a frame, so each frame's
  // stroke starts that much later on the line than the last one ended (1 / e is 1.46 at Expansion -1): a shrinking
  // space's dashes (scripts/laws/rays.mjs). With no growth or no hole in front of the camera, span itself
  float cameraSpan (float span, vec4 hole, vec3 eye) {
#if STEP_GROW
    if (imageGrowth == 0.0 || hole.z <= 0.0 || s_holeLift <= 0.0) return span;
    return span * sqrt(s_holeTurn / s_holeLift);
#else
    return span;
#endif
  }

  // The next time of a solve by a place past the cone: its light time "lost" (MCVITTIE_LOST) or more, none of its light
  // reaching the camera (mcVittieTime). Places nearer the camera along the line than the cone's edge send no light,
  // those past it do: the edge is bracketed, the solve held within the line's reach.
  // - Lost at "s1" ("d1"): halfway on toward "reach", where the line leaves the hole's horizon (growthReach).
  // - Found at "s1" beside a lost one at "s0" ("before": s0's time is one this frame's solve found): "d1" where it lies
  //   on from "s1", else no nearer the lost one than halfway.
  // - Otherwise none (below -1e29).
  float pastCone (float s0, float d0, float s1, float d1, float lost, float reach, bool before) {
    if (d1 >= lost) return 0.5 * (s1 + reach);
    if (before && d0 >= lost) return d1 >= s1 ? d1 : max(d1, 0.5 * (s0 + s1));
    return -1.0e30;
  }

  // One round of the light-time solve's bracket (retardedDelay, while the camera moves with the growth); gives the next
  // place. "s" frames back, "d" its light time in frames, "b" its b, "slope" the secant's, "cone" pastCone's next time;
  // "gone": the place's light is lost (none reaches the camera, its time without end).
  // - False position on f = d - s, the root at 0, with Illinois: the end kept twice running has its weight halved
  //   ("weight" of lo and hi). "lo" keeps the side with f above 0, "hi" the side below (z 1 once found, 2 a lost place,
  //   halved toward); "best" the place nearest its root (x, |f|, its b).
  // - Until both sides are found: pastCone's step, or the secant's one half again.
  // - Not the secant alone. In a shrinking space, its slope near 1, it sent the end 2 to 900 frames off a root its own
  //   round stood within half a frame of, and six rounds with the slope held under 0.5 left 43% of the images at
  //   Expansion -1 unconverged; eight rounds of the bracket leave 2 to 3% there, 0.2% at -0.1 and -0.3 and none at -3.
  //   Those left are places whose light time stays above their own frames wherever the rounds went: no light of theirs
  //   reaches the camera (comovingLightTime's ln of a negative).
  // - In a growing space three rounds of the secant left a newborn's image up to 20% of its time off the law's root on
  //   its first frame (the mirror row retardedDelay), and one round from a seed left every image a third to all of it
  //   off, frame after frame.
  float bracketRound (float s, float d, float b, float slope, float reach, float cone, bool gone, inout vec3 lo, inout vec3 hi, inout vec2 weight, inout vec3 best, inout bool lastUp) {
    if (gone) {
      lo = vec3(s, 0.0, 2.0);
      lastUp = true;
      return hi.z > 0.0 ? 0.5 * (s + hi.x) : cone;
    }
    float f = d - s;
    if (abs(f) < best.y) best = vec3(s, abs(f), b);
    bool up = f >= 0.0;
    if (up) {
      if (lastUp) weight.y *= 0.5;
      lo = vec3(s, f, 1.0);
      weight.x = 1.0;
    }
    else {
      if (!lastUp) weight.x *= 0.5;
      hi = vec3(s, f, 1.0);
      weight.y = 1.0;
    }
    lastUp = up;
    if (lo.z > 1.5 && hi.z > 0.0) return 0.5 * (lo.x + hi.x);
    return clamp(lo.z > 0.0 && hi.z > 0.0 ? (lo.x * hi.y * weight.y - hi.x * lo.y * weight.x) / (hi.y * weight.y - lo.y * weight.x) : (cone > -1.0e29 ? cone : s + 1.5 * f / (1.0 - slope)), -reach, reach);
  }
`
