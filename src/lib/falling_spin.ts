// The camera that goes down into a hole that spins (Kerr), falling_camera.ts's law with the turn in it. Beside a hole at
// rest three things are new.
// - Nothing stands still near it. Space goes round with the hole, and inside the ergosphere, Sigma < 2 r (out to 1 r_s from
//   the middle in the equator, down to the horizon over a pole), faster than light: a hovering camera's view ends there,
//   its sky drawn together toward the side the turn comes from.
// - The sky winds as the camera goes down, the dark is flat on the side that turns toward it, and its edge is another for
//   each ray's turn.
// - A fall ends at a second horizon, r- = (1 - sqrt(1 - a^2)) / 2 r_s, not at the middle. Light that goes round with the
//   hole piles up there without end and comes from below. What lies past it is no one's to say: Kerr's inside is unstable
//   there (Poisson and Israel 1990), so there the view ends.
//
// Lengths are in M (half r_s), the camera at (r, theta) and at the azimuth 0 it had far away. Its legs are (up, north,
// east): up the way out, north against theta, east with the turn. A falling camera is Doran's (2000), let go from rest far
// away with no turn of its own: theta stays, its azimuth in the coordinates that run through the horizon is the integral of
// a dr / (r^2 + a^2 + sqrt(2 r (r^2 + a^2))). A hovering one is the static observer. Both are one boost off the pair of
// light rays the hole singles out (fallSpunFrame): `kappa` along them, then `gamma` and `beta` east. None divides by 0 at
// the horizon, and at spin 0 both are falling_camera.ts's own two.
//
// A ray keeps its energy E, its turn lambda and Carter's K = eta + (lambda - a)^2, per E (fallSpunAim); its light is seen
// 1 / E times bluer. It comes from the sky by a rule with no search in it: the light that circles the hole for ever with
// this lambda does so at one radius, 1 + x, x the one root above 0 of x^3 + (a^2 + a lambda - 3) x = 2 (1 - a^2), and has
// there one K. A camera within that radius sees the sky along rays that come in with less; one outside it sees it along all
// that come in and those going out with more, which turned.
//
// From far away to the camera (fallSpunSky) the radius and the latitude part in Mino time. The radius's integral is taken
// over w, 1 / r = v0 + d sinh(w) by the two roots that near each other at the edge, or from the turning point by its cosh,
// where a ray that circles many times is as smooth as one that passes. The latitude is a point on the unit sphere, great
// circles and a^2 z's pull by turns, two pulls a step at Gauss's places, two steps a radian.
import { GAUSS_16_AT, GAUSS_16_WEIGHT } from './quadrature'
import type { UniformRows } from './uniform_rows'

// How near a hovering camera comes to where nothing stands still, 1 - 2 r / Sigma: the sky is under a pixel of a 4K frame
// there. And a falling one to the second horizon, a share of r-: nearer, a card's floats no longer hold what is left
const STANDS_LEAST = 1e-8
const INNER_LEAST = 1.01
// The most steps of the latitude: a ray that needs more is a hair off the dark's edge
const ROLL_STEPS = 48
// Gauss's two places of a step
const ROLL_AT = 0.5 - Math.sqrt(3) / 6

/** What a frame holds: kappa, gamma, beta, the azimuth, then a, cos and sin of theta, r, Sigma and Delta */
export const SPUN_FRAME = 10

/** Lays the camera 1 / u r_s from the middle of a hole of spin `a`, `cosine` that of its angle from the spin's axis, into
 * `into` (SPUN_FRAME). False where there is no such camera */
export function fallSpunFrame (into: Float64Array | number[], u: number, a: number, cosine: number, falls: boolean) {
  const r = 2 / u
  const sine = Math.sqrt(Math.max(1 - cosine * cosine, 0))
  const root = Math.sqrt(1 - a * a)
  const inner = a * a / (1 + root)
  const outer = 1 + root
  const sigma = r * r + a * a * cosine * cosine
  const delta = (r - outer) * (r - inner)
  const round = r * r + a * a
  into[4] = a
  into[5] = cosine
  into[6] = sine
  into[7] = r
  into[8] = sigma
  into[9] = delta
  if (falls) {
    into[0] = Math.sqrt(round) / (round + Math.sqrt(2 * r * round))
    into[1] = Math.sqrt(round / sigma)
    into[2] = a * sine / Math.sqrt(round)
    // Over q, 1 / r = q^2, where the fall from rest far away is smooth
    const top = Math.sqrt(1 / r)
    let turned = 0
    for (let k = 0; k < 16; k++) {
      const q = 0.5 * top * (1 + (k < 8 ? GAUSS_16_AT[k] : -GAUSS_16_AT[k - 8]))
      const grown = 1 + a * a * q * q * q * q
      turned += 0.5 * top * GAUSS_16_WEIGHT[k % 8] * 2 * a * q / (grown + q * Math.sqrt(2 * grown))
    }
    into[3] = -turned
    return r > INNER_LEAST * inner
  }
  const rest = sigma - 2 * r
  const stands = r > outer && rest > STANDS_LEAST * sigma
  into[0] = 1 / Math.sqrt(Math.max(delta, 1e-12))
  into[1] = Math.sqrt(Math.max(delta, 1e-12) / Math.max(rest, 1e-12))
  into[2] = a * sine * into[0]
  into[3] = stands ? a / (2 * root) * Math.log((r - outer) / (r - inner)) : 0
  return stands
}

/** The distance, Schwarzschild radii, fallSpunFrame's camera has a view down to: none stands or falls under it */
export function fallSpunEnd (a: number, cosine: number, falls: boolean) {
  const root = Math.sqrt(1 - a * a)
  if (falls) return 0.5 * INNER_LEAST * a * a / (1 + root)
  // Where Sigma (1 - STANDS_LEAST) is 2 r
  const half = 1 / (1 - STANDS_LEAST)
  return 0.5 * Math.max(half + Math.sqrt(half * half - a * a * cosine * cosine), 1 + root)
}

/** What a ray holds: how far its K stands from the circling light's, over their sum (above 0 with less), its energy,
 * lambda, K, eta + lambda^2, its ways along theta and round the axis at the camera, its way in, and whether the camera
 * stands outside the circling light */
export const SPUN_RAY = 9

/** The ray the camera of `frame` sees along (up, north, east), a unit vector, into `ray` (SPUN_RAY): whether it comes from
 * the sky */
export function fallSpunAim (up: number, north: number, east: number, frame: ArrayLike<number>, ray: Float64Array | number[]) {
  const kappa = frame[0]
  const gamma = frame[1]
  const beta = frame[2]
  const a = frame[4]
  const cosine = frame[5]
  const sine = frame[6]
  const r = frame[7]
  const sigma = frame[8]
  const delta = frame[9]
  const size = Math.sqrt(sigma)
  // The light's own way is against the look; its energy and its way east before the boost, then its two parts along the
  // hole's own light rays, the smaller as what is left of the larger
  // Beside the ergosphere the sky draws together against the turn, where east and beta are a hair off -1 and 1: what is left
  // of each is taken from what is not near it, so a card's floats hold it
  const against = east < 0 ? (up * up + north * north) / (1 - east) : 1 + east
  const slack = 1 / (gamma * gamma * (1 + beta))
  const energy = gamma * (slack + beta * against)
  const way = gamma * (slack - against)
  const across = way * way + north * north
  const larger = energy + Math.abs(up)
  const smaller = across / larger
  const comes = (up > 0 ? larger : smaller) / kappa
  const goes = (up > 0 ? smaller : larger) * kappa * delta
  let round = way * size
  let polar = north * size
  let inward = 0.5 * size * (comes - goes)
  const far = (0.5 * size * (comes + goes) + a * sine * round) / sigma
  ray[1] = far
  // Light that has no energy far away never was there
  if (far < 1e-6) {
    ray[0] = -1
    ray[7] = -1
    ray[8] = 0
    return false
  }
  round /= far
  polar /= far
  inward /= far
  const lambda = sine * (round + a * sine)
  const carter = round * round + polar * polar
  // The circling light's radius: Newton's steps from above, where they pass it never
  const pull = a * a + a * lambda - 3
  const rest = 2 * (1 - a * a)
  let x = Math.sqrt(Math.max(-pull, 0)) + Math.cbrt(rest)
  if (pull > 0) x = Math.min(x, rest / pull)
  for (let i = 0; i < 7; i++) x -= (x * (x * x + pull) - rest) / (3 * x * x + pull)
  const most = 4 * (1 + x) * (1 + x) * (1 - (1 - a * a) / (x * x))
  const open = (most - carter) / (Math.abs(most) + carter)
  // Within the horizon that radius bounds nothing: a turn too great for the hole to take leaves it under the horizon
  const outside = delta > 0 && r > 1 + x
  ray[0] = open
  ray[2] = lambda
  ray[3] = carter
  ray[4] = polar * polar + (round + a * sine) * (round + a * sine) - a * a * cosine * cosine
  ray[5] = polar
  ray[6] = round + a * sine
  ray[7] = inward
  ray[8] = outside ? 1 : 0
  return outside ? inward > 0 || open < 0 : inward > 0 && open > 0
}

const point = new Float64Array(6)

// The point (n, then its way w) along its great circle for a time, and a^2 z's pull on its way
function rollOn (time: number) {
  const pace = Math.sqrt(point[3] * point[3] + point[4] * point[4] + point[5] * point[5])
  const c = Math.cos(pace * time)
  const s = Math.sin(pace * time)
  for (let k = 0; k < 3; k++) {
    const at = point[k]
    const way = point[3 + k]
    point[k] = c * at + s / Math.max(pace, 1e-9) * way
    point[3 + k] = c * way - s * pace * at
  }
}
function rollPull (time: number, a: number) {
  const z = point[2]
  const pull = time * a * a * z
  point[3] -= pull * z * point[0]
  point[4] -= pull * z * point[1]
  point[5] += pull * (1 - z * z)
}

/** Where the ray comes from, a unit vector along the camera's (up, north, east) far away, into `out`. For a ray from the sky */
export function fallSpunSky (frame: ArrayLike<number>, ray: ArrayLike<number>, out: Float64Array | number[]) {
  const [, , , azimuth, a, cosine, sine, r, , ] = frame as number[]
  const [open, , lambda, carter, total, polar, around, inward, outside] = ray as number[]
  // R / r^4 in v = 1 / r
  const square = a * a - total
  const cube = 2 * carter
  const fourth = -a * a * (total - lambda * lambda)
  const left = (v: number) => 1 + v * v * (square + v * (cube + v * fourth))
  const near = 1 / r
  let mino = 0
  let drag = 0
  const lay = (v: number, moves: number, weight: number) => {
    const first = 1 + (a * a - a * lambda) * v * v
    mino += weight
    // What the azimuth turns by past -a: one form for each sign of the first, neither a difference of two near
    drag += weight * (first > 0 ? a * carter * v * v / (first + moves) : a * (first - moves) / (1 - 2 * v + a * a * v * v))
  }
  // Where R is least between the two roots that near each other, and how it bends there
  const least = -4 * square / (3 * cube + Math.sqrt(Math.max(9 * cube * cube - 32 * fourth * square, 0)) + 1e-20)
  const bend = square + least * (3 * cube + 6 * fourth * least)
  if (outside > 0.5 && open < 0) {
    // It turned: by the turning point `turn`, R = (turn - v) C(v)
    let turn = least - Math.sqrt(Math.max(-left(least) / bend, 0))
    for (let i = 0; i < 6; i++) turn -= left(turn) / (turn * (2 * square + turn * (3 * cube + 4 * fourth * turn)))
    const half = Math.max(least - turn, 1e-5)
    const c2 = -fourth * turn - cube
    const c1 = c2 * turn - square
    const c0 = c1 * turn
    const rest = (v: number) => c0 + v * (c1 + v * (c2 - v * fourth))
    const place = (below: number) => { const s = Math.sqrt(0.5 * Math.max(below, 0) / half); return 2 * Math.log(s + Math.sqrt(s * s + 1)) }
    const to = place(1 / c0)
    const from = (inward > 0 ? 1 : -1) * place(inward * inward * near * near * near * near / rest(near))
    for (let k = 0; k < 16; k++) {
      const w = from + (to - from) * 0.5 * (1 + (k < 8 ? GAUSS_16_AT[k] : -GAUSS_16_AT[k - 8]))
      const grown = Math.exp(0.5 * w)
      const s = 0.5 * (grown - 1 / grown)
      const v = turn - 2 * half * s * s
      const spread = Math.sqrt(2 * half / Math.max(rest(v), 1e-12))
      lay(v, 2 * half * s / spread, (to - from) * 0.5 * GAUSS_16_WEIGHT[k % 8] * spread * 0.5 * (grown + 1 / grown))
    }
  } else {
    let middle = least
    let half = Math.sqrt(Math.max(left(least) / Math.max(bend, 1e-20), 1e-12))
    if (square >= 0 || bend <= 0 || half > 1) {
      middle = 0
      half = 1 / Math.cbrt(cube + 1e-6)
    }
    const place = (x: number) => (x < 0 ? -1 : 1) * Math.log(Math.abs(x) + Math.sqrt(x * x + 1))
    const from = place(-middle / half)
    const to = place((near - middle) / half)
    for (let k = 0; k < 16; k++) {
      const grown = Math.exp(from + (to - from) * 0.5 * (1 + (k < 8 ? GAUSS_16_AT[k] : -GAUSS_16_AT[k - 8])))
      const v = middle + half * 0.5 * (grown - 1 / grown)
      const moves = Math.sqrt(Math.max(left(v), 1e-12))
      lay(v, moves, (to - from) * 0.5 * GAUSS_16_WEIGHT[k % 8] * half * 0.5 * (grown + 1 / grown) / moves)
    }
  }
  // Back along the light's way, from the camera's place on the sphere
  point[0] = sine
  point[1] = 0
  point[2] = cosine
  point[3] = -polar * cosine
  point[4] = -around
  point[5] = polar * sine
  const steps = Math.min(Math.max(Math.ceil(2 * mino * (Math.sqrt(total + a * a * cosine * cosine) + a)), 1), ROLL_STEPS)
  const time = mino / steps
  for (let i = 0; i < steps; i++) {
    rollOn(ROLL_AT * time)
    rollPull(0.5 * time, a)
    rollOn((1 - 2 * ROLL_AT) * time)
    rollPull(0.5 * time, a)
    rollOn(ROLL_AT * time)
  }
  const turned = azimuth - drag + a * mino
  const x = Math.cos(turned) * point[0] - Math.sin(turned) * point[1]
  out[0] = sine * x + cosine * point[2]
  out[1] = -cosine * x + sine * point[2]
  out[2] = Math.sin(turned) * point[0] + Math.cos(turned) * point[1]
}

// The packed uniforms of the camera round a hole that spins (uniform_rows.ts): its frame (fallSpunFrame), and its north
// and east in the camera's own frame (right, down, ahead)
export const FALL_SPUN_ROWS = {
  fallHole: ['spin', 'cos', 'sin', 'r'],
  fallSpun: ['kappa', 'gamma', 'beta', 'azimuth'],
  fallNorth: ['way.x', 'way.y', 'way.z', 'sigma'],
  fallEast: ['way.x', 'way.y', 'way.z', 'delta']
} as const satisfies UniformRows

const four = (values: readonly number[], from: number) => `vec4(${values.slice(from, from + 4).map(value => value.toFixed(10)).join(', ')})`

// The law's text on the card, twins of fallSpunAim and fallSpunSky, four of Gauss's places at once. After KERR_GLSL, whose
// series are the sines and cosines here
export const FALL_SPUN_GLSL = `  // The ray the camera sees along way = (up, north, east): kept = (lambda, K, eta + lambda^2, its energy far away),
  // moves = (its way along theta, round the axis and in at the camera, 1 where the camera stands outside the light that
  // circles for ever). Returns how far its K stands under that light's, over their sum
  float fallSpunAim (vec3 way, out vec4 kept, out vec4 moves) {
    float a = u_fallHole_spin;
    float size = sqrt(u_fallNorth_sigma);
    float against = way.z < 0.0 ? dot(way.xy, way.xy) / (1.0 - way.z) : 1.0 + way.z;
    float left = 1.0 / (u_fallSpun_gamma * u_fallSpun_gamma * (1.0 + u_fallSpun_beta));
    float energy = u_fallSpun_gamma * (left + u_fallSpun_beta * against);
    float turn = u_fallSpun_gamma * (left - against);
    float larger = energy + abs(way.x);
    float smaller = (turn * turn + way.y * way.y) / larger;
    float comes = (way.x > 0.0 ? larger : smaller) / u_fallSpun_kappa;
    float goes = (way.x > 0.0 ? smaller : larger) * u_fallSpun_kappa * u_fallEast_delta;
    float far = (0.5 * size * (comes + goes) + a * u_fallHole_sin * turn * size) / u_fallNorth_sigma;
    kept = vec4(0.0, 0.0, 0.0, far);
    moves = vec4(0.0, 0.0, -1.0, 0.0);
    if (far < 0.000001) return -1.0;
    float round = turn * size / far;
    float polar = way.y * size / far;
    float around = round + a * u_fallHole_sin;
    float lambda = u_fallHole_sin * around;
    float carter = round * round + polar * polar;
    float slack = 1.0 - a * a;
    float pull = a * a + a * lambda - 3.0;
    float x = sqrt(max(-pull, 0.0)) + pow(2.0 * slack, 1.0 / 3.0);
    if (pull > 0.0) x = min(x, 2.0 * slack / pull);
    for (int i = 0; i < 7; i++) x -= (x * (x * x + pull) - 2.0 * slack) / (3.0 * x * x + pull);
    float most = 4.0 * (1.0 + x) * (1.0 + x) * (1.0 - slack / (x * x));
    kept = vec4(lambda, carter, polar * polar + around * around - a * a * u_fallHole_cos * u_fallHole_cos, far);
    moves = vec4(polar, around, 0.5 * size * (comes - goes) / far, u_fallEast_delta > 0.0 && u_fallHole_r > 1.0 + x ? 1.0 : 0.0);
    return (most - carter) / (abs(most) + carter);
  }

  // R / r^4 at four places of v = 1 / r
  vec4 fallSpunLeft (vec4 v, vec3 by) {
    return 1.0 + v * v * (by.x + v * (by.y + v * by.z));
  }

  // The point of the sphere along its great circle for a time, at "pace"
  void fallSpunRoll (float time, inout vec3 at, inout vec3 way) {
    float pace = max(length(way), 0.000001);
    float c = kerrCos(pace * time);
    float s = kerrSin(pace * time);
    vec3 from = at;
    at = c * from + s / pace * way;
    way = c * way - s * pace * from;
  }

  // Where the ray comes from, along the camera's (up, north, east) far away
  vec3 fallSpunSky (float open, vec4 kept, vec4 moves) {
    float a = u_fallHole_spin;
    float a2 = a * a;
    float lambda = kept.x;
    vec3 by = vec3(a2 - kept.z, 2.0 * kept.y, -a2 * (kept.z - lambda * lambda));
    float near = 1.0 / u_fallHole_r;
    float least = -4.0 * by.x / (3.0 * by.y + sqrt(max(9.0 * by.y * by.y - 32.0 * by.z * by.x, 0.0)) + 1e-20);
    float bend = by.x + least * (3.0 * by.y + 6.0 * by.z * least);
    float under = 1.0 + least * least * (by.x + least * (by.y + least * by.z));
    bool turned = moves.w > 0.5 && open < 0.0;
    float turn = least;
    float half0 = 1.0;
    vec4 rest = vec4(0.0);
    float from;
    float to;
    if (turned) {
      turn -= sqrt(max(-under / bend, 0.0));
      for (int i = 0; i < 6; i++) {
        turn -= (1.0 + turn * turn * (by.x + turn * (by.y + turn * by.z))) / (turn * (2.0 * by.x + turn * (3.0 * by.y + 4.0 * by.z * turn)));
      }
      half0 = max(least - turn, 0.00001);
      rest.z = -by.z * turn - by.y;
      rest.y = rest.z * turn - by.x;
      rest.x = rest.y * turn;
      rest.w = -by.z;
      float beyond = moves.z * near * near;
      vec2 below = max(vec2(beyond * beyond / (rest.x + near * (rest.y + near * (rest.z + near * rest.w))), 1.0 / rest.x), 0.0);
      vec2 s = sqrt(0.5 * below / half0);
      vec2 ends = 2.0 * log(s + sqrt(s * s + 1.0));
      from = moves.z > 0.0 ? ends.x : -ends.x;
      to = ends.y;
    } else {
      half0 = sqrt(max(under / max(bend, 1e-20), 1e-12));
      if (by.x >= 0.0 || bend <= 0.0 || half0 > 1.0) {
        turn = 0.0;
        half0 = pow(by.y + 0.000001, -1.0 / 3.0);
      }
      vec2 x = vec2(-turn, near - turn) / half0;
      vec2 ends = log(abs(x) + sqrt(x * x + 1.0)) * vec2(x.x < 0.0 ? -1.0 : 1.0, x.y < 0.0 ? -1.0 : 1.0);
      from = ends.x;
      to = ends.y;
    }
    float mino = 0.0;
    float drag = 0.0;
    float span = 0.5 * (to - from);
    for (int k = 0; k < 4; k++) {
      vec4 at = k < 2 ? ${four(GAUSS_16_AT, 0)} : ${four(GAUSS_16_AT, 4)};
      vec4 weight = span * (k < 2 ? ${four(GAUSS_16_WEIGHT, 0)} : ${four(GAUSS_16_WEIGHT, 4)});
      vec4 w = from + span * (1.0 + (k == 1 || k == 3 ? -at : at));
      vec4 grown = exp(turned ? 0.5 * w : w);
      vec4 s = 0.5 * (grown - 1.0 / grown);
      vec4 v;
      vec4 pace;
      if (turned) {
        v = turn - 2.0 * half0 * s * s;
        vec4 spread = sqrt(2.0 * half0 / max(rest.x + v * (rest.y + v * (rest.z + v * rest.w)), 1e-12));
        pace = 2.0 * half0 * s / spread;
        weight *= spread * 0.5 * (grown + 1.0 / grown);
      } else {
        v = turn + half0 * s;
        pace = sqrt(max(fallSpunLeft(v, by), 1e-12));
        weight *= half0 * 0.5 * (grown + 1.0 / grown) / pace;
      }
      vec4 first = 1.0 + (a2 - a * lambda) * v * v;
      vec4 onward = step(0.0, first);
      vec4 falling = a * kept.y * v * v / max(mix(vec4(1.0), first + pace, onward), 1e-12);
      vec4 apart = 1.0 - 2.0 * v + a2 * v * v;
      vec4 leaving = a * (first - pace) / mix(apart, vec4(1.0), onward);
      mino += dot(weight, vec4(1.0));
      drag += dot(weight, mix(leaving, falling, onward));
    }
    vec3 at = vec3(u_fallHole_sin, 0.0, u_fallHole_cos);
    vec3 way = vec3(-moves.x * u_fallHole_cos, -moves.y, moves.x * u_fallHole_sin);
    float steps = clamp(ceil(2.0 * mino * (sqrt(kept.z + a2 * u_fallHole_cos * u_fallHole_cos) + a)), 1.0, ${ROLL_STEPS.toFixed(1)});
    float time = mino / steps;
    for (int i = 0; i < ${ROLL_STEPS}; i++) {
      if (float(i) >= steps) break;
      fallSpunRoll(${ROLL_AT.toFixed(10)} * time, at, way);
      float pull = 0.5 * time * a2 * at.z;
      way += pull * vec3(-at.z * at.x, -at.z * at.y, 1.0 - at.z * at.z);
      fallSpunRoll(${(1 - 2 * ROLL_AT).toFixed(10)} * time, at, way);
      pull = 0.5 * time * a2 * at.z;
      way += pull * vec3(-at.z * at.x, -at.z * at.y, 1.0 - at.z * at.z);
      fallSpunRoll(${ROLL_AT.toFixed(10)} * time, at, way);
    }
    float round = u_fallSpun_azimuth - drag + a * mino;
    // A whole number of half turns off it, pi in two parts, as the lens's Kerr ray takes them
    float halves = floor(round / PI + 0.5);
    float within = round - halves * 3.140625 - halves * 9.67653589793e-4;
    float flip = mod(halves, 2.0) > 0.5 ? -1.0 : 1.0;
    float c = flip * kerrCos(within);
    float s = flip * kerrSin(within);
    float x = c * at.x - s * at.y;
    return normalize(vec3(u_fallHole_sin * x + u_fallHole_cos * at.z, u_fallHole_sin * at.z - u_fallHole_cos * x, s * at.x + c * at.y));
  }

  // The way a pixel of the picture looks, along the camera's (up, north, east)
  vec3 fallSpunWay (vec2 frag) {
    vec3 view = normalize(cameraRay(frag));
    return vec3(dot(view, u_fall_up), dot(view, u_fallNorth_way), dot(view, u_fallEast_way));
  }

  // The sky through a pixel round a hole that spins: how much of the pixel it fills, its light's energy far away, and
  // where its light comes from and how that moves with the pixel in the falling camera's globals (FALL_GLOBALS)
  float fallSpunSeen (vec2 frag, float px, out float energy) {
    vec4 kept;
    vec4 moves;
    vec4 aside;
    vec4 other;
    // A five-hundredth of a radian, in the picture's pixels
    float reach = 0.002 * u_skyLens_focal * u_pixelRatio;
    float open = fallSpunAim(fallSpunWay(frag), kept, moves);
    float side = moves.w > 0.5 ? -1.0 : 1.0;
    energy = kept.w;
    // Outside the circling light all that comes in is sky, inside it all that goes out is dark
    bool sure = moves.w > 0.5 && moves.z > 0.0;
    if (kept.w < 0.000001 || (moves.w < 0.5 && moves.z <= 0.0)) return 0.0;
    float small = 0.25 * reach;
    vec2 rise = side * (vec2(fallSpunAim(fallSpunWay(frag + vec2(small, 0.0)), aside, other), fallSpunAim(fallSpunWay(frag + vec2(0.0, small)), aside, other)) - open) / small;
    float steep = max(length(rise), 1e-9);
    // Pixels from the dark's edge, no farther than a float still tells the parts of one
    float off = sure ? 1000.0 : min(side * open / (steep * px), 1000.0);
    fallOff = off;
    float seen = clamp(0.5 + off, 0.0, 1.0);
    if (seen <= 0.0) return 0.0;
    if (off < FALL_NEAREST) {
      frag += (FALL_NEAREST - off) * px / steep * rise;
      open = side * max(side * fallSpunAim(fallSpunWay(frag), kept, moves), 0.000001);
      energy = max(kept.w, 0.000001);
      off = FALL_NEAREST;
    }
    vec3 look = fallSpunSky(open, kept, moves);
    // A step each way on the picture, off the edge
    vec2 pace = min(reach, 0.25 * off * px) * vec2(rise.x < 0.0 ? -1.0 : 1.0, rise.y < 0.0 ? -1.0 : 1.0);
    float opened = fallSpunAim(fallSpunWay(frag + vec2(pace.x, 0.0)), aside, other);
    vec3 alongX = (fallSpunSky(opened, aside, other) - look) * (u_pixelRatio / pace.x);
    opened = fallSpunAim(fallSpunWay(frag + vec2(0.0, pace.y)), aside, other);
    vec3 alongY = (fallSpunSky(opened, aside, other) - look) * (u_pixelRatio / pace.y);
    lensLook = look.x * u_fall_up + look.y * u_fallNorth_way + look.z * u_fallEast_way;
    lensBehind = 1.0;
    // Two ways square to it on the sky, and what a step along each is on the picture: the two steps taken back
    vec3 first = normalize(abs(look.x) < 0.7 ? vec3(0.0, -look.z, look.y) : vec3(look.z, 0.0, -look.x));
    vec3 second = cross(look, first);
    fallAlong = first.x * u_fall_up + first.y * u_fallNorth_way + first.z * u_fallEast_way;
    fallRound = second.x * u_fall_up + second.y * u_fallNorth_way + second.z * u_fallEast_way;
    vec4 turnedBy = vec4(dot(alongX, first), dot(alongY, first), dot(alongX, second), dot(alongY, second));
    // How the sky goes by with a pixel toward the edge, which it nears as a logarithm over the step too, and along it
    vec2 toSky = rise / steep;
    vec3 inward = alongX * toSky.x + alongY * toSky.y;
    inward -= dot(inward, look) * look;
    float goes = max(length(inward), 1e-9);
    inward /= -goes;
    fallDown = inward.x * u_fall_up + inward.y * u_fallNorth_way + inward.z * u_fallEast_way;
    fallPace = goes * px / u_pixelRatio * logStep(abs(pace.x) / (off * px));
    vec3 across = (alongY * toSky.x - alongX * toSky.y) * (px / u_pixelRatio);
    fallAside = across.x * u_fall_up + across.y * u_fallNorth_way + across.z * u_fallEast_way;
    float area = turnedBy.x * turnedBy.w - turnedBy.y * turnedBy.z;
    area = (area < 0.0 ? -1.0 : 1.0) * max(abs(area), 1e-12);
    fallAlongPx = vec2(turnedBy.w, -turnedBy.z) / area;
    fallRoundPx = vec2(-turnedBy.y, turnedBy.x) / area;
    float ahead = normalize(cameraRay(frag)).z;
    fallGain = ahead * ahead * ahead / (u_skyLens_focal * u_skyLens_focal * abs(area));
    fallSlope = 0.0;
    fallNarrow = fallSqueezed();
    return seen;
  }`
