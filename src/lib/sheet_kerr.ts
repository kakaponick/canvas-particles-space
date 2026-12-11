// The sheet round a spinning hole: Kerr's equator, laid out in the sheet's measure (docs/scene/space_grid.md,
// "The sheet round a spinning hole is Kerr's equator"). `spin` is chi of the hole's spin along the sheet's
// normal, as its size alone: the sheet is the same whichever way round the spin turns. The equator's
// space at t = const (Boyer-Lindquist) is dl^2 = r^2 / Delta dr^2 + R^2 dphi^2, R^2 = r^2 + a^2 + 2 M a^2 / r,
// Delta = r^2 - 2 M r + a^2.
//
// The measure: what lies r from the hole stands where light in the equator going round with the spin whose
// nearest approach is r is seen, its impact parameter b = (r^2 + a^2 + a sqrt Delta) / (sqrt Delta + a)
// (M = 1), r / sqrt(1 - r_s / r) at no spin. Of Kerr's light this one alone has its least, the throat, below
// every circle Kerr keeps matter on: the circle light runs round with the spin, 0.537 r_s at a spin of 0.998,
// inside the last stable orbit, 0.618 r_s. Light against the spin has its least at 1.999 r_s, and light seen
// from the axis, whose least is the shadow the composite draws from the sheet's normal (2.415 r_s across),
// at 1.209 r_s: either takes matter Kerr keeps circling. So the throat stands inside that shadow, 1.055 r_s
// across at 0.998 and 1.422 at 0.9, as the equator's nearest matter is seen inside it from the axis.
// The measure turned round is the largest root of a cubic, r^3 - (b^2 - a^2) r + 2 (b - a)^2 = 0, which is
// r^3 = b^2 (r - r_s) at no spin; the throat is its double root, b = 6 cos(acos(-chi) / 3) - chi
// (Bardeen, Press and Teukolsky 1972) at r = 2 (1 + cos(2 acos(-chi) / 3)), both M = 1.
//
// The well of slowed time lies as deep as a clock that does not turn against space is slowed at r,
// 1 - alpha with alpha^2 = r^2 Delta / ((r^2 + a^2)^2 - a^2 Delta), which is 1 - sqrt(1 - r_s / r) at no spin.
// The well of curved space is the equator's surface along one more direction, which it has for every spin
// below 1 down to the horizon: dz^2 = (r^2 / Delta - (dR / dr)^2) dr^2, Flamm's paraboloid at no spin. Its
// rise has no closed form: the closed part of a function that is singular as it is at the horizon and falls
// as it does far off, c(r) = k / sqrt(r - r+) + (sqrt 2 - k) / sqrt r with k = r+ / sqrt(r+ - r-), is taken
// whole, and what is left, smooth on the sheet and falling as r^-3/2, by eight points of Gauss and Legendre
// in 1 / sqrt r: within 4e-5 of the rise at 0.998, nothing at no spin, where c is Flamm's own
// (scripts/laws/sheet_measure.mjs). Lengths are in r_s, places on the sheet in the round throat's radii (a
// hole of the same mass that does not spin: SHADOW_RADII r_s), as the sheet's are.
import { LEAST_CLIMB, SHADOW_RADII, leastCapture } from './units'

// The round throat's radius in the hole's mass, GM / c^2
const THROAT_M = 2 * SHADOW_RADII

// Gauss and Legendre's nodes on (0, 1) and their weights, a node and its mirror 1 - node taking one weight
const NODES = [0.0198550717512319, 0.1016667612931866, 0.2372337950418355, 0.4082826787521751]
const WEIGHTS = [0.0506142681451881, 0.1111905172266872, 0.1568533229389436, 0.1813418916891810]

/**
 * The throat's rim on the sheet round a hole spinning at `spin`, in the round throat's radii: the impact
 * parameter of the circle light runs round with the spin, 1 at no spin, 0.547 at 0.9 and 0.406 at 0.998.
 */
export function kerrSheetThroat (spin: number) {
  const a = Math.min(Math.abs(spin), 1)
  return (6 * Math.cos(Math.acos(-a) / 3) - a) / THROAT_M
}

/**
 * The sheet's bottom, the radius of that light's circle in r_s: 1.5 at no spin, 0.779 at 0.9, 0.537 at 0.998.
 */
export function kerrSheetBottom (spin: number) {
  return 1 + Math.cos(2 * Math.acos(-Math.min(Math.abs(spin), 1)) / 3)
}

/**
 * Where the bottom takes matter, in r_s: that circle, or the nearest a horizon takes where that lies farther
 * out (leastCapture in units.ts), the sphere of no return the scene takes matter at in space (noReturn), where
 * Kerr's terms of the step are held (kerrTurn, kerrClock): from a spin of 0.9971 up, 0.5392 r_s at 0.998, whose
 * circle of light is 0.5370 r_s out. It lies inside every circle Kerr keeps matter on, the last stable orbit
 * 0.618 r_s out there.
 */
export function kerrSheetTaken (spin: number) {
  return Math.max(kerrSheetBottom(spin), leastCapture(spin))
}

/**
 * Where the sheet draws what lies `r` r_s from a hole spinning at `spin`, in the round throat's radii: the
 * impact parameter of light going round with the spin whose nearest approach is r. The throat's rim for r
 * at the bottom or within it.
 */
export function kerrSheetSeen (r: number, spin: number) {
  const a = Math.min(Math.abs(spin), 1)
  const x = 2 * Math.max(r, kerrSheetBottom(a))
  const root = Math.sqrt(Math.max(x * x - 2 * x + a * a, 0))
  return (x * x + a * a + a * root) / (root + a) / THROAT_M
}

/**
 * The distance from a hole spinning at `spin`, in r_s, of what the sheet draws `seen` round throat radii out:
 * kerrSheetSeen turned round, the bottom for the throat's rim and within it. The rim is the cubic's double root,
 * which a card's short arccosine would put 0.2% off: it is the bottom itself.
 */
export function kerrSheetNearest (seen: number, spin: number) {
  const a = Math.min(Math.abs(spin), 1)
  if (!(seen > kerrSheetThroat(a))) return kerrSheetBottom(a)
  const b = seen * THROAT_M
  const p = b * b - a * a
  const c = -3 * Math.sqrt(3) * (b - a) * (b - a) / (p * Math.sqrt(p))
  // 2 sqrt(p / 3) cos(...) in GM / c^2, which is half as many r_s
  return Math.sqrt(p / 3) * Math.cos(Math.acos(Math.min(Math.max(c, -1), 1)) / 3)
}

/**
 * How much slower than a far camera's a clock that does not turn against space runs `r` r_s from a hole
 * spinning at `spin` in its equator, 1 - alpha: 1 - sqrt(1 - r_s / r) at no spin, 1 at the horizon.
 */
export function kerrSheetSlowed (r: number, spin: number) {
  const a = Math.min(Math.abs(spin), 1)
  const x = 2 * r
  const a2 = a * a
  const delta = x * x - 2 * x + a2
  const big = (x * x + a2) * (x * x + a2) - a2 * delta
  return 1 - Math.sqrt(Math.max(x * x * delta / big, 0))
}

/**
 * How far the equator's surface round a hole spinning at `spin` rises from `r` out to `edge` (both r_s,
 * outside the horizon), in the round throat's radii: the integral of sqrt(r^2 / Delta - (dR / dr)^2), which
 * is 2 sqrt(r_s (edge - r_s)) - 2 sqrt(r_s (r - r_s)) at no spin.
 */
export function kerrSheetRise (r: number, edge: number, spin: number) {
  const a = Math.min(Math.abs(spin), 1)
  const root = Math.sqrt(1 - a * a)
  const outer = 1 + root
  const pinch = outer / Math.sqrt(2 * root)
  const x = 2 * r
  const e = 2 * edge
  const closed = 2 * pinch * (Math.sqrt(e - outer) - Math.sqrt(x - outer)) + 2 * (Math.SQRT2 - pinch) * (Math.sqrt(e) - Math.sqrt(x))
  const near = 1 / Math.sqrt(x)
  const far = 1 / Math.sqrt(e)
  let sum = 0
  for (let k = 0; k < NODES.length; k++) {
    sum += WEIGHTS[k] * (riseLeft(far + (near - far) * NODES[k], a, outer, pinch) + riseLeft(near - (near - far) * NODES[k], a, outer, pinch))
  }
  return (closed + (near - far) * sum) / THROAT_M
}

// What the closed part leaves of the surface's slope at 1 / sqrt(x) = u (M = 1), times dr / du: smooth on the
// sheet, and 2 (sqrt 2 - pinch outer / 2) far off. The slope's square is written over one denominator, so that
// far off, where it is 2 / x, nothing of it cancels
function riseLeft (u: number, a: number, outer: number, pinch: number) {
  const x = 1 / (u * u)
  const a2 = a * a
  const a4 = a2 * a2
  const x2 = x * x
  const x3 = x2 * x
  const top = 2 * x3 * x2 * x2 + 4 * a2 * x3 * x2 - 4 * a2 * x2 * x2 + 2 * a4 * x3 - a4 * x2 + 2 * a4 * x - a4 * a2
  const bottom = (x2 - 2 * x + a2) * x3 * (x3 + a2 * x + 2 * a2)
  const left = Math.sqrt(Math.max(top / bottom, 0)) - pinch / Math.sqrt(x - outer) - (Math.SQRT2 - pinch) * u
  return left * 2 * x * Math.sqrt(x)
}

// The same, for the programs that draw or lay things on the sheet (SHEET_GLSL in sheet_glsl.ts): one text,
// held to the functions above by the mirror rows of their names (scripts/mirrors/rows.mjs)
const RISE_SUM = NODES
  .map((node, k) => `${WEIGHTS[k]} * (kerrRiseLeft(far + (near - far) * ${node}, a, outer, pinch) + kerrRiseLeft(near - (near - far) * ${node}, a, outer, pinch))`)
  .join('\n      + ')

export const KERR_SHEET_GLSL = `  // Kerr's equator, the sheet round a hole spinning at "spin" along its normal (sheet_kerr.ts): its throat's
  // rim and bottom, where it takes matter, where it draws what lies r from the hole and the other way round, how slowed a clock is
  // there and how far its surface rises. r in r_s, places on the sheet in the round throat's radii
  float kerrSheetThroat (float spin) {
    float a = min(spin, 1.0);
    return (6.0 * cos(acos(-a) / 3.0) - a) / ${THROAT_M};
  }

  float kerrSheetBottom (float spin) {
    return 1.0 + cos(2.0 * acos(-min(spin, 1.0)) / 3.0);
  }

  float kerrSheetTaken (float spin) {
    return max(kerrSheetBottom(spin), 0.5 * (1.0 + sqrt(max(1.0 - ${(1 - LEAST_CLIMB) ** 2} * spin * spin, 0.0))) / ${1 - LEAST_CLIMB});
  }

  float kerrSheetSeen (float r, float spin) {
    float a = min(spin, 1.0);
    float x = 2.0 * max(r, kerrSheetBottom(a));
    float root = sqrt(max(x * x - 2.0 * x + a * a, 0.0));
    return (x * x + a * a + a * root) / (root + a) / ${THROAT_M};
  }

  float kerrSheetNearest (float seen, float spin) {
    float a = min(spin, 1.0);
    if (seen <= kerrSheetThroat(a)) return kerrSheetBottom(a);
    float b = seen * ${THROAT_M};
    float p = b * b - a * a;
    float c = -${3 * Math.sqrt(3)} * (b - a) * (b - a) / (p * sqrt(p));
    return sqrt(p / 3.0) * cos(acos(clamp(c, -1.0, 1.0)) / 3.0);
  }

  float kerrSheetSlowed (float r, float spin) {
    float a2 = spin * spin;
    float x = 2.0 * r;
    float delta = x * x - 2.0 * x + a2;
    float big = (x * x + a2) * (x * x + a2) - a2 * delta;
    return 1.0 - sqrt(max(x * x * delta / big, 0.0));
  }

  float kerrRiseLeft (float u, float a, float outer, float pinch) {
    float x = 1.0 / (u * u);
    float a2 = a * a;
    float a4 = a2 * a2;
    float x2 = x * x;
    float x3 = x2 * x;
    float top = 2.0 * x3 * x2 * x2 + 4.0 * a2 * x3 * x2 - 4.0 * a2 * x2 * x2 + 2.0 * a4 * x3 - a4 * x2 + 2.0 * a4 * x - a4 * a2;
    float bottom = (x2 - 2.0 * x + a2) * x3 * (x3 + a2 * x + 2.0 * a2);
    float left = sqrt(max(top / bottom, 0.0)) - pinch / sqrt(x - outer) - (${Math.SQRT2} - pinch) * u;
    return left * 2.0 * x * sqrt(x);
  }

  float kerrSheetRise (float r, float edge, float spin) {
    float a = min(spin, 1.0);
    float root = sqrt(1.0 - a * a);
    float outer = 1.0 + root;
    float pinch = outer / sqrt(2.0 * root);
    float x = 2.0 * r;
    float e = 2.0 * edge;
    float closed = 2.0 * pinch * (sqrt(e - outer) - sqrt(x - outer)) + 2.0 * (${Math.SQRT2} - pinch) * (sqrt(e) - sqrt(x));
    float near = 1.0 / sqrt(x);
    float far = 1.0 / sqrt(e);
    float sum = ${RISE_SUM};
    return (closed + (near - far) * sum) / ${THROAT_M};
  }
`
