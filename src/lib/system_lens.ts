// How the bodies of a star system bend the light of the sky behind them (Star System): a ray that passes one turns toward it
// as it does round a hole of its mass, so the stars, the nebula, the web and the Lensed Grid are seen drawn out round a
// heavy star into the ring a hole's sky has (docs/scene/star_system.md, "The sky is seen bent by their mass"). The
// composite takes the turn of all of them once the holes have bent the ray (composite_lens.ts), and reads the sky where it
// then comes from.
//
// - A body stands where the light the camera sees passed it, which is where its own light left it (layStarSystem of
//   system_light.ts). One nearer than the main hole turns the camera's own ray; one farther turns the ray the hole has
//   bent, set out from where it passed the hole.
// - The turn of a ray of the impact parameter b is bodyBend's, whole for one that comes from far and goes far. One that sets
//   out nearer has the share of it still before it: of the order x^n of x = r_s / b the integral of sin^n from the angle
//   psi between its way and the body on, (1 + cos psi) / 2 of the first and (pi - psi + sin psi cos psi) / pi of the second,
//   which the higher take too. b is the line's distance from the body as an eye at rest there sees it, over
//   sqrt(1 - r_s / r).
//
// A simplification, taken as recommended (the operator's standing word of 09.12.2026, CLAUDE.md, "Working here"),
// 26.12.2026. What it leaves out: the bend of light that does not come from the sky, so the field's matter, the galaxy's
// and a cluster's layers, the holes' shadows and rings and the other bodies are seen past a body along the straight line;
// and the change of one body's turn by another's. Where it stops holding: right behind a body, within the ring its mass
// draws, sqrt(2 r_s d (D - d) / D) of it for a thing D off and the body d: 3 of the main hole's Schwarzschild radii for a
// star of half its mass, 10 of them before what it hides. What nature's law would cost: each particle's image and each
// point of a body solved by the nearest body as by the nearest hole, a second image of each, and the layers behind the
// holes cut by every body's depth.
import { SYSTEM_MOST } from './star_system'
import { CRITICAL_IMPACT } from './units'

/** What the composite is sent: how many bodies bend the sky, the lens's share and the main hole's distance; then a row a body. */
export const SYSTEM_LENS_VECTORS = SYSTEM_MOST + 1
export const createSystemLens = () => new Float32Array(4 * SYSTEM_LENS_VECTORS)

// Nearer than this, in its own Schwarzschild radii, a ray falls onto any body there is: what lies there is under its face
const NEAREST_RAY = 2.7
// The orders of a ray's turn by r_s / b (Darwin 1959), the first four, the first 2 (1 + cos psi) / 2
const ORDERS = [2, 15 * Math.PI / 16, 16 / 3, 3465 * Math.PI / 1024]

// The second order's share by the cosine of that angle, exact at -1, 0 and 1 and within 0.01 between
const HIGHER = [2 / Math.PI, 0.5 - 2 / Math.PI]

/**
 * How far a ray turns that passes a body, `x` the body's Schwarzschild radius over the ray's impact parameter and `ahead` the
 * cosine of the angle at which it sets out from the body, radians: the weak field's orders, and past them the logarithm a
 * ray near the photon sphere turns by, y = b_c / b. One that sets out toward the body is read no nearer than NEAREST_RAY;
 * one that sets out away from it is nearest where it sets out.
 */
export function bodyBend (x: number, ahead: number) {
  const near = Math.min(ahead > 0 ? x : x * Math.sqrt(1 - ahead * ahead), 1 / NEAREST_RAY)
  const y = CRITICAL_IMPACT * near
  const higher = near * near * (ORDERS[1] + near * (ORDERS[2] + near * ORDERS[3])) - Math.log(1 - y) - y * (1 + y * (1 / 2 + y * (1 / 3 + y / 4)))
  return (ahead > 0 ? near : x) * (1 + ahead) + higher * (0.5 + ahead * (HIGHER[0] + HIGHER[1] * ahead * ahead))
}

/**
 * Where the light comes from that a camera sees along `from` (three numbers), once the holes have bent it to `look`, by the
 * bodies of `lens` (createSystemLens), the main hole's direction `ahead`: a unit direction into `out`, all in the camera's
 * frame (systemBent of SYSTEM_LENS_GLSL, its twin: the mirror row systemBent).
 */
export function systemBent (lens: ArrayLike<number>, ahead: ArrayLike<number>, from: ArrayLike<number>, look: ArrayLike<number>, out: number[]) {
  const dot = (a: ArrayLike<number>, b: ArrayLike<number>) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
  const unit = (a: ArrayLike<number>) => { const size = Math.sqrt(dot(a, a)); return [a[0] / size, a[1] / size, a[2] / size] }
  const straight = unit(from)
  const left = unit(look)
  const hole = lens[2]
  const passed = hole / Math.max(dot(straight, ahead), 0.05)
  const turn = [0, 0, 0]
  for (let j = 1; j <= lens[0]; j++) {
    const body = [lens[4 * j], lens[4 * j + 1], lens[4 * j + 2]]
    const before = hole <= 0 || dot(body, ahead) < hole
    const way = before ? straight : left
    const off = before ? body : body.map((value, c) => value - straight[c] * passed)
    const along = dot(off, way)
    const side = off.map((value, c) => value - way[c] * along)
    const miss = Math.max(Math.sqrt(dot(side, side)), 1e-6)
    const away = Math.max(Math.sqrt(dot(off, off)), 1e-6)
    const size = lens[4 * j + 3]
    const bend = bodyBend(size / miss * Math.sqrt(Math.max(1 - size / away, 0)), along / away) / miss
    for (let c = 0; c < 3; c++) turn[c] += side[c] * bend
  }
  const past = dot(turn, left)
  for (let c = 0; c < 3; c++) turn[c] = (turn[c] - left[c] * past) * lens[1]
  const angle = Math.sqrt(dot(turn, turn))
  for (let c = 0; c < 3; c++) out[c] = angle > 0 ? Math.cos(angle) * left[c] + Math.sin(angle) / angle * turn[c] : left[c]
}

export const SYSTEM_LENS_GLSL = `  // The bodies of a star system that bend the sky's light (system_lens.ts): how many, the lens's share, the main hole's
  // distance (0 with none); then each one's place in the camera's frame and its Schwarzschild radius, in the main hole's
  uniform vec4 u_systemLens[${SYSTEM_LENS_VECTORS}];

  // How far a ray turns that passes a body, "x" its Schwarzschild radius over the ray's impact parameter, "ahead" the cosine
  // of the angle it sets out at from it (bodyBend of system_lens.ts)
  float bodyBend (float x, float ahead) {
    float near = min(ahead > 0.0 ? x : x * sqrt(max(1.0 - ahead * ahead, 0.0)), ${(1 / NEAREST_RAY).toFixed(9)});
    float y = CRITICAL_IMPACT * near;
    float higher = near * near * (${ORDERS[1].toFixed(9)} + near * (${ORDERS[2].toFixed(9)} + near * ${ORDERS[3].toFixed(9)})) - log(1.0 - y) - y * (1.0 + y * (0.5 + y * (1.0 / 3.0 + 0.25 * y)));
    return (ahead > 0.0 ? near : x) * (1.0 + ahead) + higher * (0.5 + ahead * (${HIGHER[0].toFixed(9)} + ${HIGHER[1].toFixed(9)} * ahead * ahead));
  }

  // Where the light comes from that the camera sees along "from", once the holes have bent it to "look" (systemBent of
  // system_lens.ts, its twin)
  vec3 systemBent (vec3 from, vec3 look) {
    vec3 straight = normalize(from);
    vec3 left = normalize(look);
    float hole = u_systemLens[0].z;
    vec3 passed = straight * (hole / max(dot(straight, u_holeAhead), 0.05));
    vec3 turn = vec3(0.0);
    for (int j = 1; j < ${SYSTEM_LENS_VECTORS}; j++) {
      if (float(j) > u_systemLens[0].x) break;
      vec4 body = u_systemLens[j];
      bool before = hole <= 0.0 || dot(body.xyz, u_holeAhead) < hole;
      vec3 way = before ? straight : left;
      vec3 off = before ? body.xyz : body.xyz - passed;
      float along = dot(off, way);
      vec3 side = off - way * along;
      float miss = max(length(side), 0.000001);
      float away = max(length(off), 0.000001);
      turn += side * (bodyBend(body.w / miss * sqrt(max(1.0 - body.w / away, 0.0)), along / away) / miss);
    }
    turn = (turn - left * dot(turn, left)) * u_systemLens[0].y;
    float angle = length(turn);
    return angle > 0.0 ? cos(angle) * left + sin(angle) / angle * turn : left;
  }`

// main: the sky read where the bodies' turn puts the ray, once the layers behind the holes are read where the holes' does
export const SYSTEM_LENS_MAIN = '    if (u_systemLens[0].x > 0.0) samplePx = cameraPoint(systemBent(cameraRay(frag), lensBehind > 0.0 ? lensLook : cameraRay(samplePx)));'
