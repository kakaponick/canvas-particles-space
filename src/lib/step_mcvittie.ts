// McVittie's clock and comoving line for the images of the field while the camera moves with the growth (F41 of
// docs/physics_plan.md, docs/scene/comoving_camera.md): where a place carried with the growth stood (comovingPast),
// how much later the step's far clock's slice stands than McVittie's (sliceLead, sliceFrames), how far back a place's
// line reaches (growthReach) and the camera's own clock over a frame (cameraSpan). In a shrinking space (imageGrowth
// below 0; F41's remainder, 14.12.2026) McVittie's metric at a steady H below 0 is Kottler's sliced the other way in
// time: the same laws with g below 0, the step's far clock turned with it (sliceLead). field_step.ts joins it before step_past.ts, whose stepped past reads it, and step_retarded.ts's text
// after it; the laws' stand-ins take it with RETARDED_GLSL. It reads the comoving camera's lighter hole and growth
// (imageMass, imageGrowth of behind_glsl.ts) and the hole's numbers of the step (s_holeLift, s_holeTurn).
import { SHADOW_RADII } from './units'

// How far back a place's comoving line is taken in a shrinking space, in the growth's time r_s / (c |g|): taken back it
// moves out and leaves no horizon, so no line's end holds the solve; past four, artanh(s) grown by two, the place
// stands some fifty times as far out (a bound the shader's numbers hold, not nature's)
const TURNED_REACH = 4

export const MCVITTIE_PAST_GLSL = `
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
  // hole than at the camera "camera" r_s from it (F41): the far clock is t_far = e t + k(R) on McVittie's time t, its
  // slice t_far = T so t - t_camera = (k(camera) - k(far)) / e, the integral of sliceTerm from "far" to "camera".
  // Within the turnaround radius at Gauss-Legendre's eight points in ln(R - R_h), R_h the hole's horizon in the growth
  // (s = g R, two Newton steps from r_s), where sliceTerm goes as 1 / (R - R_h); past it at eight in ln R. In a
  // shrinking space the step's far clock is the growing one's with time turned (comoving of step_expansion.ts: its
  // observer comes in to the turnaround radius and rests there), so the slice leads by as much the other way: the
  // lead of |g|, less (sliceLead of lens_trace.ts)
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

  // sliceLead in frames for a place "at" (the camera's measure, the camera where it is measured from) round the hole
  // "hole", the comoving camera's lighter one (imageMass) of the step's lift
  float sliceFrames (vec3 at, vec4 hole, vec3 eye, float light) {
    vec3 centre = vec3((hole.xy - eye.xy) * (hole.w / eye.z), hole.w);
    float unit = hole.z * hole.w * imageMass / (eye.z * ${SHADOW_RADII.toFixed(8)});
    return sliceLead(length(at - centre) / unit, length(centre) / unit, s_holeLift, s_holeTurn) * unit / light;
  }

  // How many frames back from the camera's moment the comoving line of a place "at" (the camera's measure) round the
  // hole "hole" leaves the hole's horizon, by McVittie's clock: 2 artanh(s) / g r_s / c (comovingPast) less what the
  // step's slice leads McVittie's by there (sliceFrames), none past 0. No delay solved reaches past it. In a shrinking
  // space the line taken back moves out and leaves no horizon: TURNED_REACH of the growth's time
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


  // The camera's own clock over a frame (F41's remainder): the step's frame, "span" frames of its far clock, at the
  // camera that moves with the growth is span pace / s frames of McVittie's clock along its comoving line, its own
  // clock running pace of the far one (comoving's x, the carry's pace of the step) and s = sqrt(1 - r_s / D) of
  // McVittie's (dtau = s dt along a comoving line), D its distance in the lighter hole's r_s (imageMass). With no
  // growth or no hole in front of the camera the far clock's own; in a shrinking space the same, its pace comoving's
  float cameraSpan (float span, vec4 hole, vec3 eye) {
#if STEP_GROW
    if (imageGrowth == 0.0 || hole.z <= 0.0) return span;
    vec3 centre = vec3((hole.xy - eye.xy) * (hole.w / eye.z), hole.w);
    float unit = hole.z * hole.w * imageMass / (eye.z * ${SHADOW_RADII.toFixed(8)});
    float pace = max(comoving(-centre * (s_holeDepth / s_focal)).x, 0.000001);
    return span * pace * inversesqrt(max(1.0 - unit / max(length(centre), unit), 0.000001));
#else
    return span;
#endif
  }
`
