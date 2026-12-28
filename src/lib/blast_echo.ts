// Light echo of a blast on its dust: a grain is seen lit once the blast's light has reached it and its own has come to
// the camera, bent by the hole the blast stands at. The dust is a sheet square to the line of sight, Dust Depth from
// the blast toward the camera (where it lies is the scene's choice; a thick cloud would light at each grain's own
// depth, a march along the ray).
//
// Lengths in r_s, or any one unit where no hole bends the light. The camera stands 1 / u from the blast; a pixel looks
// theta off it, slope = tan(theta) (cameraAt in lens_trace.ts). A grain hands back, in that unit:
// - its place across the line of sight on the pixel's side (below 0 on the other, where the ray went round the hole);
// - its distance r from the blast;
// - tau, how much later than the blast's own light the camera sees it lit, its whole delay, r included. Both fronts
//   grow evenly from the blast: a grain is seen lit while tau is within the light's front, struck while r + m (tau - r)
//   is within the matter's (m its speed in light's: the matter runs r, and is seen tau - r later).
//
// Straight light (no hole, or lens off): the grain where the ray meets the sheet, tau = |P| + |C - P| - |C|, an
// ellipsoid round blast and camera; for a far camera the paraboloid R^2 = (c t)^2 + 2 c t z.
//
// Round a hole that does not spin, the blast at it, its light radial (a spinning one: ECHO_KERR_GLSL below): the ray is
// followed from the camera in its plane, u'' = 3/2 u^2 - u in the angle phi round the hole (r_s = 1), to the sheet. Its
// time dt / dphi = 1 / (b u^2 (1 - u)) is summed as the steps' chords plus the excess 1 / (b u (1 - u)) - b u / (1 +
// sqrt(1 + b^2 u^3)), small where u is. tau is that less the radial light's time from the grain's r to the camera's D,
// (D - r) + ln((D - 1) / (r - 1)): the blast's radial legs share their start, so its depth in the well cancels.
//
// Growing space round a lone still hole: the camera moves with the growth (McVittie's comoving observer, comovingRay of
// lens_trace.ts).
// - A pixel theta off the hole sees Schwarzschild's path of b', leaving at the static direction s sin(theta), g D + s
//   cos(theta) (g = H r_s / c, s = sqrt(1 - 1 / D)): the march in that direction is the same.
// - Times are McVittie's t, which a place carried with the growth keeps (comovingLightTime of light_time.ts): the ray's
//   (T - K+ of its leg out + K- of its leg in) / e, e = sqrt(1 - (g b')^2); the blast's radial light's, Schwarzschild's
//   less K of b' 0; both by MCVITTIE_LEG_GLSL. A ray past its nearest point that leaves the growth's horizon has met
//   its sky: no grain.
// - The camera saw the blast's own light where its comoving line stood then, nearer the hole: tau = ray's time +
//   blast's time to the grain - blast's time to that place, the last being the radial time to the camera now less the
//   carry, the blast's light's time between the two places (echoLine below, the frame's).
// - The dust's motion leaves the lighting alone: the blast's light outruns a comoving line, by s^2 against it, so it
//   has lit every grain of the radius it reached, at rest or carried.
// - The scene's clock is the step's far clock, which along the camera's line runs dR / (g R pace) for McVittie's dR /
//   (g R s) (shellPace of units.ts): tau is handed back as that clock's run over it, so the fronts drawn on the scene's
//   clock meet it.
//
// Shrinking space (g below 0): the camera moves in with it (McVittie at a steady H < 0 is Kottler's metric sliced the
// other way in time): the same law with g's sign, every leg's K turning with it.
// - The static direction may lie past a quarter turn from the hole: that ray left the camera outward, its light come in
//   from farther.
// - The camera saw the blast's own light farther out: carry below 0.
// - Past the growth's horizon (the past region, where all, light too, moves in) the blast's light never got: no grain
//   lit, and a camera standing there (skyOnly, layHolePulls of particle_simulation.ts) sees no echo.

import type { UniformRows } from './uniform_rows'
import { MCVITTIE_LEG_GLSL } from './light_time'
import { CLOCK_VECTORS, PAIR_CLOCK, clockOn } from './pair_clock'
import { CRITICAL_IMPACT, SHADOW_RADII, grownHorizon, shellPace, type World } from './units'
import { FADED, matterAgo, type BlastFrame } from './blast'
import { closingSpan, type Pair } from './companion'
import type { HoleCarried } from './camera_pose'
import { cameraAt } from './lens_trace'
import type { SimulationSettings } from './simulation_presets'

// The card's ray. A step: at most ECHO_STEP radians round the hole, no more than the ray has turned from the blast's
// direction near the camera (it barely bends there), never past halfway to infinity on the way out. ECHO_STEPS caps
// them; a pixel takes some 11.
// - Against steps of 0.0001 rad, a grain's direction round the blast, distance and seen time hold within 0.8%
//   (scripts/mirrors/rows.mjs, "echoGrain, round a hole"; 0.78% over 6 900 pixels): cameras 29 to 3000 r_s, sheets 190
//   r_s behind the blast to 10 in front, rays within 5% of the shadow's edge and the Einstein rings of the sheets
//   behind included; not where a millionth of the pixel's angle moves the grain by over a thousandth (a grazing grain
//   thousands of radii out).
// - A far grain near the axis behind the hole is a small offset across the line of sight, in r_s: missed by up to 0.07
//   r_s, 0.09 pixel (Einstein ring of the sheet 190 r_s behind, from 770 r_s).
// - Frame time sets the step: 0.1 rad and 64 steps held 0.17% and took the composite from 365 to 810 us (1920 x 1080,
//   RTX 3070, blast out).
export const ECHO_STEP = 0.3
export const ECHO_STEPS = 32

export const ECHO_GLSL = `  // What light's clock adds past a chord of the ray, per radian round the hole (blast_echo.ts)
  float echoClock (float v, float b) {
    return 1.0 / (b * v * (1.0 - v)) - b * v / (1.0 + sqrt(1.0 + b * b * v * v * v));
  }

${MCVITTIE_LEG_GLSL}
  // GLSL of shellPace (units.ts): far clock's pace of a place carried with the growth, "r" r_s from the lone still hole
  // the comoving camera sees; turnaround radius u_echoGrowth_turn, u_echoGrowth_lift past the photon sphere; "within":
  // places inside that radius
  vec4 echoPace (vec4 r, bool within) {
    float lift = u_echoGrowth_lift;
    float turn = u_echoGrowth_turn;
    vec4 x = r / turn;
    if (within) {
      vec4 well = max(1.0 - (1.0 - x) * (1.0 - x) * (x + 2.0) / (2.0 * x * lift), vec4(0.0));
      return well / sqrt(max(well + x * x / (2.0 * lift), vec4(0.000001)));
    }
    return (2.0 * sqrt(lift * turn * (1.0 - 1.0 / r)) + (x - 1.0) * sqrt(x * (x + 2.0))) / (2.0 * lift + x * x);
  }

  // echoLine's far clock's run, on the card: along the camera's comoving line (camera at 1 / u), over the last "back"
  // r_s / c of McVittie's clock; below 0 for "back" below 0.
  // - The line then stood at cosh^2(artanh(s) - g back / 2) (comovingPast of lens_trace.ts).
  // - Integral of dR / (g R pace) from there to the camera: Gauss-Legendre's eight points in ln(R - R_h) within the
  //   turnaround radius, eight past it. R_h (u_echoGrowth_deep) is the hole's horizon in the growth, where pace goes to
  //   0 as R - R_h does.
  float echoCarried (float back, float u, float g) {
    float deep = u_echoGrowth_deep;
    float turn = u_echoGrowth_turn;
    float s = sqrt(1.0 - u);
    float rapidity = 0.5 * log((1.0 + s) * (1.0 + s) / u) - 0.5 * g * back;
    float grown = max(exp(-2.0 * max(rapidity, 0.0)), 1.0e-30);
    float then = rapidity > 0.0 ? (1.0 + grown) * (1.0 + grown) / (4.0 * grown) : deep;
    float far = 1.0 / u;
    float low = max(min(then, far), deep * 1.0001);
    float high = max(max(then, far), low);
    vec4 x = 0.5 + 0.5 * vec4(0.1834346425, 0.5255324099, 0.7966664774, 0.9602898565);
    vec4 y = 1.0 - x;
    vec4 w = vec4(0.3626837834, 0.3137066459, 0.2223810345, 0.1012285363);
    float run = 0.0;
    if (low < turn) {
      float zl = log(low - deep);
      float span = log(min(high, turn) - deep) - zl;
      vec4 a = exp(zl + span * x);
      vec4 c = exp(zl + span * y);
      run += 0.5 * span * (dot(w, a / ((deep + a) * max(echoPace(deep + a, true), vec4(0.000001)))) +
        dot(w, c / ((deep + c) * max(echoPace(deep + c, true), vec4(0.000001)))));
    }
    if (high > turn) {
      float zl = log(max(low, turn) - deep);
      float span = log(high - deep) - zl;
      vec4 a = exp(zl + span * x);
      vec4 c = exp(zl + span * y);
      run += 0.5 * span * (dot(w, a / ((deep + a) * echoPace(deep + a, false))) + dot(w, c / ((deep + c) * echoPace(deep + c, false))));
    }
    return (then < far ? run : -run) / g;
  }

  // Where the comoving line of a place "from" r_s off stood "back" r_s / c of McVittie's clock before (comovingPast of
  // lens_trace.ts, as echoCarried for the camera); 1, the horizon, where it goes back no farther
  float echoLineAt (float from, float back, float g) {
    float u = 1.0 / from;
    float s = sqrt(1.0 - u);
    float rapidity = 0.5 * log((1.0 + s) * (1.0 + s) / u) - 0.5 * g * back;
    if (rapidity <= 0.0) return 1.0;
    float grown = exp(-2.0 * rapidity);
    return (1.0 + grown) * (1.0 + grown) / (4.0 * grown);
  }

  // Blast's radial light's McVittie time out from "low" to "high" r_s: Schwarzschild's less the growth's share of its
  // leg (MCVITTIE_LEG_GLSL, b' 0), as echoGrain's radial
  float echoRadial (float low, float high, float g) {
    float near = max(low, 1.000001);
    if (high <= near) return 0.0;
    return (high - near) + log((high - 1.0) / (near - 1.0)) - mcVittieLeg(1.0 / high, 1.0 / near, 0.0, 1.0, 1.0, false, g);
  }

  // How far from the blast a pixel's grain stood when the blast's light lit it, the distance the echo's fades take:
  // dust carried with the growth was lit nearer, on its comoving line.
  // - Its light left "from" r_s off, "since" r_s / c of McVittie's clock after the blast's light passed there; "back"
  //   before leaving, its line stood at echoLineAt. The blast's light passed there where echoRadial(line, from) = back
  //   - since: light outruns the line, so one root, by the secant from back = since and back = since + the light's time
  //   from where the line stood then, three steps.
  // - The camera at 1 / u reads "since" as the far clock's run "run" (the scene's clock, which draws the fronts) along
  //   its own line: since = run times pace / s at the camera (echoPace), scaled to echoCarried's run by one secant
  //   through 0.
  // - Shrinking space (g below 0): the line moves in, so the grain was lit farther out, "back" below "since": the
  //   meeting is echoRadial(from, line) = since - back, the same root of echoRadial(line, from) - echoRadial(from,
  //   line), the secant held to [0, since].
  //
  // A simplification, by the operator's standing word of 09.12.2026, taken 14.12.2026. Left out: the camera's line's
  // move between seeing the front at this pixel and now (one ray for both), and both roots past one and three secant
  // steps. Stops holding: an echo seen over a share of the growth's time, 1 / H, since the front passed (Echo Afterglow
  // against r_s / (c g), not measured). Nature's law: the pixel's ray traced again at the moment the front passed, a
  // second march a pixel.
  float echoLit (float from, float run, float u, float g) {
    if (g == 0.0 || run <= 0.0 || from <= 1.0) return from;
    float camera = 1.0 / u;
    float pace = max(echoPace(vec4(camera), camera < u_echoGrowth_turn).x, 0.000001);
    float since = run * pace / sqrt(1.0 - u);
    float carried = echoCarried(since, u, g);
    if (carried > 0.0) since *= run / carried;
    float a = since;
    float stood = echoLineAt(from, a, g);
    float fa = echoRadial(stood, from, g) - echoRadial(from, stood, g);
    float b = g > 0.0 ? since + fa : clamp(since + fa, 0.0, since);
    stood = echoLineAt(from, b, g);
    float fb = echoRadial(stood, from, g) - echoRadial(from, stood, g) - (b - since);
    for (int i = 0; i < 3; i++) {
      if (abs(fb) < 0.0001 || abs(fb - fa) < 1.0e-9) break;
      float c = b - fb * (b - a) / (fb - fa);
      c = g > 0.0 ? max(c, since) : clamp(c, 0.0, since);
      a = b;
      fa = fb;
      b = c;
      stood = echoLineAt(from, b, g);
      fb = echoRadial(stood, from, g) - echoRadial(from, stood, g) - (b - since);
    }
    return max(echoLineAt(from, b, g), 1.0);
  }

  // The grain a pixel shows (blast_echo.ts's header): slope = tan(theta) off the blast, camera 1 / u from it, sheet
  // depth toward the camera, traced the share of the hole's bend shown. Returns (place across the line of sight on the
  // pixel's side, distance from the blast, tau), y below 0 for none. With u_traceGrowth_growth not 0 (below 0: space
  // shrinks) the camera moves with the growth
  vec3 echoGrain (float slope, float u, float depth, float traced) {
    float facing = 1.0 / sqrt(1.0 + slope * slope);
    float far = 1.0 / u;
    if (depth >= far) return vec3(0.0, -1.0, 0.0);
    float aside = slope * facing;
    float way = (far - depth) / facing;
    float across = way * aside;
    float away = sqrt(depth * depth + across * across);
    vec3 straight = vec3(across, away, away + way - far);
    if (traced <= 0.0) return straight;
    // The ray in its plane, phi from the camera's direction; a comoving camera's as comovingRay's
    float g = u_traceGrowth_growth;
    float s = sqrt(1.0 - u);
    float bend = aside;
    // "outward": a shrinking space's static direction past a quarter turn from the hole, the ray leaving the camera
    // outward, its light come in from farther out
    bool outward = false;
    if (g != 0.0) {
      vec2 still = vec2(s * aside, g * far + s * facing);
      bend = still.x / length(still);
      outward = still.y < 0.0;
    }
    float b = bend / (u * s);
    float v = u;
    float w = sqrt(max(1.0 / (b * b) - v * v * (1.0 - v), 0.0));
    if (outward) w = -w;
    float phi = 0.0;
    vec2 at = vec2(far, 0.0);
    float time = 0.0;
    for (int i = 0; i < ${ECHO_STEPS}; i++) {
      float h = min(min(${ECHO_STEP.toFixed(1)}, phi + bend), w < 0.0 ? 0.5 * v / -w : ${ECHO_STEP.toFixed(1)});
      float v2 = v + 0.5 * h * w;
      float w2 = w + 0.5 * h * (1.5 * v * v - v);
      float v3 = v + 0.5 * h * w2;
      float w3 = w + 0.5 * h * (1.5 * v2 * v2 - v2);
      float v4 = v + h * w3;
      float w4 = w + h * (1.5 * v3 * v3 - v3);
      float nv = v + h / 6.0 * (w + 2.0 * w2 + 2.0 * w3 + w4);
      float nw = w + h / 6.0 * ((1.5 * v * v - v) + 2.0 * (1.5 * v2 * v2 - v2) + 2.0 * (1.5 * v3 * v3 - v3) + (1.5 * v4 * v4 - v4));
      if (!(nv > 0.0) || nv >= 1.0) return vec3(0.0, -1.0, 0.0);
      float dt = h / 6.0 * (echoClock(v, b) + 2.0 * echoClock(v2, b) + 2.0 * echoClock(v3, b) + echoClock(v4, b));
      phi += h;
      vec2 next = vec2(cos(phi), sin(phi)) / nv;
      if (next.x <= depth) {
        float share = (at.x - depth) / (at.x - next.x);
        float side = at.y + (next.y - at.y) * share;
        float from = sqrt(depth * depth + side * side);
        float ray = time + length(vec2(at.x - depth, at.y - side)) + dt * share;
        float tau = ray - (far - from) - log((far - 1.0) / (from - 1.0));
        if (g != 0.0) {
          // McVittie's clock: the ray's legs (out from its nearest point to the camera; past that point, in from the
          // grain, whose light moves in only within the growth's horizon), the blast's radial light from grain to
          // camera, the carry, then the far clock's run over it. An outward ray is one leg, in from the grain
          float there = 1.0 / from;
          bool turned = w + (nw - w) * share < 0.0;
          bool beyond = there * there * (1.0 - there) <= g * g;
          if (abs(g) * b >= 1.0 || (beyond && (turned || g < 0.0))) return vec3(0.0, -1.0, 0.0);
          float e = sqrt(1.0 - g * g * b * b);
          float leg;
          if (outward) {
            leg = mcVittieLeg(min(there, u / 1.000001), u, b, e, -1.0, false, g);
          } else if (turned) {
            // The ray's nearest point, the middle root of u^3 - u^2 + 1 / b^2 (mcVittieTime's)
            float edge = min(${CRITICAL_IMPACT.toFixed(8)} / b, 1.0);
            float angle = 2.0 * atan(edge, sqrt(1.0 - edge * edge));
            float nearest = 4.0 / 3.0 * sin(1.0471976 + angle / 6.0) * sin(angle / 6.0);
            leg = mcVittieLeg(there, nearest, b, e, -1.0, true, g) - mcVittieLeg(u, nearest, b, e, 1.0, true, g);
          } else {
            leg = -mcVittieLeg(u, max(there, u * 1.000001), b, e, 1.0, false, g);
          }
          float radial = there > u ? mcVittieLeg(u, there, 0.0, 1.0, 1.0, false, g) : -mcVittieLeg(there, u, 0.0, 1.0, 1.0, false, g);
          tau = echoCarried((ray + leg) / e - (far - from) - log((far - 1.0) / (from - 1.0)) + radial + u_echoGrowth_carry, u, g);
        }
        return mix(straight, vec3(side, from, tau), traced);
      }
      // A ray past its nearest point that leaves the growth's horizon has met its sky (comovingSweep)
      if (nw < 0.0 && nv * nv * (1.0 - nv) <= g * g) return vec3(0.0, -1.0, 0.0);
      time += length(next - at) + dt;
      v = nv;
      w = nw;
      at = next;
    }
    return vec3(0.0, -1.0, 0.0);
  }`

/** echoGrain's closed form for straight light */
export function echoStraight (slope: number, u: number, depth: number): [number, number, number] {
  const far = 1 / u
  if (depth >= far) return [0, -1, 0]
  const facing = 1 / Math.sqrt(1 + slope * slope)
  const way = (far - depth) / facing
  const across = way * slope * facing
  const away = Math.hypot(depth, across)
  return [across, away, away + way - far]
}

/**
 * Reference echoGrain is held to, round a hole the blast stands at: even steps of `step` radians, time the plain
 * integral of dt / dphi
 */
export function echoTraced (slope: number, u: number, depth: number, step = 0.0001): [number, number, number] {
  const far = 1 / u
  if (depth >= far) return [0, -1, 0]
  const aside = slope / Math.sqrt(1 + slope * slope)
  const b = aside / (u * Math.sqrt(1 - u))
  const pull = (v: number) => 1.5 * v * v - v
  const clock = (v: number) => 1 / (b * v * v * (1 - v))
  let v = u
  let w = Math.sqrt(Math.max(1 / (b * b) - v * v * (1 - v), 0))
  let phi = 0
  let time = 0
  let x = far
  let y = 0
  const most = Math.ceil(2 * Math.PI / step)
  for (let i = 0; i < most; i++) {
    const v2 = v + 0.5 * step * w
    const w2 = w + 0.5 * step * pull(v)
    const v3 = v + 0.5 * step * w2
    const w3 = w + 0.5 * step * pull(v2)
    const v4 = v + step * w3
    const w4 = w + step * pull(v3)
    const nv = v + step / 6 * (w + 2 * w2 + 2 * w3 + w4)
    const nw = w + step / 6 * (pull(v) + 2 * pull(v2) + 2 * pull(v3) + pull(v4))
    if (!(nv > 0) || nv >= 1) return [0, -1, 0]
    const dt = step / 6 * (clock(v) + 2 * clock(v2) + 2 * clock(v3) + clock(v4))
    phi += step
    const nx = Math.cos(phi) / nv
    const ny = Math.sin(phi) / nv
    if (nx <= depth) {
      const share = (x - depth) / (x - nx)
      const side = y + (ny - y) * share
      const from = Math.hypot(depth, side)
      return [side, from, time + dt * share - (far - from) - Math.log((far - 1) / (from - 1))]
    }
    v = nv
    w = nw
    time += dt
    x = nx
    y = ny
  }
  return [0, -1, 0]
}

// The comoving camera's line walked back: `camera` r_s from a lone still hole growing at g = H r_s / c. Hands [far
// clock's run, McVittie's, the carry] into `out`, r_s / c.
// - McVittie's clock t, which the line carries: dR / dt = g R s. Far clock: dR / (g R pace) (shellPace of units.ts,
//   turnaround radius `lift` past the photon sphere).
// - Carry: the blast's radial light's time between the two places, McVittie's dR / (s (s + g R)): it reached the old
//   place that much sooner.
// - Simpson's rule in z = ln(R - R_h) (R_h = `deep`, the hole's horizon in the growth, where pace goes to 0 as R - R_h
//   does), steps of ECHO_LINE_STEP down from the camera until the far clock's run (`byFar`) or McVittie's reaches
//   `target`; no deeper than ECHO_LINE_DEEPEST of R_h past it, where the far clock's run has no end.
// - The last step is cut where its own Simpson's sum of the clock read reaches what is left (ECHO_LINE_CUTS Newton
//   steps from its share), so the other two sums end there too: a cut by the share alone was off by 1e-4 of the carry
//   at Expansion 1.2.
// - Shrinking space (g below 0): the camera stood farther out: the same sums with |g| for the clocks, up to within
//   ECHO_LINE_DEEPEST of the growth's horizon `edge` r_s (past it the blast's outgoing light never got, and McVittie's
//   dR / (s (s + g R)) has no end), the last step cut there; the carry comes out below 0. `edge` is read only then.
export const ECHO_LINE_STEP = 0.02
export const ECHO_LINE_DEEPEST = 1e-6
const ECHO_LINE_CUTS = 4

function lineFar (r: number, g: number, lift: number, deep: number) {
  return (r - deep) / (Math.abs(g) * r * Math.max(shellPace(r, lift), 1e-12))
}

function lineMcVittie (r: number, g: number, deep: number) {
  return (r - deep) / (Math.abs(g) * r * Math.sqrt(1 - 1 / r))
}

function lineCarry (r: number, g: number, deep: number) {
  const s = Math.sqrt(1 - 1 / r)
  return (r - deep) / (s * Math.max(s + g * r, 1e-12))
}

// One step's Simpson sums (h in z from z, the way `way`; each integrand's value at z handed in). linePiece: the sums
// for far clock, McVittie's and carry, then the three integrands at the step's end
const linePiece = new Float64Array(6)

function lineStep (z: number, h: number, way: number, g: number, lift: number, deep: number, far: number, mc: number, carry: number) {
  const rm = deep + Math.exp(z + 0.5 * way * h)
  const rb = deep + Math.exp(z + way * h)
  linePiece[3] = lineFar(rb, g, lift, deep)
  linePiece[4] = lineMcVittie(rb, g, deep)
  linePiece[5] = lineCarry(rb, g, deep)
  linePiece[0] = h / 6 * (far + 4 * lineFar(rm, g, lift, deep) + linePiece[3])
  linePiece[1] = h / 6 * (mc + 4 * lineMcVittie(rm, g, deep) + linePiece[4])
  linePiece[2] = h / 6 * (carry + 4 * lineCarry(rm, g, deep) + linePiece[5])
}

export function echoLine (camera: number, g: number, lift: number, deep: number, target: number, byFar: boolean, out: Float64Array, edge = Infinity) {
  out[0] = 0
  out[1] = 0
  out[2] = 0
  const shrinking = g < 0
  if (!(g !== 0) || !(target > 0) || !(camera > deep) || (shrinking && !(camera < edge))) return out
  const way = shrinking ? 1 : -1
  const read = byFar ? 0 : 1
  const least = Math.log(ECHO_LINE_DEEPEST * deep)
  const top = shrinking ? Math.log((1 - ECHO_LINE_DEEPEST) * edge - deep) : 0
  let z = Math.log(camera - deep)
  let far = lineFar(camera, g, lift, deep)
  let mc = lineMcVittie(camera, g, deep)
  let carry = lineCarry(camera, g, deep)
  while (shrinking ? z < top : z > least) {
    const h = shrinking ? Math.min(ECHO_LINE_STEP, top - z) : ECHO_LINE_STEP
    if (!(h > 1e-12)) break
    lineStep(z, h, way, g, lift, deep, far, mc, carry)
    const left = target - out[read]
    const step = linePiece[read]
    if (step >= left) {
      // Newton on the cut: the sum's rate in the cut is taken as the integrand at the cut's end
      let cut = h * left / step
      for (let k = 0; k < ECHO_LINE_CUTS; k++) {
        lineStep(z, cut, way, g, lift, deep, far, mc, carry)
        cut = Math.min(Math.max(cut - (linePiece[read] - left) / linePiece[3 + read], 0), h)
      }
      lineStep(z, cut, way, g, lift, deep, far, mc, carry)
      out[0] += linePiece[0]
      out[1] += linePiece[1]
      out[2] += linePiece[2]
      break
    }
    out[0] += linePiece[0]
    out[1] += linePiece[1]
    out[2] += linePiece[2]
    z += way * h
    far = linePiece[3]
    mc = linePiece[4]
    carry = linePiece[5]
  }
  if (shrinking) out[2] = -out[2]
  return out
}

// Extra delay over Schwarzschild's of the blast's radial light to a grain past the camera, out to `reach` r_s, in a
// shrinking space (g below 0): McVittie's dR / (s (s + g R)) less dR / s^2, |g| R / (s^2 (s - |g| R)). The frame's
// bound on its farthest grain's delay adds it, since that light slows to a stop at the growth's horizon, `edge` r_s.
// Summed to ECHO_LINE_DEEPEST short of it in y = ln(edge - R), where the term times edge - R is smooth, by Simpson's
// rule in ECHO_OUT_PANELS. 0 while space grows, or with no grain past the camera
export const ECHO_OUT_PANELS = 32

function outShare (y: number, g: number, edge: number) {
  const gap = Math.exp(y)
  const r = edge - gap
  const s = Math.sqrt(1 - 1 / r)
  return -g * r * gap / (s * s * Math.max(s + g * r, 1e-12))
}

export function echoOutward (camera: number, reach: number, g: number, edge: number) {
  if (!(g < 0) || !(edge > camera) || !(reach > camera)) return 0
  const end = Math.min(reach, (1 - ECHO_LINE_DEEPEST) * edge)
  if (!(end > camera)) return 0
  const top = Math.log(edge - camera)
  const h = (top - Math.log(edge - end)) / ECHO_OUT_PANELS
  let sum = outShare(top, g, edge) + outShare(top - ECHO_OUT_PANELS * h, g, edge)
  for (let i = 1; i < ECHO_OUT_PANELS; i++) sum += (i % 2 === 1 ? 4 : 2) * outShare(top - i * h, g, edge)
  return sum * h / 3
}

// Round a spinning hole.
// - The camera's ray is Kerr's null geodesic from the lens's camera (kerr_trace.ts: the scene's camera at rest 1 / u
//   r_s off, `incl` from the spin axis, a pixel psi from forward and chi round it from right toward up).
// - The blast's light is Kerr's radial light, the outgoing principal null rays: dt / dr = (r^2 + a^2) / Delta at any
//   latitude, so its time from the grain's r to the camera's D is the tortoise difference r*(D) - r*(r), and its depth
//   in the well cancels as without spin.
// - Lengths in M inside (Boyer-Lindquist, a place r n with n on the unit sphere; x toward the camera's meridian, z
//   along the spin); the grain is handed back in r_s, as echoGrain's.
//
// The card's ray, backwards in Mino time, where the motions part:
// - v = 1 / r: v'' = v (square + v (3/2 cube + 2 fourth v)), from R(r) = (r^2 + a^2 - a lambda)^2 - Delta (eta +
//   (lambda - a)^2) (kerrClimb's polynomial).
// - latitude and the turn lambda / sin^2: a point n rolling on the unit sphere (kerrRoll).
// - frame dragging's turn, -a v (2 - a lambda v) / (1 - 2 v + a^2 v^2) (kerrClimb's): an angle round the axis.
// - time, as echoGrain's: the steps' chords plus the excess, dt / dMino less the flat speed of r n turned, both over
//   v^2.
// - a step, echoGrain's in angle on the sky: at most ECHO_STEP rad of the point's and space's turn, no more than turned
//   from the pixel's direction near the camera, never past halfway to infinity leaving.
// - n's motion (the latitude's alone in Mino time) takes two half steps a step, its middle at hand for the radius's
//   middle stages: one step left 4.4% in the grain's place across the line of sight, two 1.3%.
//
// Against Hamilton's equations stepped finely (echoKerrTraced; scripts/mirrors/rows.mjs, "echoKerrGrain, round a
// spinning hole"): at spins 0.5 and 0.9, cameras 29 and 770 r_s, sheets 190 r_s behind the blast to 5 in front, pixels
// from 1.05 of the shadow's edge, a grain's direction round the blast, distance and seen time hold within 1.4%. Frame
// time sets the step: 0.2 rad held 0.5% but needed over 48 steps near the edge. Rays near the edge round a fast spin
// need more than echoGrain's 32: of 2 736 such pixels 24 found no grain at 36, 1 at 44, none at 48, where the march
// stops. Composite, blast out, spin 0.9: 1 530 to 1 690 us (1920 x 1080, RTX 3070), Schwarzschild's ray there 1 060 to
// 1 350 (docs/composite_cost.md).
export const ECHO_KERR_STEPS = 48

export const ECHO_KERR_GLSL = `  // The rates of the ray's radius, turn and clock by Mino time (blast_echo.ts): ray = (spin, lambda), path =
  // path: (square, cube, fourth) of R's polynomial in v = 1 / r; vp = v'; n, w: the point on the unit sphere and its
  // velocity. Out: dvp, frame dragging's turn, the clock's excess over the flat speed of r n
  void echoKerrRate (vec2 ray, vec3 path, float v, float vp, vec3 n, vec3 w, out float dvp, out float dturn, out float excess) {
    float a = ray.x;
    float a2 = a * a;
    float lambda = ray.y;
    dvp = v * (path.x + v * (1.5 * path.y + 2.0 * path.z * v));
    float lapse = 1.0 - 2.0 * v + a2 * v * v;
    dturn = -a * v * (2.0 - a * lambda * v) / lapse;
    float clock = (1.0 + a2 * v * v) * (1.0 + (a2 - a * lambda) * v * v) / lapse + v * v * (a * lambda - a2 + a2 * n.z * n.z);
    float sky = dot(w, w) + 2.0 * dturn * (n.x * w.y - n.y * w.x) + dturn * dturn * (n.x * n.x + n.y * n.y);
    excess = (clock - sqrt(vp * vp + v * v * sky)) / (v * v);
  }

  // One RK4 step of kerrRoll's motion, h of Mino time: the latitude's alone, whatever the radius
  void echoKerrRoll (float total, float a2, float h, inout vec3 n, inout vec3 w) {
    vec3 dw1 = -(total + 2.0 * a2 * n.z * n.z) * n + vec3(0.0, 0.0, a2 * n.z);
    vec3 n2 = n + 0.5 * h * w;
    vec3 w2 = w + 0.5 * h * dw1;
    vec3 dw2 = -(total + 2.0 * a2 * n2.z * n2.z) * n2 + vec3(0.0, 0.0, a2 * n2.z);
    vec3 n3 = n + 0.5 * h * w2;
    vec3 w3 = w + 0.5 * h * dw2;
    vec3 dw3 = -(total + 2.0 * a2 * n3.z * n3.z) * n3 + vec3(0.0, 0.0, a2 * n3.z);
    vec3 n4 = n + h * w3;
    vec3 w4 = w + h * dw3;
    vec3 dw4 = -(total + 2.0 * a2 * n4.z * n4.z) * n4 + vec3(0.0, 0.0, a2 * n4.z);
    n += h / 6.0 * (w + 2.0 * w2 + 2.0 * w3 + w4);
    w += h / 6.0 * (dw1 + 2.0 * dw2 + 2.0 * dw3 + dw4);
  }

  // Radial light's time r*(far) - r*(from) (tortoise radius), spin a, in M
  float echoKerrRadial (float far, float from, float a2) {
    float outer = 1.0 + sqrt(1.0 - a2);
    float inner = a2 / outer;
    float span = outer - inner;
    return far - from + 2.0 * outer / span * log((far - outer) / (from - outer)) - 2.0 * inner / span * log((far - inner) / (from - inner));
  }

  // echoGrain round a spinning hole (blast_echo.ts): psi, chi as (sine, cosine); hole = (spin, cos(incl), sin(incl), 1
  // / the camera's distance in r_s); sheet depth r_s toward the camera. Returns (0, distance from the blast, tau) in
  // r_s, y below 0 for none; "across": the grain's place along the camera's right and up
  vec3 echoKerrGrain (vec2 psi, vec2 chi, vec4 hole, float depth, out vec2 across) {
    across = vec2(0.0);
    float a = hole.x;
    float a2 = a * a;
    float ci = hole.y;
    float si = max(hole.z, 1e-5);
    float v = 0.5 * hole.w;
    float far = 1.0 / v;
    float level = 2.0 * depth;
    if (level >= far) return vec3(0.0, -1.0, 0.0);
    float radial;
    vec4 aim = kerrAim(psi, chi, a, ci, si, hole.w, radial);
    float lambda = aim.x;
    float eta = aim.y;
    vec2 ray = vec2(a, lambda);
    float total = eta + lambda * lambda;
    vec3 path = vec3(a2 - lambda * lambda - eta, 2.0 * (eta + (lambda - a) * (lambda - a)), -a2 * eta);
    float vp = (psi.y < 0.0 ? -1.0 : 1.0) * sqrt(radial) * v * v;
    vec3 toward = vec3(si, 0.0, ci);
    vec3 n = toward;
    vec3 w = vec3(-aim.w * ci, -aim.z, aim.w * si);
    float edge = 1.0 / (1.0 + sqrt(1.0 - a2));
    float turn = 0.0;
    float turned = psi.x;
    float time = 0.0;
    vec3 at = far * toward;
    float dvp;
    float dturn;
    float e;
    echoKerrRate(ray, path, v, vp, n, w, dvp, dturn, e);
    for (int i = 0; i < ${ECHO_KERR_STEPS}; i++) {
      float speed = max(length(w) + abs(dturn), 1e-6);
      float h = min(${ECHO_STEP.toFixed(1)}, turned) / speed;
      if (vp < 0.0) h = min(h, 0.5 * v / -vp);
      vec3 nHalf = n;
      vec3 wHalf = w;
      echoKerrRoll(total, a2, 0.5 * h, nHalf, wHalf);
      vec3 nEnd = nHalf;
      vec3 wEnd = wHalf;
      echoKerrRoll(total, a2, 0.5 * h, nEnd, wEnd);
      float v2 = v + 0.5 * h * vp;
      float vp2 = vp + 0.5 * h * dvp;
      float dvp2;
      float dturn2;
      float e2;
      echoKerrRate(ray, path, v2, vp2, nHalf, wHalf, dvp2, dturn2, e2);
      float v3 = v + 0.5 * h * vp2;
      float vp3 = vp + 0.5 * h * dvp2;
      float dvp3;
      float dturn3;
      float e3;
      echoKerrRate(ray, path, v3, vp3, nHalf, wHalf, dvp3, dturn3, e3);
      float v4 = v + h * vp3;
      float vp4 = vp + h * dvp3;
      float dvp4;
      float dturn4;
      float e4;
      echoKerrRate(ray, path, v4, vp4, nEnd, wEnd, dvp4, dturn4, e4);
      float nv = v + h / 6.0 * (vp + 2.0 * vp2 + 2.0 * vp3 + vp4);
      if (!(nv > 0.0) || nv >= edge) return vec3(0.0, -1.0, 0.0);
      vp += h / 6.0 * (dvp + 2.0 * dvp2 + 2.0 * dvp3 + dvp4);
      turn += h / 6.0 * (dturn + 2.0 * dturn2 + 2.0 * dturn3 + dturn4);
      float dt = h / 6.0 * (e + 2.0 * e2 + 2.0 * e3 + e4);
      turned += h * speed;
      v = nv;
      n = nEnd;
      w = wEnd;
      // The rates where the step ends, the next step's first
      echoKerrRate(ray, path, v, vp, n, w, dvp, dturn, e);
      vec3 way = normalize(n);
      float c = cos(turn);
      float s = sin(turn);
      vec3 next = vec3(c * way.x - s * way.y, s * way.x + c * way.y, way.z) / v;
      float there = dot(next, toward) - level;
      if (there <= 0.0) {
        float share = (dot(at, toward) - level) / (dot(at, toward) - level - there);
        vec3 grain = mix(at, next, share);
        float from = length(grain);
        float tau = time + length(grain - at) + dt * share - echoKerrRadial(far, from, a2);
        across = 0.5 * vec2(grain.y, si * grain.z - ci * grain.x);
        return vec3(0.0, 0.5 * from, 0.5 * tau);
      }
      time += length(next - at) + dt;
      at = next;
    }
    return vec3(0.0, -1.0, 0.0);
  }`

/**
 * Reference echoKerrGrain is held to, sharing only the camera's frame with its Mino-time stepping: Hamilton's equations
 * of Kerr in Boyer-Lindquist (H = g^(mu nu) p_mu p_nu / 2 of the inverse metric, central differences), stepped back by
 * an affine parameter of `step` times the distance to the horizon, cut at the sheet to a millionth of a step; time is
 * the coordinate time. Returns [place along the camera's right, up, distance from the blast, tau] in r_s, or null where
 * none is seen
 */
export function echoKerrTraced (psi: number, chi: number, spin: number, incl: number, u: number, depth: number, step = 0.0005) {
  const a = spin
  const a2 = a * a
  const far = 2 / u
  const level = 2 * depth
  if (level >= far) return null
  const ci = Math.cos(incl)
  const si = Math.sin(incl)
  const outer = 1 + Math.sqrt(1 - a2)
  // Static observer's frame: covariant momenta of a unit-energy photon coming from the pixel's direction (forward =
  // -e_r, right = e_phi, up = -e_theta), moving along e_r cos(psi) - e_phi sin(psi) cos(chi) + e_theta sin(psi)
  // sin(chi). Legs: d_t / sqrt(-g_tt), sqrt(Delta / Sigma) d_r, d_theta / sqrt(Sigma), (d_phi - g_tphi / g_tt d_t)
  // sqrt(-g_tt) / (sqrt(Delta) sin(theta)); so p_t = -sqrt(-g_tt) from any direction and p_phi = (g_tphi + p^phi
  // sqrt(Delta) sin(theta)) / sqrt(-g_tt)
  const sigma0 = far * far + a2 * ci * ci
  const delta0 = far * far - 2 * far + a2
  const still = Math.sqrt(1 - 2 * far / sigma0)
  const pPhi = (-2 * a * far * si * si / sigma0 - Math.sin(psi) * Math.cos(chi) * Math.sqrt(delta0) * si) / still
  const pT = -still
  const hamilton = (r: number, th: number, pr: number, pth: number) => {
    const s = Math.sin(th)
    const c = Math.cos(th)
    const sigma = r * r + a2 * c * c
    const delta = r * r - 2 * r + a2
    const big = (r * r + a2) ** 2 - a2 * delta * s * s
    return 0.5 * (-big / (sigma * delta) * pT * pT - 4 * a * r / (sigma * delta) * pT * pPhi +
      (delta - a2 * s * s) / (sigma * delta * s * s) * pPhi * pPhi + delta / sigma * pr * pr + pth * pth / sigma)
  }
  // The rates of (r, theta, phi, t, p_r, p_theta)
  const rate = (y: readonly number[]) => {
    const [r, th, , , pr, pth] = y
    const s = Math.sin(th)
    const c = Math.cos(th)
    const sigma = r * r + a2 * c * c
    const delta = r * r - 2 * r + a2
    const big = (r * r + a2) ** 2 - a2 * delta * s * s
    const dr = 1e-6 * r
    const dth = 1e-6
    return [
      delta / sigma * pr,
      pth / sigma,
      -2 * a * r / (sigma * delta) * pT + (delta - a2 * s * s) / (sigma * delta * s * s) * pPhi,
      -big / (sigma * delta) * pT - 2 * a * r / (sigma * delta) * pPhi,
      -(hamilton(r + dr, th, pr, pth) - hamilton(r - dr, th, pr, pth)) / (2 * dr),
      -(hamilton(r, th + dth, pr, pth) - hamilton(r, th - dth, pr, pth)) / (2 * dth)
    ]
  }
  const rk4 = (y: readonly number[], h: number) => {
    const k1 = rate(y)
    const k2 = rate(y.map((c, k) => c + 0.5 * h * k1[k]))
    const k3 = rate(y.map((c, k) => c + 0.5 * h * k2[k]))
    const k4 = rate(y.map((c, k) => c + h * k3[k]))
    return y.map((c, k) => c + h / 6 * (k1[k] + 2 * k2[k] + 2 * k3[k] + k4[k]))
  }
  const place = (y: readonly number[]) => [y[0] * Math.sin(y[1]) * Math.cos(y[2]), y[0] * Math.sin(y[1]) * Math.sin(y[2]), y[0] * Math.cos(y[1])]
  const gap = (y: readonly number[]) => {
    const p = place(y)
    return p[0] * si + p[2] * ci - level
  }
  let y = [far, incl, 0, 0, Math.sqrt(sigma0 / delta0) * Math.cos(psi), Math.sqrt(sigma0) * Math.sin(psi) * Math.sin(chi)]
  for (let i = 0; i < 10000000; i++) {
    // Backwards the affine parameter runs down. The step is also capped at that share of a radian in either angle: past
    // the axis a ray sweeps phi fast
    const now = rate(y)
    const h = -step * Math.min(y[0] - outer, 1 / (Math.abs(now[1]) + Math.abs(now[2])))
    const next = rk4(y, h)
    if (!(next[0] > outer * 1.0001) || next[0] > 1000 * (far + Math.abs(level))) return null
    if (gap(next) <= 0) {
      let lo = 0
      let hi = 1
      for (let k = 0; k < 60; k++) {
        const mid = 0.5 * (lo + hi)
        if (gap(rk4(y, h * mid)) > 0) lo = mid
        else hi = mid
      }
      const at = rk4(y, h * 0.5 * (lo + hi))
      const p = place(at)
      const from = at[0]
      const radial = (r: number) => {
        const inner = a2 / outer
        const span = outer - inner
        return r + 2 * outer / span * Math.log(r - outer) - 2 * inner / span * Math.log(r - inner)
      }
      const tau = -at[3] - (radial(far) - radial(from))
      return [0.5 * p[1], 0.5 * (si * p[2] - ci * p[0]), 0.5 * from, 0.5 * tau]
    }
    y = next
  }
  return null
}

// Round a pair: the blast stands at the pair's centre, between two holes that do not spin, and light keeps the field of
// two still holes the field's step keeps (pair_metric.ts):
// - space each hole's Schwarzschild space laid together, h = 1 + sum r_s / (r - r_s) n n^T;
// - lapse squared the holes' own multiplied, with Einstein, Infeld and Hoffmann's shared term and the term the space's
//   gauge asks of the two, -s1 s2 / 2 ((n1 - e) . n2 / r2^2 + (n2 + e) . n1 / r1^2), e the line from the main hole to
//   the second (step_pair.ts says why);
// - light's path the null geodesic by an affine parameter: acceleration pairMotion's in light's limit, clock dt / dl =
//   E / N^2.
//
// The camera's ray is followed in 3D to the sheet. The blast stands on the axis through both holes, so its light is the
// same all round it: a grain's light-time from the blast depends on its place along that axis and its distance from it
// alone, and that light stays in the plane of the axis and the grain. It is shot in that plane by launch angle
// (echoLeg) into a table over the angle round the blast and the distance from it, traced when the pair's shape changes;
// the composite reads it where the camera's ray meets the sheet and where the camera stands.
//
// Lengths in the main hole's r_s, places in the sky camera's frame (composite_lens.ts): camera at the origin, x right,
// y down, z ahead.

// In order: a step's share of its stride near the nearer hole (echoStride), camera's ray then blast's light; where the
// stride starts to grow, in horizon distances, and its most; a march's most steps; shots aiming the blast's light; the
// miss, a share of the distance, a shot is taken at (its time is carried to the grain along the arrival time's
// gradient, the error left is the miss squared)
export const ECHO_PAIR_STEP = 0.3
export const ECHO_LEG_STEP = 0.3
export const ECHO_NEAR = 4
export const ECHO_FAR_STRIDE = 1.5
export const ECHO_PAIR_STEPS = 48
export const ECHO_LEG_SHOTS = 20
export const ECHO_LEG_AIM = 0.002
// The blast's light table: angles round the blast from the axis toward the second hole (0) to the first (pi); distances
// r = r0 (exp(span w) - 1), w from 0 to 1, r0 a quarter of the gap, span reaching four times past the camera and the
// sheet. A texel no light reaches holds ECHO_NONE, so far below 0 that any share of it a read takes (Direct3D weighs in
// 256ths) leaves the read below 0
export const ECHO_TABLE_ANGLES = 128
export const ECHO_TABLE_RADII = 128
export const ECHO_NONE = -10000

export const ECHO_PAIR_GLSL = `  // The pull on light in the field of two still holes (blast_echo.ts, pair_metric.ts in light's limit): the
  // Into pull: light's acceleration by its affine parameter at x moving at v; holes at first.xyz and second.xyz, r_s in
  // .w, shared = s1 s2 / (2 gap). Also the lapse squared and h(v, v). False at a horizon
  bool echoPull (vec3 x, vec3 v, vec4 first, vec4 second, float shared, out vec3 pull, out float lapseSq, out float stretched) {
    pull = vec3(0.0);
    lapseSq = 0.0;
    stretched = 0.0;
    vec3 d1 = x - first.xyz;
    vec3 d2 = x - second.xyz;
    // Four divisions in the whole call, the rest products
    float inverse1 = inversesqrt(dot(d1, d1));
    float inverse2 = inversesqrt(dot(d2, d2));
    float r1 = dot(d1, d1) * inverse1;
    float r2 = dot(d2, d2) * inverse2;
    if (r1 <= first.w * 1.0001 || r2 <= second.w * 1.0001) return false;
    vec3 n1 = d1 * inverse1;
    vec3 n2 = d2 * inverse2;
    float speedSq = dot(v, v);
    float along1 = dot(n1, v);
    float along2 = dot(n2, v);
    float a1 = first.w / (r1 - first.w);
    float a2 = second.w / (r2 - second.w);
    float f1 = 1.0 - first.w * inverse1;
    float f2 = 1.0 - second.w * inverse2;
    float k = dot(n1, n2);
    float across = 0.5 * first.w * second.w;
    float inverseSq = inverse1 * inverse1 + inverse2 * inverse2;
    float cube1 = inverse1 * inverse1 * inverse1;
    float cube2 = inverse2 * inverse2 * inverse2;
    // The line from the main hole to the second is (r1 n1 - r2 n2) / gap: its part along each radius
    float gap = length(second.xyz - first.xyz);
    float line1 = (r1 - r2 * k) / gap;
    float line2 = (r1 * k - r2) / gap;
    lapseSq = f1 * f2 + shared * (inverse1 + inverse2) - across * (k * inverseSq + line1 * inverse1 * inverse1 - line2 * inverse2 * inverse2);
    if (lapseSq <= 0.0) return false;
    stretched = speedSq + a1 * along1 * along1 + a2 * along2 * along2;
    float time = 0.5 * stretched / lapseSq;
    // a / (r - r_s) is a^2 / r_s
    float c1 = -0.5 * a1 * a1 / first.w * along1 * along1 + a1 * (speedSq - along1 * along1) * inverse1 + time * ((first.w * f2 - shared) * inverse1 * inverse1 +
      across * (2.0 * k * cube1 - inverseSq * (inverse2 - k * inverse1) + r1 / gap * (cube2 - cube1) + 3.0 * line1 * cube1));
    float c2 = -0.5 * a2 * a2 / second.w * along2 * along2 + a2 * (speedSq - along2 * along2) * inverse2 + time * ((second.w * f1 - shared) * inverse2 * inverse2 +
      across * (2.0 * k * cube2 - inverseSq * (inverse1 - k * inverse2) - r2 / gap * (cube2 - cube1) - 3.0 * line2 * cube2));
    // The acceleration stays in the plane of the radii: p n1 + q n2
    float whole = (1.0 + a1) * (1.0 + a2) - a1 * a2 * k * k;
    pull = ((a1 * k * c2 - (1.0 + a2) * c1) * n1 + (a2 * k * c1 - (1.0 + a1) * c2) * n2) / whole;
    return true;
  }

  // h(a, b) at x, the space of the two holes
  float echoMetric (vec3 x, vec3 a, vec3 b, vec4 first, vec4 second) {
    vec3 d1 = x - first.xyz;
    vec3 d2 = x - second.xyz;
    float q1 = dot(d1, d1);
    float q2 = dot(d2, d2);
    float r1 = sqrt(q1);
    float r2 = sqrt(q2);
    return dot(a, b) + first.w / (r1 - first.w) * dot(d1, a) * dot(d1, b) / q1 + second.w / (r2 - second.w) * dot(d2, a) * dot(d2, b) / q2;
  }

  // One RK4 step of h in the affine parameter; pull and lapse squared at x handed in. clocks: dt / dl = E / N^2 at its
  // start, middle (the two middle stages' mean) and end. False where a stage reaches a horizon
  bool echoStep (vec3 x, vec3 v, float h, vec3 pull, float lapseSq, float energy, vec4 first, vec4 second, float shared,
    out vec3 nextX, out vec3 nextV, out vec3 clocks) {
    nextX = x;
    nextV = v;
    clocks = vec3(0.0);
    vec3 a2;
    vec3 a3;
    vec3 a4;
    float l2;
    float l3;
    float l4;
    float s;
    vec3 x2 = x + 0.5 * h * v;
    vec3 v2 = v + 0.5 * h * pull;
    if (!echoPull(x2, v2, first, second, shared, a2, l2, s)) return false;
    vec3 x3 = x + 0.5 * h * v2;
    vec3 v3 = v + 0.5 * h * a2;
    if (!echoPull(x3, v3, first, second, shared, a3, l3, s)) return false;
    vec3 x4 = x + h * v3;
    vec3 v4 = v + h * a3;
    if (!echoPull(x4, v4, first, second, shared, a4, l4, s)) return false;
    clocks = energy * vec3(1.0 / lapseSq, 0.5 / l2 + 0.5 / l3, 1.0 / l4);
    nextX = x + h / 6.0 * (v + 2.0 * v2 + 2.0 * v3 + v4);
    nextV = v + h / 6.0 * (pull + 2.0 * a2 + 2.0 * a3 + a4);
    return true;
  }

  // Most a step may go at share 1 near a hole of size r_s, r from it: the distance to its horizon, longer past
  // ECHO_NEAR horizon distances as the pull weakens (RK4's step error grows as (h / r)^4 r_s / r), to ECHO_FAR_STRIDE
  // times it. 6.1 steps a pixel round the default pair (8.3 by the distance alone), and tau 0.007 r_s from light
  // followed finely; growth unbounded left 2.6 r_s over a camera 770 r_s off, growth from 1.5 distances to twice left
  // 0.04
  float echoStride (float r, float size) {
    float t = (r - size) / size;
    return (r - size) * clamp(sqrt(sqrt(t / ${ECHO_NEAR.toFixed(1)})), 1.0, ${ECHO_FAR_STRIDE.toFixed(1)});
  }

  // Hermite cubic of a step's two ends and velocities, t from 0 to 1
  vec3 echoCurve (vec3 x, vec3 v, vec3 nextX, vec3 nextV, float h, float t) {
    float t2 = t * t;
    float t3 = t2 * t;
    return (2.0 * t3 - 3.0 * t2 + 1.0) * x + (t3 - 2.0 * t2 + t) * h * v + (3.0 * t2 - 2.0 * t3) * nextX + (t3 - t2) * h * nextV;
  }

  // Light from x moving at v until it crosses the plane dot(x, way) = level from below, or, with way 0, the sphere |x|
  // = level round the origin outward.
  // - 1 where it does: its place, velocity, time and the angle round the origin in the xy plane, counted on from its
  //   launch's.
  // - -1 or -2 where the first or second hole takes it, it is lost within 1.5 r_s of one, or, toward the sphere, its
  //   heading has turned past half a turn (gone round a hole, it reaches the sphere later than light bent less): the
  //   hole it came closest to, in its r_s. 0 where lost elsewhere.
  // - A step, a share of the distance to the nearer horizon, takes it past the plane or sphere by at most half that
  //   share of the nearer hole's distance.
  // - Clock: Simpson's on the step's stages. The crossing step is cut where its cubic (echoCurve) crosses, by two
  //   secants, its clock taken there as the quadratic through the stages' clocks: a straight cut and a share of the
  //   step's clock left 0.015 r_s of a 17 r_s ray past the close pair, this 0.0001.
  float echoMarch (vec3 x, vec3 v, vec4 first, vec4 second, float shared, vec3 way, float level, float share,
    out vec3 place, out vec3 heading, out float time, out float turn) {
    place = x;
    heading = v;
    time = 0.0;
    turn = atan(v.y, v.x);
    float bent = 0.0;
    bool round = dot(way, way) == 0.0;
    // Closest approach to each hole in its r_s, naming the one it ran into
    float close1 = length(x - first.xyz) / first.w;
    float close2 = length(x - second.xyz) / second.w;
    float taken = close1 < close2 ? -1.0 : -2.0;
    vec3 pull;
    float lapseSq;
    float stretched;
    if (!echoPull(x, v, first, second, shared, pull, lapseSq, stretched)) return taken;
    float energy = sqrt(lapseSq * stretched);
    float gap = (round ? length(x) : dot(x, way)) - level;
    for (int i = 0; i < ${ECHO_PAIR_STEPS}; i++) {
      float near1 = length(x - first.xyz);
      float near2 = length(x - second.xyz);
      close1 = min(close1, near1 / first.w);
      close2 = min(close2, near2 / second.w);
      taken = close1 < close2 ? -1.0 : -2.0;
      if (i > 0) {
        if (!echoPull(x, v, first, second, shared, pull, lapseSq, stretched)) return taken;
      }
      // Back onto the light cone, so the clock is the energy's: only the parameter changes
      float onCone = energy / sqrt(lapseSq * stretched);
      v *= onCone;
      pull *= onCone * onCone;
      float speed = length(v);
      float h = share * min(echoStride(near1, first.w), echoStride(near2, second.w)) / speed;
      float outward = length(x);
      float rate = round ? (outward > 0.0 ? dot(x, v) / outward : speed) : dot(v, way);
      if (rate > 0.0 && gap < 0.0) h = min(h, (-gap + 0.5 * share * min(near1, near2)) / rate);
      vec3 nextX;
      vec3 nextV;
      vec3 clocks;
      if (!echoStep(x, v, h, pull, lapseSq, energy, first, second, shared, nextX, nextV, clocks)) return taken;
      float next = (round ? length(nextX) : dot(nextX, way)) - level;
      float turned = 0.0;
      if (round) {
        turned = outward > 0.0 ? atan(x.x * nextX.y - x.y * nextX.x, dot(x.xy, nextX.xy)) : atan(nextX.y, nextX.x) - turn;
        bent += atan(v.x * nextV.y - v.y * nextV.x, dot(v.xy, nextV.xy));
        if (abs(bent) > ${Math.PI}) {
          place = nextX;
          heading = nextV;
          return taken;
        }
      }
      if (next >= 0.0) {
        float share = -gap / (next - gap);
        float lo = 0.0;
        float gapLo = gap;
        float hi = 1.0;
        float gapHi = next;
        for (int k = 0; k < 2; k++) {
          vec3 at = echoCurve(x, v, nextX, nextV, h, share);
          float across = (round ? length(at) : dot(at, way)) - level;
          if (across < 0.0) {
            lo = share;
            gapLo = across;
          } else {
            hi = share;
            gapHi = across;
          }
          share = lo + (hi - lo) * -gapLo / (gapHi - gapLo);
        }
        place = echoCurve(x, v, nextX, nextV, h, share);
        heading = mix(v, nextV, share);
        time += h * share * (clocks.x + share * (-1.5 * clocks.x + 2.0 * clocks.y - 0.5 * clocks.z) + share * share * (2.0 * clocks.x - 4.0 * clocks.y + 2.0 * clocks.z) / 3.0);
        turn += turned * share;
        return 1.0;
      }
      time += h * (clocks.x + 4.0 * clocks.y + clocks.z) / 6.0;
      turn += turned;
      x = nextX;
      v = nextV;
      gap = next;
    }
    place = x;
    heading = v;
    close1 = min(close1, length(x - first.xyz) / first.w);
    close2 = min(close2, length(x - second.xyz) / second.w);
    return length(x - first.xyz) < 1.5 * first.w || length(x - second.xyz) < 1.5 * second.w ? (close1 < close2 ? -1.0 : -2.0) : 0.0;
  }

  // The blast's light from the origin, holes on the x axis (first.x < 0 < second.x), to (px, py) of their plane, py >=
  // 0: how much later than its distance at c it gets there, or ECHO_NONE where none does.
  // - A ray launched at psi from the axis toward the second hole reaches the point's distance the further round the
  //   more psi grows, up to rays the first hole takes, and the less round down to rays the second takes or bends round:
  //   psi is found between them by regula falsi (Anderson and Bjorck's: Illinois's halving took 20 shots where a ray
  //   round a hole stood at one end, this 17).
  // - A shot within ECHO_LEG_AIM of the distance has its time carried to the point along the arrival time's gradient.
  float echoLeg (float px, float py, vec4 first, vec4 second, float shared) {
    float dist = length(vec2(px, py));
    if (dist <= 0.0) return 0.0;
    float aim = atan(py, px);
    // At the blast both radii lie along the axis, which its space stretches alone
    float squeeze = 1.0 / sqrt(1.0 + first.w / (-first.x - first.w) + second.w / (second.x - second.w));
    float lo = 0.0;
    float hi = ${Math.PI};
    float missLo = 0.0;
    float missHi = 0.0;
    bool finiteLo = false;
    bool finiteHi = false;
    float side = 0.0;
    float psi = aim;
    for (int i = 0; i < ${ECHO_LEG_SHOTS}; i++) {
      vec3 place;
      vec3 heading;
      float time;
      float turn;
      float state = echoMarch(vec3(0.0), vec3(cos(psi) * squeeze, sin(psi), 0.0), first, second, shared, vec3(0.0), dist, ${ECHO_LEG_STEP.toFixed(2)}, place, heading, time, turn);
      bool finite = state > 0.0;
      float miss = finite ? (turn - aim) * dist : 0.0;
      if (finite && abs(miss) < ${ECHO_LEG_AIM} * dist) {
        vec3 pull;
        float lapseSq;
        float stretched;
        if (!echoPull(place, heading, first, second, shared, pull, lapseSq, stretched)) return ${ECHO_NONE.toFixed(1)};
        time += echoMetric(place, heading, vec3(px, py, 0.0) - place, first, second) / sqrt(lapseSq * stretched);
        return max(time - dist, 0.0);
      }
      // Beyond the root, toward the first hole: round past the point, taken or bent round by the first hole, or lost on
      // the way round
      bool beyond = finite ? miss > 0.0 : (state < 0.0 ? state > -1.5 : turn > aim);
      // Anderson-Bjorck: an end kept twice has its miss scaled by how far the other end's has fallen, by half where
      // either of those misses is no miss
      if (beyond) {
        if (side > 0.0) {
          float keep = finite && finiteHi ? 1.0 - miss / missHi : 0.5;
          missLo *= keep > 0.0 ? keep : 0.5;
        }
        hi = psi;
        finiteHi = finite;
        missHi = miss;
        side = 1.0;
      } else {
        if (side < 0.0) {
          float keep = finite && finiteLo ? 1.0 - miss / missLo : 0.5;
          missHi *= keep > 0.0 ? keep : 0.5;
        }
        lo = psi;
        finiteLo = finite;
        missLo = miss;
        side = -1.0;
      }
      if (finiteLo && finiteHi) {
        psi = lo + (hi - lo) * -missLo / (missHi - missLo);
      } else if (finite) {
        float next = psi - miss / dist;
        psi = next > lo && next < hi ? next : 0.5 * (lo + hi);
      } else {
        psi = 0.5 * (lo + hi);
      }
    }
    return ${ECHO_NONE.toFixed(1)};
  }`

// The table's pass: texels are angle and distance round the blast, the holes on the x axis
export const echoTableFragmentShaderSource = `
  precision highp float;

  // Holes: each one's distance from the blast along the axis, then their r_s. Shape: shared term, r0 and the distances'
  // span (blast_echo.ts)
  uniform vec4 u_echoTableHoles;
  uniform vec4 u_echoTableShape;

${ECHO_PAIR_GLSL}

  void main () {
    vec2 cell = gl_FragCoord.xy - 0.5;
    float angle = ${Math.PI} * cell.x / ${(ECHO_TABLE_ANGLES - 1).toFixed(1)};
    float r = u_echoTableShape.y * (exp(u_echoTableShape.z * cell.y / ${(ECHO_TABLE_RADII - 1).toFixed(1)}) - 1.0);
    vec4 first = vec4(-u_echoTableHoles.x, 0.0, 0.0, u_echoTableHoles.z);
    vec4 second = vec4(u_echoTableHoles.y, 0.0, 0.0, u_echoTableHoles.w);
    gl_FragColor = vec4(echoLeg(r * cos(angle), r * sin(angle), first, second, u_echoTableShape.x), 0.0, 0.0, 1.0);
  }
`

// The composite's reading (in the variant with the echo): the pair's places, the camera's frame and the table
export const ECHO_PAIR_READ_GLSL = `  // A texel of the table, read at its centre
  float echoTexel (vec2 texel) {
    return texture2D(u_echoTable, (texel + 0.5) / vec2(${ECHO_TABLE_ANGLES.toFixed(1)}, ${ECHO_TABLE_RADII.toFixed(1)})).r;
  }

  // The table's read at place rel from the blast (blast_echo.ts): the light's delay over its distance at c, below 0
  // where none gets. Four texels weighed as a linear read would, no-light ones left out, none where the nearest is one:
  // a linear read took a share of such a texel and read none a whole texel past the band behind a hole where light gets
  // nowhere, 0.27 r_s beyond it at the close pair's main hole
  float echoTableAt (vec3 rel, vec3 axis) {
    float along = dot(rel, axis);
    float off = length(rel - along * axis);
    vec2 at = vec2(atan(off, along) / PI * ${(ECHO_TABLE_ANGLES - 1).toFixed(1)},
      clamp(log(1.0 + length(rel) / u_echoPair_r0) / u_echoPair_span, 0.0, 1.0) * ${(ECHO_TABLE_RADII - 1).toFixed(1)});
    vec2 low = min(floor(at), vec2(${(ECHO_TABLE_ANGLES - 2).toFixed(1)}, ${(ECHO_TABLE_RADII - 2).toFixed(1)}));
    vec2 share = at - low;
    vec4 texels = vec4(echoTexel(low), echoTexel(low + vec2(1.0, 0.0)), echoTexel(low + vec2(0.0, 1.0)), echoTexel(low + vec2(1.0)));
    vec4 weights = vec4((1.0 - share.x) * (1.0 - share.y), share.x * (1.0 - share.y), (1.0 - share.x) * share.y, share.x * share.y);
    vec4 lit = step(${(ECHO_NONE / 2).toFixed(1)}, texels);
    float nearest = dot(lit, vec4(share.x < 0.5 && share.y < 0.5, share.x >= 0.5 && share.y < 0.5, share.x < 0.5 && share.y >= 0.5,
      share.x >= 0.5 && share.y >= 0.5));
    float weight = dot(weights, lit);
    return nearest > 0.0 && weight > 0.0 ? dot(weights * lit, texels) / weight : ${ECHO_NONE.toFixed(1)};
  }

  // echoGrain round a pair, for the camera's ray along "look" (its frame): (0, distance from the blast, tau), y below 0
  // where none is seen; "place": the grain's. Straight light: tau = |P - B| + |P| - |B|. Bent: the ray followed through
  // the pair's field to the sheet, tau the light-times blast to grain + grain to camera - blast to camera
  vec3 echoPairGrain (vec3 look, out vec3 place) {
    vec3 way = normalize(look);
    vec3 blast = vec3(u_echoBlast_x, u_echoBlast_y, u_echoBlast_z);
    vec3 facing = vec3(u_echoSheet_x, u_echoSheet_y, u_echoSheet_z);
    place = vec3(0.0, 0.0, 1.0);
    float toward = dot(way, facing);
    if (toward <= 0.0 || u_echoSheet_level <= 0.0) return vec3(0.0, -1.0, 0.0);
    vec3 straightAt = way * u_echoSheet_level / toward;
    float straightFrom = length(straightAt - blast);
    vec3 straight = vec3(0.0, straightFrom, straightFrom + length(straightAt) - u_echoBlast_far);
    place = straightAt;
    if (u_echo_traced <= 0.0) return straight;
    vec4 first = vec4(u_echoFirst_x, u_echoFirst_y, u_echoFirst_z, u_echoFirst_size);
    vec4 second = vec4(u_echoSecond_x, u_echoSecond_y, u_echoSecond_z, u_echoSecond_size);
    // The camera's own frame: its space stretches the ways to the holes
    vec3 v = way.x * vec3(u_echoLookX_x, u_echoLookX_y, u_echoLookX_z) + way.y * vec3(u_echoLookY_x, u_echoLookY_y, u_echoLookY_z) +
      way.z * vec3(u_echoLookZ_x, u_echoLookZ_y, u_echoLookZ_z);
    vec3 grain;
    vec3 heading;
    float time;
    float turn;
    if (echoMarch(vec3(0.0), v, first, second, u_echoPair_shared, facing, u_echoSheet_level, ${ECHO_PAIR_STEP.toFixed(2)}, grain, heading, time, turn) <= 0.0) return vec3(0.0, -1.0, 0.0);
    vec3 axis = normalize(second.xyz - first.xyz);
    float there = echoTableAt(grain - blast, axis);
    float here = echoTableAt(-blast, axis);
    if (there < 0.0 || here < 0.0) return vec3(0.0, -1.0, 0.0);
    float from = length(grain - blast);
    place = mix(straightAt, grain, u_echo_traced);
    return mix(straight, vec3(0.0, from, from + there + time - u_echoBlast_far - here), u_echo_traced);
  }`

/** echoPull's twin: acceleration into `pull`, returns [lapse squared, h(v, v)]; null at a horizon */
function pairLight (first: readonly number[], second: readonly number[], shared: number, x: readonly number[], v: readonly number[], pull: number[]) {
  const d1 = [x[0] - first[0], x[1] - first[1], x[2] - first[2]]
  const d2 = [x[0] - second[0], x[1] - second[1], x[2] - second[2]]
  const r1 = Math.hypot(d1[0], d1[1], d1[2])
  const r2 = Math.hypot(d2[0], d2[1], d2[2])
  if (r1 <= first[3] * 1.0001 || r2 <= second[3] * 1.0001) return null
  const n1 = d1.map(c => c / r1)
  const n2 = d2.map(c => c / r2)
  const speedSq = v[0] * v[0] + v[1] * v[1] + v[2] * v[2]
  const along1 = n1[0] * v[0] + n1[1] * v[1] + n1[2] * v[2]
  const along2 = n2[0] * v[0] + n2[1] * v[1] + n2[2] * v[2]
  const a1 = first[3] / (r1 - first[3])
  const a2 = second[3] / (r2 - second[3])
  const f1 = 1 - first[3] / r1
  const f2 = 1 - second[3] / r2
  const k = n1[0] * n2[0] + n1[1] * n2[1] + n1[2] * n2[2]
  const across = 0.5 * first[3] * second[3]
  const inverseSq = 1 / (r1 * r1) + 1 / (r2 * r2)
  const cube1 = 1 / (r1 * r1 * r1)
  const cube2 = 1 / (r2 * r2 * r2)
  const gap = Math.hypot(second[0] - first[0], second[1] - first[1], second[2] - first[2])
  const line1 = (r1 - r2 * k) / gap
  const line2 = (r1 * k - r2) / gap
  const lapseSq = f1 * f2 + shared * (1 / r1 + 1 / r2) - across * (k * inverseSq + line1 / (r1 * r1) - line2 / (r2 * r2))
  if (!(lapseSq > 0)) return null
  const stretched = speedSq + a1 * along1 * along1 + a2 * along2 * along2
  const time = 0.5 * stretched / lapseSq
  const c1 = -0.5 * a1 / (r1 - first[3]) * along1 * along1 + a1 * (speedSq - along1 * along1) / r1 + time * ((first[3] * f2 - shared) / (r1 * r1) +
    across * (2 * k * cube1 - inverseSq * (1 / r2 - k / r1) + r1 / gap * (cube2 - cube1) + 3 * line1 * cube1))
  const c2 = -0.5 * a2 / (r2 - second[3]) * along2 * along2 + a2 * (speedSq - along2 * along2) / r2 + time * ((second[3] * f1 - shared) / (r2 * r2) +
    across * (2 * k * cube2 - inverseSq * (1 / r1 - k / r2) - r2 / gap * (cube2 - cube1) - 3 * line2 * cube2))
  const whole = (1 + a1) * (1 + a2) - a1 * a2 * k * k
  const p = (a1 * k * c2 - (1 + a2) * c1) / whole
  const q = (a2 * k * c1 - (1 + a1) * c2) / whole
  for (let c = 0; c < 3; c++) pull[c] = p * n1[c] + q * n2[c]
  return [lapseSq, stretched]
}

function pairMetric (first: readonly number[], second: readonly number[], x: readonly number[], a: readonly number[], b: readonly number[]) {
  let sum = a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
  for (const hole of [first, second]) {
    const d = [x[0] - hole[0], x[1] - hole[1], x[2] - hole[2]]
    const q = d[0] * d[0] + d[1] * d[1] + d[2] * d[2]
    const r = Math.sqrt(q)
    sum += hole[3] / (r - hole[3]) * (d[0] * a[0] + d[1] * a[1] + d[2] * a[2]) * (d[0] * b[0] + d[1] * b[1] + d[2] * b[2]) / q
  }
  return sum
}

/** step: a share of the distance to the nearer horizon; steps: at most */
export interface PairSteps { step: number, steps: number }
// The card's, and the reference's: steps ten times finer, as many as needed, which hold a 17 r_s ray past the close
// pair (Size 0.8 at Distance 4) to 5e-10 r_s of steps a thousand times finer, where the card's hold 0.0001
export const PAIR_CARD: PairSteps = { step: ECHO_PAIR_STEP, steps: ECHO_PAIR_STEPS }
export const LEG_CARD: PairSteps = { step: ECHO_LEG_STEP, steps: ECHO_PAIR_STEPS }
export const PAIR_FINE: PairSteps = { step: ECHO_LEG_STEP / 10, steps: 100000 }

interface PairHit { state: number, place: number[], heading: number[], time: number, turn: number }

const length3 = (w: readonly number[]) => Math.hypot(w[0], w[1], w[2])

/** echoStride's twin. */
export const pairStride = (r: number, size: number) => (r - size) * Math.min(Math.max(Math.sqrt(Math.sqrt((r - size) / size / ECHO_NEAR)), 1), ECHO_FAR_STRIDE)

/** echoMarch's twin */
export function pairMarch (first: readonly number[], second: readonly number[], shared: number, x0: readonly number[], v0: readonly number[],
  way: readonly number[], level: number, { step, steps }: PairSteps = PAIR_CARD): PairHit {
  let x = [...x0]
  let v = [...v0]
  let time = 0
  let turn = Math.atan2(v[1], v[0])
  let bent = 0
  const round = way[0] === 0 && way[1] === 0 && way[2] === 0
  const across = (y: readonly number[]) => (round ? length3(y) : y[0] * way[0] + y[1] * way[1] + y[2] * way[2]) - level
  const pull = [0, 0, 0]
  const a2 = [0, 0, 0]
  const a3 = [0, 0, 0]
  const a4 = [0, 0, 0]
  let close1 = Infinity
  let close2 = Infinity
  const nearTo = (y: readonly number[]) => {
    const near1 = Math.hypot(y[0] - first[0], y[1] - first[1], y[2] - first[2])
    const near2 = Math.hypot(y[0] - second[0], y[1] - second[1], y[2] - second[2])
    close1 = Math.min(close1, near1 / first[3])
    close2 = Math.min(close2, near2 / second[3])
    return [near1, near2]
  }
  const hole = () => close1 < close2 ? -1 : -2
  const taken = (): PairHit => ({ state: hole(), place: x, heading: v, time, turn })
  nearTo(x)
  let here = pairLight(first, second, shared, x, v, pull)
  if (!here) return taken()
  const energy = Math.sqrt(here[0] * here[1])
  let gap = across(x)
  for (let i = 0; i < steps; i++) {
    const [near1, near2] = nearTo(x)
    if (i > 0) {
      here = pairLight(first, second, shared, x, v, pull)
      if (!here) return taken()
    }
    const onCone = energy / Math.sqrt(here[0] * here[1])
    v = v.map(c => c * onCone)
    for (let c = 0; c < 3; c++) pull[c] *= onCone * onCone
    const speed = length3(v)
    let h = step * Math.min(pairStride(near1, first[3]), pairStride(near2, second[3])) / speed
    const outward = length3(x)
    const rate = round ? (outward > 0 ? (x[0] * v[0] + x[1] * v[1] + x[2] * v[2]) / outward : speed) : v[0] * way[0] + v[1] * way[1] + v[2] * way[2]
    if (rate > 0 && gap < 0) h = Math.min(h, (-gap + 0.5 * step * Math.min(near1, near2)) / rate)
    const x2 = x.map((c, k) => c + 0.5 * h * v[k])
    const v2 = v.map((c, k) => c + 0.5 * h * pull[k])
    const l2 = pairLight(first, second, shared, x2, v2, a2)
    if (!l2) return taken()
    const x3 = x.map((c, k) => c + 0.5 * h * v2[k])
    const v3 = v.map((c, k) => c + 0.5 * h * a2[k])
    const l3 = pairLight(first, second, shared, x3, v3, a3)
    if (!l3) return taken()
    const x4 = x.map((c, k) => c + h * v3[k])
    const v4 = v.map((c, k) => c + h * a3[k])
    const l4 = pairLight(first, second, shared, x4, v4, a4)
    if (!l4) return taken()
    const c1 = energy / here[0]
    const cm = energy * (0.5 / l2[0] + 0.5 / l3[0])
    const c4 = energy / l4[0]
    const nextX = x.map((c, k) => c + h / 6 * (v[k] + 2 * v2[k] + 2 * v3[k] + v4[k]))
    const nextV = v.map((c, k) => c + h / 6 * (pull[k] + 2 * a2[k] + 2 * a3[k] + a4[k]))
    const next = across(nextX)
    const turned = round ? (outward > 0 ? Math.atan2(x[0] * nextX[1] - x[1] * nextX[0], x[0] * nextX[0] + x[1] * nextX[1]) : Math.atan2(nextX[1], nextX[0]) - turn) : 0
    if (round) {
      bent += Math.atan2(v[0] * nextV[1] - v[1] * nextV[0], v[0] * nextV[0] + v[1] * nextV[1])
      if (Math.abs(bent) > Math.PI) return { state: hole(), place: nextX, heading: nextV, time, turn }
    }
    if (next >= 0) {
      // echoCurve's twin, cut by two secants
      const curve = (t: number) => {
        const t2 = t * t
        const t3 = t2 * t
        return x.map((c, k) => (2 * t3 - 3 * t2 + 1) * c + (t3 - 2 * t2 + t) * h * v[k] + (3 * t2 - 2 * t3) * nextX[k] + (t3 - t2) * h * nextV[k])
      }
      let share = -gap / (next - gap)
      let lo = 0
      let gapLo = gap
      let hi = 1
      let gapHi = next
      for (let k = 0; k < 2; k++) {
        const crossed = across(curve(share))
        if (crossed < 0) {
          lo = share
          gapLo = crossed
        } else {
          hi = share
          gapHi = crossed
        }
        share = lo + (hi - lo) * -gapLo / (gapHi - gapLo)
      }
      const clock = h * share * (c1 + share * (-1.5 * c1 + 2 * cm - 0.5 * c4) + share * share * (2 * c1 - 4 * cm + 2 * c4) / 3)
      return { state: 1, place: curve(share), heading: v.map((c, k) => c + (nextV[k] - c) * share), time: time + clock, turn: turn + turned * share }
    }
    time += h * (c1 + 4 * cm + c4) / 6
    turn += turned
    x = nextX
    v = nextV
    gap = next
  }
  const [near1, near2] = nearTo(x)
  return { state: near1 < 1.5 * first[3] || near2 < 1.5 * second[3] ? hole() : 0, place: x, heading: v, time, turn }
}

/**
 * echoLeg's twin (the time less the distance, or ECHO_NONE), the holes at -d1 and d2 on the x axis, r_s s1 and s2. With
 * PAIR_FINE and a miss of a millionth, the reference the table is held to
 */
export function pairLeg (d1: number, d2: number, s1: number, s2: number, shared: number, px: number, py: number,
  steps: PairSteps = LEG_CARD, { shots = ECHO_LEG_SHOTS, aimed = ECHO_LEG_AIM } = {}) {
  const dist = Math.hypot(px, py)
  if (dist <= 0) return 0
  const first = [-d1, 0, 0, s1]
  const second = [d2, 0, 0, s2]
  const aim = Math.atan2(py, px)
  const squeeze = 1 / Math.sqrt(1 + s1 / (d1 - s1) + s2 / (d2 - s2))
  let lo = 0
  let hi = Math.PI
  let missLo = 0
  let missHi = 0
  let finiteLo = false
  let finiteHi = false
  let side = 0
  let psi = aim
  for (let i = 0; i < shots; i++) {
    const hit = pairMarch(first, second, shared, [0, 0, 0], [Math.cos(psi) * squeeze, Math.sin(psi), 0], [0, 0, 0], dist, steps)
    const finite = hit.state > 0
    const miss = finite ? (hit.turn - aim) * dist : 0
    if (finite && Math.abs(miss) < aimed * dist) {
      const pull = [0, 0, 0]
      const there = pairLight(first, second, shared, hit.place, hit.heading, pull)
      if (!there) return ECHO_NONE
      const to = [px - hit.place[0], py - hit.place[1], -hit.place[2]]
      const time = hit.time + pairMetric(first, second, hit.place, hit.heading, to) / Math.sqrt(there[0] * there[1])
      return Math.max(time - dist, 0)
    }
    const beyond = finite ? miss > 0 : (hit.state < 0 ? hit.state > -1.5 : hit.turn > aim)
    if (beyond) {
      if (side > 0) {
        const keep = finite && finiteHi ? 1 - miss / missHi : 0.5
        missLo *= keep > 0 ? keep : 0.5
      }
      hi = psi
      finiteHi = finite
      missHi = miss
      side = 1
    } else {
      if (side < 0) {
        const keep = finite && finiteLo ? 1 - miss / missLo : 0.5
        missHi *= keep > 0 ? keep : 0.5
      }
      lo = psi
      finiteLo = finite
      missLo = miss
      side = -1
    }
    if (finiteLo && finiteHi) psi = lo + (hi - lo) * -missLo / (missHi - missLo)
    else if (finite) {
      const next = psi - miss / dist
      psi = next > lo && next < hi ? next : 0.5 * (lo + hi)
    } else psi = 0.5 * (lo + hi)
  }
  return ECHO_NONE
}

// Offsets in echoTableShape's array; s1, s2 are the holes' r_s
export const ECHO_TABLE_SHAPE = { d1: 0, d2: 1, s1: 2, s2: 3, shared: 4, r0: 5, span: 6, length: 7 } as const

// A length of the shape, rounded to a ten-thousandth of itself
export const roundLength = (length: number) => Math.exp(Math.round(Math.log(length) * 10000) / 10000)

/**
 * The table's shape for echoPairFrame's `frame`, into `out` (ECHO_TABLE_SHAPE), allocating nothing. Lengths rounded to
 * a ten-thousandth, so a still pair keeps one table and a frame's table is the same whatever frame came before; r0 a
 * quarter of the gap, distances out to four times the camera's, the sheet's and the gap together, rounded up to a power
 * of two
 */
export function echoTableShape (out: Float64Array, frame: Float64Array, depth: number) {
  const F = ECHO_PAIR_FRAME
  const S = ECHO_TABLE_SHAPE
  const d1 = roundLength(frame[F.d1])
  const d2 = roundLength(frame[F.d2])
  const s1 = roundLength(frame[F.first + 3])
  const s2 = roundLength(frame[F.second + 3])
  const r0 = 0.25 * (d1 + d2)
  const reach = 2 ** Math.ceil(Math.log2(4 * (frame[F.blast + 3] + Math.abs(depth) + d1 + d2)))
  out[S.d1] = d1
  out[S.d2] = d2
  out[S.s1] = s1
  out[S.s2] = s2
  out[S.shared] = s1 * s2 / (2 * (d1 + d2))
  out[S.r0] = r0
  out[S.span] = Math.log(1 + reach / r0)
  return out
}

/** The table pass in TypeScript: a row per distance of ECHO_TABLE_ANGLES angles (as texImage2D takes it) */
export function echoTable (shape: ArrayLike<number>, steps: PairSteps = LEG_CARD) {
  const S = ECHO_TABLE_SHAPE
  const data = new Float32Array(ECHO_TABLE_ANGLES * ECHO_TABLE_RADII)
  for (let row = 0; row < ECHO_TABLE_RADII; row++) {
    const r = shape[S.r0] * (Math.exp(shape[S.span] * row / (ECHO_TABLE_RADII - 1)) - 1)
    for (let column = 0; column < ECHO_TABLE_ANGLES; column++) {
      const angle = Math.PI * column / (ECHO_TABLE_ANGLES - 1)
      data[row * ECHO_TABLE_ANGLES + column] = pairLeg(shape[S.d1], shape[S.d2], shape[S.s1], shape[S.s2], shape[S.shared], r * Math.cos(angle), r * Math.sin(angle), steps)
    }
  }
  return data
}

// Offsets in echoPairFrame's array; from `turn` on, blast_echo_moving.ts's (a pair that moves or spins): its turn, its
// light's pace, spins, the blast's own light-time to the camera, the sheet table's axis, PAIR_CLOCK's numbers, and the
// momentum of the light the camera sees with each hole's lag and the camera's moment (echoMovingFrame), and how much sooner the star exploded for it
// (sheetBlast)
export const ECHO_PAIR_FRAME = {
  first: 0, second: 4, blast: 8, sheet: 12, look: 16, shared: 25, d1: 26, d2: 27, turn: 28, slow: 31, firstSpin: 32, secondSpin: 35, here: 38, axis: 39,
  clock: 42, seen: 42 + PAIR_CLOCK.length, lags: 54 + PAIR_CLOCK.length, sight: 56 + PAIR_CLOCK.length, early: 57 + PAIR_CLOCK.length, length: 58 + PAIR_CLOCK.length
} as const

/**
 * The echo's frame round a pair, into `out` (ECHO_PAIR_FRAME), allocating nothing; false where the sheet stands at or
 * behind the camera.
 * - In, lengths in the main hole's r_s: the main hole along the unit way (mainX, mainY, mainZ) of the camera's frame,
 *   mainFar of its r_s away, r_s s1; the second along its own way, secondFar, s2.
 * - Out: the blast at their centre of mass, and its distance; the sheet square to the blast's direction, depth toward
 *   the camera, as unit normal and level; h^(-1/2) at the camera, which takes a seen direction to the velocity light
 *   leaves along (symmetric, by rows); the shared term; the holes' distances from the blast.
 */
export function echoPairFrame (out: Float64Array, mainX: number, mainY: number, mainZ: number, mainFar: number, s1: number,
  secondX: number, secondY: number, secondZ: number, secondFar: number, s2: number, depth: number) {
  const F = ECHO_PAIR_FRAME
  out[F.first] = mainX * mainFar
  out[F.first + 1] = mainY * mainFar
  out[F.first + 2] = mainZ * mainFar
  out[F.first + 3] = s1
  out[F.second] = secondX * secondFar
  out[F.second + 1] = secondY * secondFar
  out[F.second + 2] = secondZ * secondFar
  out[F.second + 3] = s2
  const bx = (s1 * out[F.first] + s2 * out[F.second]) / (s1 + s2)
  const by = (s1 * out[F.first + 1] + s2 * out[F.second + 1]) / (s1 + s2)
  const bz = (s1 * out[F.first + 2] + s2 * out[F.second + 2]) / (s1 + s2)
  const far = Math.hypot(bx, by, bz)
  out[F.blast] = bx
  out[F.blast + 1] = by
  out[F.blast + 2] = bz
  out[F.blast + 3] = far
  out[F.sheet] = bx / far
  out[F.sheet + 1] = by / far
  out[F.sheet + 2] = bz / far
  out[F.sheet + 3] = far - depth
  const gap = Math.hypot(out[F.second] - out[F.first], out[F.second + 1] - out[F.first + 1], out[F.second + 2] - out[F.first + 2])
  // gap 0: merged, the second's mass gone into the first's field
  out[F.shared] = gap > 0 ? s1 * s2 / (2 * gap) : 0
  out[F.d1] = gap * s2 / (s1 + s2)
  out[F.d2] = gap * s1 / (s1 + s2)
  // h at the camera = 1 + a1 n1 n1^T + a2 n2 n2^T. In the basis of n1 and the unit e square to it in the plane of the
  // ways to the holes it is [[1 + a1 + a2 k^2, a2 k m], [a2 k m, 1 + a2 m^2]], k = n1.n2, m = n2.e. h^(-1/2) is 1 off
  // that plane and the 2 x 2's on it
  const a1 = s1 / (mainFar - s1)
  const a2 = s2 / (secondFar - s2)
  const k = mainX * secondX + mainY * secondY + mainZ * secondZ
  let ex = secondX - k * mainX
  let ey = secondY - k * mainY
  let ez = secondZ - k * mainZ
  let m = Math.hypot(ex, ey, ez)
  if (m <= 1e-9) {
    // The holes on one line from the camera: any e square to it
    ex = Math.abs(mainX) < 0.9 ? 1 - mainX * mainX : -mainY * mainX
    ey = Math.abs(mainX) < 0.9 ? -mainX * mainY : 1 - mainY * mainY
    ez = Math.abs(mainX) < 0.9 ? -mainX * mainZ : -mainY * mainZ
    m = 0
  }
  const unit = Math.hypot(ex, ey, ez)
  ex /= unit
  ey /= unit
  ez /= unit
  const p = 1 + a1 + a2 * k * k
  const q = a2 * k * m
  const r = 1 + a2 * m * m
  // The 2 x 2's eigenvalues and its eigenvectors' turn
  const mean = 0.5 * (p + r)
  const half = Math.hypot(0.5 * (p - r), q)
  const turn = 0.5 * Math.atan2(2 * q, p - r)
  const c = Math.cos(turn)
  const s = Math.sin(turn)
  const big = 1 / Math.sqrt(mean + half) - 1
  const small = 1 / Math.sqrt(mean - half) - 1
  const ux = c * mainX + s * ex
  const uy = c * mainY + s * ey
  const uz = c * mainZ + s * ez
  const wx = -s * mainX + c * ex
  const wy = -s * mainY + c * ey
  const wz = -s * mainZ + c * ez
  out[F.look] = 1 + big * ux * ux + small * wx * wx
  out[F.look + 1] = big * ux * uy + small * wx * wy
  out[F.look + 2] = big * ux * uz + small * wx * wz
  out[F.look + 3] = out[F.look + 1]
  out[F.look + 4] = 1 + big * uy * uy + small * wy * wy
  out[F.look + 5] = big * uy * uz + small * wy * wz
  out[F.look + 6] = out[F.look + 2]
  out[F.look + 7] = out[F.look + 5]
  out[F.look + 8] = 1 + big * uz * uz + small * wz * wz
  return depth < far
}

/**
 * Reference echoPairGrain is held to, for the camera's ray along `look` in echoPairFrame's `frame`: steps ten times
 * finer, the blast's light shot to the grain and to the camera to a millionth of the distance. [x, y, z, distance from
 * the blast, tau], or null where none is seen
 */
export function echoPairTraced (frame: Float64Array, look: readonly number[]) {
  const F = ECHO_PAIR_FRAME
  const first = Array.from(frame.subarray(F.first, F.first + 4))
  const second = Array.from(frame.subarray(F.second, F.second + 4))
  const blast = Array.from(frame.subarray(F.blast, F.blast + 3))
  const facing = Array.from(frame.subarray(F.sheet, F.sheet + 3))
  const shared = frame[F.shared]
  const l = length3(look)
  const way = look.map(c => c / l)
  const v = [0, 1, 2].map(row => frame[F.look + 3 * row] * way[0] + frame[F.look + 3 * row + 1] * way[1] + frame[F.look + 3 * row + 2] * way[2])
  const hit = pairMarch(first, second, shared, [0, 0, 0], v, facing, frame[F.sheet + 3], PAIR_FINE)
  if (hit.state <= 0) return null
  const g = Math.hypot(second[0] - first[0], second[1] - first[1], second[2] - first[2])
  const axis = [(second[0] - first[0]) / g, (second[1] - first[1]) / g, (second[2] - first[2]) / g]
  const leg = (to: readonly number[]) => {
    const rel = [to[0] - blast[0], to[1] - blast[1], to[2] - blast[2]]
    const along = rel[0] * axis[0] + rel[1] * axis[1] + rel[2] * axis[2]
    const off = Math.hypot(rel[0] - along * axis[0], rel[1] - along * axis[1], rel[2] - along * axis[2])
    return pairLeg(frame[F.d1], frame[F.d2], first[3], second[3], shared, along, off, PAIR_FINE, { shots: 60, aimed: 1e-6 })
  }
  const there = leg(hit.place)
  const here = leg([0, 0, 0])
  if (there < 0 || here < 0) return null
  const from = Math.hypot(hit.place[0] - blast[0], hit.place[1] - blast[1], hit.place[2] - blast[2])
  return [hit.place[0], hit.place[1], hit.place[2], from, from + there + hit.time - frame[F.blast + 3] - here]
}

// The composite's echo fields layDustEcho writes and reads
export interface EchoLaid {
  echo: number
  echoPair: number
  echoMoving: number
  echoCarry: number
  echoLift: number
  echoTurn: number
  echoDeep: number
  traceU: number
  traceGrowth: number
  traceHorizon: number
  lensingFormed: number
  echoMainX: number
  echoMainY: number
  echoSecondX: number
  echoSecondY: number
  echoMainFar: number
  echoMainSize: number
  echoSecondFar: number
  echoSecondSize: number
  echoCamera: number
  echoDepth: number
  echoTraced: number
  echoUnit: number
  echoTurnX: number
  echoTurnY: number
  echoTurnZ: number
  echoSince: number
  echoFirstSpinX: number
  echoFirstSpinY: number
  echoFirstSpinZ: number
  echoSecondSpinX: number
  echoSecondSpinY: number
  echoSecondSpinZ: number
  echoClock: Float64Array
  lightSpeed: number
  lightPower: number
  lightRadius: number
  lightWidth: number
  echoPower: number
  echoPowerNow: number
  echoFrontFade: number
  echoGlowFade: number
  echoShockReach: number
  dustShock: number
  dustShockNow: number
}

// The scene's parts layDustEcho reads; echoLined and sceneClock are its scratch
export interface EchoParts {
  blast: BlastFrame
  echoLined: Float64Array
  pair: Pair
  settings: { focal: number, vanishX: number, vanishY: number, holeLift: number, holeTurn: number }
  world: World
  pose: ArrayLike<number>
  pairPlane: ArrayLike<number>
  spins: ArrayLike<number>
  sceneClock: Float64Array
}

export interface EchoClocks {
  viewportWidth: number
  viewportHeight: number
  shortSide: number
  explosionReach: number
  state: SimulationSettings
}

export interface EchoCamera {
  spinRight: number
  spinUp: number
  spinToward: number
  spin: number
  seenRight: number
  seenUp: number
  seenToward: number
  companionSpin: number
}

export interface EchoSeen {
  composite: EchoLaid
  holeX: number
  holeY: number
  holeScale: number
  centreX: number
  centreY: number
  centreScale: number
  holeSeen: boolean
  cameraU: number
  companionScale: number
  companionSlant: number
  mainCarried: HoleCarried
  secondCarried: HoleCarried
}

// Where a hole stands on the picture now, not when the light that draws it left it (`hole`: HoleCarried of
// camera_pose.ts), CSS pixels from the vanishing point, and how many times as far from the camera as it is drawn: the
// blast's light meets the pair by its clock, which counts from now
const standsNow = { x: 0, y: 0, far: 1 }
function layNow ({ stands, off }: HoleCarried, focal: number) {
  const x = stands[0] - off[0]
  const y = stands[1] - off[1]
  const z = stands[2] - off[2]
  standsNow.x = x / z * focal
  standsNow.y = y / z * focal
  standsNow.far = Math.sqrt((x * x + y * y + z * z) / (stands[0] * stands[0] + stands[1] * stands[1] + stands[2] * stands[2]))
}

// The light echo on the sheet of dust, and the pair's clock it is seen by, laid on the composite
export function layDustEcho (
  p: EchoParts, clocks: EchoClocks, twoHoles: { pairTime: number, secondSpin: number },
  flown: { horizon: number, massShare: number, pairUnit: number }, camera: EchoCamera,
  pulls: { spinShare: number, secondShare: number, skyOnly: boolean }, sights: EchoSeen, faces: { frontScale: number }
): void {
  const { blast, echoLined, pair, settings, world, pose, pairPlane, spins, sceneClock } = p
  const { viewportWidth, viewportHeight, shortSide, explosionReach, state } = clocks
  const { pairTime, secondSpin } = twoHoles
  const { horizon, massShare, pairUnit } = flown
  const { spinRight, spinUp, spinToward, spin, seenRight, seenUp, seenToward, companionSpin } = camera
  const { spinShare, secondShare, skyOnly } = pulls
  const {
    composite, holeX, holeY, holeScale, centreX, centreY, centreScale, holeSeen, cameraU, companionScale, companionSlant, mainCarried,
    secondCarried
  } = sights
  const { frontScale } = faces
  // Round one hole the blast stands at it, its rays the hole's: the camera stands where the lens's does (cameraU), in
  // r_s of the bending mass (a planet lighter than the hole bends by its own, traceU). With no hole: the focal length
  // times the slant of the blast's direction, in CSS pixels of the blast's depth, the sheet Dust Depth radii toward it
  // (the lattice's stand-in for a radius).
  // Round a pair the blast stands between the two, the rays the pair's field's: each hole where it stands now (layNow), the
  // main one 1 / cameraU of its r_s away with the mass that bends its light, the second 1 / companionU of its own r_s
  // (its size's share of the main one's), all in the main hole's r_s and those at the blast's depth.
  // A grain gets the blast's light as of its distance from it, however late its own light reaches the camera: front and
  // echo fade by that as they spread (their Fade, in seconds of the front's run), the matter's flare by the share of
  // its reach spent there. So the variant is drawn while a grain on the frame may still be seen lit:
  // - the light the nearest grain got shows in 8 bits and the front's seen run is short of the farthest grain's (at the
  //   frame's corner twice its distance, its two legs less the camera's, plus the holes' bend) plus what the echo holds
  //   after the front has passed;
  // - or the matter's flare on the nearest grain shows and its band may still stand on a grain of the frame.
  // Else no echo and no flare: the flat front would draw them in the blast's plane, seen at once.
  composite.echo = 0
  composite.echoPair = 0
  composite.echoMoving = 0
  composite.echoCarry = 0
  composite.echoLift = 0
  composite.echoTurn = 0
  composite.echoDeep = 0
  let grownEcho = false
  let dustDark = false
  // A pair merged when the star exploded, or held one by the Merger Clock, is one hole to the blast's light. One
  // merging while the light runs keeps its clock and the second's whole mass, as its light met it, whatever the main
  // hole has taken since: `pair.companion`, never `pair.left`
  const secondRadius = pair.companion * pairUnit
  const echoPair = secondRadius > 0 && companionScale > 0 && holeSeen && state.merger <= 0 && (pair.since < 0 || state.blast > pair.since)
  // skyOnly: the camera is in the past region of a shrinking space, where no light of the blast or its dust gets
  if (state.blast > 0 && skyOnly) dustDark = true
  else if (state.blast > 0 && (secondRadius === 0 || pair.since >= 0 || echoPair) && centreScale > 0) {
    let around = 0
    if (echoPair) {
      const mass = composite.traceU > 0 ? composite.traceU / cameraU : massShare
      const secondSize = secondRadius / horizon
      const companionU = cameraAt(secondRadius * companionScale / CRITICAL_IMPACT / companionSlant, settings.focal)
      composite.echoPair = 1
      layNow(mainCarried, settings.focal)
      composite.echoMainX = settings.vanishX + standsNow.x
      composite.echoMainY = settings.vanishY + standsNow.y
      composite.echoMainFar = standsNow.far / cameraU
      composite.echoMainSize = mass
      layNow(secondCarried, settings.focal)
      composite.echoSecondX = settings.vanishX + standsNow.x
      composite.echoSecondY = settings.vanishY + standsNow.y
      composite.echoSecondFar = standsNow.far * secondSize / companionU
      composite.echoSecondSize = secondSize
      // The blast stands between the two, no farther than the farther
      composite.echoCamera = 1 / Math.max(composite.echoMainFar, composite.echoSecondFar)
      composite.echoDepth = state.dustDepth * SHADOW_RADII
      composite.echoTraced = composite.traceU > 0 ? composite.lensingFormed : 0
      composite.echoUnit = horizon * centreScale / SHADOW_RADII
      around = mass + secondSize
      // A moving or spinning pair with bent light (blast_echo_moving.ts): its turn (axis times rate, radians per r_s /
      // c of the world's light; 0 once merged) in the sky camera's frame (x right, y down, z ahead) through this
      // frame's pose; the blast's light's pace; time since the star exploded, r_s / c; each hole's spin as the lens
      // sees it
      const lightTime = horizon / (SHADOW_RADII * world.light)
      const turning = pair.since >= 0 ? 0 : pair.omega * lightTime
      composite.echoTurnX = turning * (pose[0] * pairPlane[6] + pose[1] * pairPlane[7] + pose[2] * pairPlane[8])
      composite.echoTurnY = turning * (pose[3] * pairPlane[6] + pose[4] * pairPlane[7] + pose[5] * pairPlane[8])
      composite.echoTurnZ = turning * (pose[6] * pairPlane[6] + pose[7] * pairPlane[7] + pose[8] * pairPlane[8])
      composite.echoSince = state.blast / lightTime
      composite.echoFirstSpinX = spinRight * spinShare
      composite.echoFirstSpinY = -spinUp * spinShare
      composite.echoFirstSpinZ = -spinToward * spinShare
      composite.echoSecondSpinX = seenRight * secondShare
      composite.echoSecondSpinY = -seenUp * secondShare
      composite.echoSecondSpinZ = -seenToward * secondShare
      // The pair's clock (pair_clock.ts), in the main hole's r_s as it stands (the lens's, the merger's growth in it)
      // and r_s / c of the world's light, all as now or as the merger left them, turned into the camera's frame as the
      // turn is:
      // - Kepler's rate, Peters' closing and the Orbit Floor, as stepPair keeps them; the merger time (Infinity where
      //   the gap never closes, before now once they are one);
      // - precession as precessPair keeps it: the plane it has carried, the line in it, the spins as it has turned
      //   them, each as the lens sees it and as precession weighs it;
      // - the remnant: mass and spin by the closed forms, Merger Spin and, once merged, the kick it flies at by the
      //   pair's clock.
      const C = PAIR_CLOCK
      const unit = 1 / pair.growth
      const size = state.companionSize
      const merged = pair.since >= 0
      const closing = pair.closing * lightTime * unit ** 4
      const precessing = !merged && state.companionPrecession > 0 && (state.blackHoleSpin > 0 || secondSpin > 0)
      const pairSense = pair.omega < 0 ? -1 : 1
      sceneClock[C.kepler] = state.companionSpeed * pairTime * lightTime * Math.sqrt((1 + size) / 2) * unit ** 1.5
      sceneClock[C.closing] = closing
      sceneClock[C.floor] = pair.floor * unit
      sceneClock[C.gap] = pair.gap * SHADOW_RADII * unit
      sceneClock[C.top] = pair.top * lightTime * unit
      sceneClock[C.meet] = pair.meet * unit
      sceneClock[C.merger] = merged ? -pair.since / lightTime : closing > 0 ? closingSpan(sceneClock[C.gap], sceneClock[C.meet], closing, sceneClock[C.top]) : Infinity
      sceneClock[C.precess] = precessing ? 2 * state.companionSpeed * pairTime * state.companionPrecession * lightTime * unit ** 3 / 8 : 0
      sceneClock[C.lean] = precessing ? pairSense * size * Math.sqrt(2 / (1 + size) / unit) : 0
      sceneClock[C.ratio] = size
      sceneClock[C.share] = state.companionSpin
      for (let c = 0; c < 3; c++) {
        sceneClock[C.own + c] = precessing ? spins[c] : 0
        sceneClock[C.own + 3 + c] = precessing ? size * size * spins[3 + c] : 0
        sceneClock[C.base + c] = pairPlane[6 + c]
        sceneClock[C.line + c] = Math.cos(pair.phase) * pairPlane[c] + Math.sin(pair.phase) * pairPlane[3 + c]
        sceneClock[C.spins + c] = spins[c] * (spinShare > 0 ? spinShare : 1)
        sceneClock[C.spins + 3 + c] = spins[3 + c] * (secondShare > 0 ? secondShare : 1)
        sceneClock[C.mergedAt + c] = 0
        sceneClock[C.kick + c] = merged ? Math.abs(state.companionSpeed) * (c === 0 ? pair.kickX : c === 1 ? pair.kickY : pair.kickZ) : 0
      }
      sceneClock[C.mergedSize] = merged || closing > 0 ? mass * (1 + size) * pair.remnant * unit : 0
      // The remnant's spin as mergeSpins has it from the precessed spins; the clock works it out again from the spins
      // it carries to the merger
      sceneClock[C.mergedSpin] = sceneClock[C.mergedSize] > 0 ? pair.spin * pair.spinX : 0
      sceneClock[C.mergedSpin + 1] = sceneClock[C.mergedSize] > 0 ? pair.spin * pair.spinY : 0
      sceneClock[C.mergedSpin + 2] = sceneClock[C.mergedSize] > 0 ? pair.spin * pair.spinZ : 0
      composite.echoMainSize = mass * unit
      composite.echoClock.set(sceneClock)
      for (const vector of CLOCK_VECTORS) {
        for (let row = 0; row < 3; row++) {
          composite.echoClock[vector + row] = pose[3 * row] * sceneClock[vector] + pose[3 * row + 1] * sceneClock[vector + 1] + pose[3 * row + 2] * sceneClock[vector + 2]
        }
      }
      composite.echoMoving = composite.echoTraced > 0 && (turning !== 0 || spin > 0 || companionSpin > 0 || clockOn(composite.echoClock, 0)) ? 1 : 0
    } else if (holeSeen) {
      const mass = composite.traceU > 0 ? composite.traceU / cameraU : 1
      composite.echoCamera = cameraU * mass
      composite.echoDepth = state.dustDepth * SHADOW_RADII / mass
      composite.echoTraced = composite.traceU > 0 ? composite.lensingFormed : 0
      composite.echoUnit = horizon * holeScale / SHADOW_RADII * mass
      around = 1
      // A comoving camera: its rays and times are echoGrain's and echoLine's
      grownEcho = composite.echoTraced > 0 && composite.traceGrowth !== 0
    } else {
      const slant = Math.hypot(1, (centreX - settings.vanishX) / settings.focal, (centreY - settings.vanishY) / settings.focal)
      composite.echoCamera = 1 / (settings.focal * slant)
      composite.echoDepth = state.dustDepth * state.gridLatticeUnit * shortSide * centreScale
      composite.echoTraced = 0
      composite.echoUnit = 1
    }
    const speed = Math.max(composite.lightSpeed, 1e-9)
    composite.echoFrontFade = 1 / (speed * state.lightPowerDecay)
    composite.echoGlowFade = 1 / (speed * state.echoPowerDecay)
    composite.echoShockReach = explosionReach * frontScale
    const nearest = Math.abs(composite.echoDepth) * composite.echoUnit
    const struckNear = composite.dustShock * Math.max(1 - nearest / Math.max(composite.echoShockReach, 1e-9), 0) >= FADED
    const lights = composite.lightPower * Math.exp(-nearest * composite.echoFrontFade) >= FADED ||
      composite.echoPower * Math.exp(-nearest * composite.echoGlowFade) >= FADED || struckNear
    const blastX = echoPair ? centreX : holeX
    const blastY = echoPair ? centreY : holeY
    const sx = Math.max(blastX, viewportWidth - blastX)
    const sy = Math.max(blastY, viewportHeight - blastY)
    const corner = Math.hypot(sx, sy) / settings.focal
    const far = 1 / Math.max(composite.echoCamera, 1e-12)
    const reach = Math.hypot(composite.echoDepth, Math.max(far - composite.echoDepth, 0) * corner)
    // Per r_s of hole: Shapiro delay, some 2 ln of the distances, plus a ray's turn round the photon sphere
    const bend = around * (2 * Math.log(1 + far * reach) + 10)
    // Farthest grain's delay, 2 reach + bend. Comoving camera (McVittie's clock): that bound over e = sqrt(1 - (g
    // b')^2) of the frame corner's ray, plus the radial light's time to the camera (at most far + ln(far)) times 1 / e
    // - 1 (the ray's leg out takes off its growth's share at least the radial light's, its term g / (u (e s u + g S))
    // the larger; the leg in behind the hole is held by the second bend), plus the carry. Then the far clock's run
    // along the camera's line over that (echoLine), the clock the front is drawn by: no end where the line meets the
    // hole's horizon first. Shrinking space: the line goes back out, its end the growth's horizon (1 / traceHorizon),
    // which the blast's light never passes; the carry is below 0; a grain past the camera adds the radial light's
    // slowing toward that horizon (echoOutward).
    let delayMost = 2 * reach + bend
    if (grownEcho) {
      const g = composite.traceGrowth
      const u = composite.echoCamera
      const lift = settings.holeLift
      const deep = grownHorizon(Math.abs(g))
      const edge = g < 0 && composite.traceHorizon > 0 ? 1 / composite.traceHorizon : Infinity
      composite.echoLift = lift
      composite.echoTurn = settings.holeTurn
      composite.echoDeep = deep
      echoLine(far, g, lift, deep, composite.lightRadius / Math.max(composite.echoUnit, 1e-12), true, echoLined, edge)
      composite.echoCarry = echoLined[2]
      const s = Math.sqrt(1 - u)
      const aside = s * corner / Math.hypot(1, corner)
      const along = g * far + s / Math.hypot(1, corner)
      const cornerB = aside / Math.hypot(aside, along) / (u * s)
      const e = Math.sqrt(Math.max(1 - (g * cornerB) ** 2, 1e-6))
      const outward = echoOutward(far, reach, g, edge)
      const most = (2 * reach + 2 * bend + (far + Math.log(far)) * (1 - e) + outward) / e + composite.echoCarry
      echoLine(far, g, lift, deep, most, false, echoLined, edge)
      delayMost = echoLined[1] < most * (1 - 1e-9) ? Infinity : echoLined[0]
    }
    const holds = state.echoFloor > 0 ? Infinity : 7 * Math.max(state.echoHoldThin, state.echoHoldThick) * state.echoDecay * speed
    // The matter strikes a grain r from the blast once it has run r, seen there the rest of the grain's delay later
    // (matterAgo of blast.ts): the last to be struck on the frame is the farthest within the flare's reach, seen the latest.
    // The flare stands from Flare Place of the front's widths outside its middle to as many inside it as Flare Sharpness
    // keeps above what 8 bits show; every width at Sharpness 0
    let struck = false
    if (struckNear) {
      const last = Math.min(reach * composite.echoUnit, composite.echoShockReach)
      const band = state.dustShockSharpness > 0
        ? state.waveWidth * shortSide * (Math.sqrt(Math.log(state.dustShock / FADED) / state.dustShockSharpness) - state.dustShockOffset)
        : Infinity
      struck = matterAgo(blast, Math.max(delayMost * composite.echoUnit - last, 0) / speed) * composite.echoShockReach <= last + band
    }
    if ((lights && composite.lightRadius <= delayMost * composite.echoUnit + holds + 3 * composite.lightWidth) || struck) composite.echo = 1
    else dustDark = true
  }
  if (dustDark) composite.echoPowerNow = 0
  composite.dustShockNow = dustDark ? 0 : blast.dustShock
}

// The composite's packed echo uniforms (uniform_rows.ts), declared by composite_shader.ts; a row's components in
// packing order
export const ECHO_ROWS = {
  // The echo on the sheet (blast_echo.ts), in the variant that draws it: camera 1 / its distance from the blast and the
  // sheet's depth toward it, both in the hole's r_s (with no hole, pixels at the blast's depth); the share of the
  // hole's bend the light takes; device pixels of that unit at the blast's depth, which the fronts are drawn in
  echo: ['camera', 'depth', 'traced', 'unit'],
  // Round one hole, the camera comoving (echoLine of blast_echo.ts), in its r_s and r_s / c: carry, how much sooner the
  // blast's light reached where the camera saw it from than where it stands now (below 0 shrinking); the turnaround
  // radius's lift past the photon sphere, and that radius; deep, the hole's horizon in the growth, which the far clock
  // is counted by along the camera's line
  echoGrowth: ['carry', 'lift', 'turn', 'deep'],
  // Round a pair (blast_echo.ts), in the main hole's r_s and the sky camera's frame: on = 1 while the echo is drawn
  // round two holes; shared = s1 s2 / (2 gap); r0 and span of the light table's distances; the holes' places and r_s;
  // the blast's place and distance; the sheet's unit normal and level; the camera's frame h^(-1/2), by rows
  echoPair: ['on', 'shared', 'r0', 'span'],
  echoFirst: ['x', 'y', 'z', 'size'],
  echoSecond: ['x', 'y', 'z', 'size'],
  echoBlast: ['x', 'y', 'z', 'far'],
  echoSheet: ['x', 'y', 'z', 'level'],
  echoLookX: ['x', 'y', 'z'],
  echoLookY: ['x', 'y', 'z'],
  echoLookZ: ['x', 'y', 'z']
} as const satisfies UniformRows
