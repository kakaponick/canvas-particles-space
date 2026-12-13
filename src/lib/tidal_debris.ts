// A star torn by a hole's tides, and the debris it becomes (Tidal Radius of the Orbiting Stars; docs/scene/
// orbiting_stars.md, "A star is torn where its size and mass say").
//
// - Where. A star of radius R and mass M_star is torn where the hole's tide across it matches its own pull,
//   r_t = R (M_hole / M_star)^(1/3) (Hills 1975; Rees 1988): tidalRadius. A hole whose r_t lies inside its
//   horizon swallows the star whole.
// - How much. A pass takes as much of a star as its depth beta = r_t / r_p and the star's structure say
//   (massLost, the hydrodynamic fits of Guillochon and Ramirez-Ruiz 2013): a star of index 1.5 loses its outer
//   layers from beta 0.5 and is torn whole from 0.9, one of index 3 from 0.6 and 1.85.
// - What is left. Stripped of the layers that pressed on it, the core settles to the hydrostatic star of the
//   entropy its shells had in the star (remnantStar): its radius, the index of the polytrope as concentrated as
//   it is, which the next pass's fits read, and its table of mass, which its next debris is placed by.
// - How its mass lies. A star is a polytrope of index n (Star Index): its density rho_c theta^n, theta Lane and
//   Emden's solution, theta'' + 2 theta' / xi + theta^n = 0, theta(0) = 1, theta'(0) = 0, its surface at the
//   first zero xi_1 and the mass inside xi the share -xi^2 theta' of -xi_1^2 theta'(xi_1). n = 0 is a star of
//   even density, 1.5 one that carries its heat by convection (a red dwarf, a white dwarf's degenerate gas), 3
//   one that carries it by radiation (the Sun, in Eddington's standard model). starTable solves it once for an
//   index and writes the star's radius cubed along its mass (starStep), the table a particle of the
//   debris is placed by.
// - The debris. At the moment it is torn each piece of the star keeps the star's velocity where it stands in
//   the star (the frozen-in spread: Lacy, Townes and Hollenbach 1982; Rees 1988; Lodato, King and Pringle 2009):
//   its energy differs from the star's by the hole's potential across the star, about G M_hole R / r_t^2 each
//   way, so of a star on a parabola half the debris is bound and comes back. The particles of the field it
//   becomes (Debris Share) are tracers of its mass: each stands at a place of the star drawn by its mass
//   (debrisOffset) and moves at the star's velocity, sped or slowed along it by Debris Spread less 1 of the
//   tide's energy across its place (debrisSpeed), so the spread is Debris Spread times nature's.
//
// debrisOffset and debrisSpeed are the GLSL twins' of step_birth.ts (the mirror rows of the same names).

import { IDEAL_GAS_GAMMA } from './units'

// The points of a star's table of mass: its radius cubed, as a share of the whole radius's cube, at even steps
// (i + 1) / STAR_TABLE of starStep. Four to a vec4 of the step's u_starTable; the laws hold where its 64 points
// place a tracer against Lane and Emden's solution itself (scripts/laws/stars.mjs)
export const STAR_TABLE = 64
// Lane and Emden's solution is started this far from the centre, from its series, and stepped by RK4 in steps
// of this share of 1 + xi: an index of 4.9 reaches its surface at xi_1 = 169 in some 5 100 steps, 3 ms on the
// main thread for the two passes, its radius at a share of the mass within 2e-6 of the closed form's at index 1
// (2e-7 at 2e-4 a step, which takes ten times as long)
const LANE_START = 1e-3
const LANE_STEP = 1e-3
// The largest index a star has an edge at: at 5 Lane and Emden's solution reaches 0 only at infinity
export const STAR_INDEX_MOST = 4.9

/**
 * The step along a star's table of mass `mass` (a share of the whole) stands at, for a star of polytropic
 * index `index`: 1 - (1 - mass)^(1 / (n + 1)). Near the surface a polytrope's density falls as theta^n, so the
 * mass outside a radius goes as the power n + 1 of the depth and the radius cubed goes evenly with this step;
 * near the centre the density is even, the mass goes as the radius cubed, and so does this step.
 */
export const starStep = (mass: number, index: number) => 1 - Math.pow(Math.max(1 - mass, 0), 1 / (Math.min(Math.max(index, 0), STAR_INDEX_MOST) + 1))

// The right side of Lane and Emden's equation, theta'' for theta, theta' at xi
const laneSlope = (xi: number, theta: number, slope: number, index: number) => -Math.pow(Math.max(theta, 0), index) - 2 * slope / xi

// Lane and Emden's solution as it is stepped (laneStart, laneStep): xi, theta and theta' where a step starts, the
// three where it ends, and its length; the surface's step ends where theta crosses 0 inside it
const LANE_XI = 0
const LANE_THETA = 1
const LANE_SLOPE = 2
const LANE_NEXT = 3
const LANE_H = 6
const LANE_FLOATS = 7

// Starts Lane and Emden's solution of index `n` at LANE_START, from its series
function laneStart (lane: Float64Array, n: number) {
  const xi = LANE_START
  lane[LANE_XI] = xi
  lane[LANE_THETA] = 1 - xi * xi / 6 + n * xi * xi * xi * xi / 120
  lane[LANE_SLOPE] = -xi / 3 + n * xi * xi * xi / 30
}

// One RK4 step of Lane and Emden's solution of index `n`, LANE_STEP of 1 + xi long, its end into lane[LANE_NEXT..];
// returns whether it reached the surface, its end then the surface itself
function laneStep (lane: Float64Array, n: number) {
  const xi = lane[LANE_XI]
  const theta = lane[LANE_THETA]
  const slope = lane[LANE_SLOPE]
  const h = LANE_STEP * (1 + xi)
  const k1t = slope
  const k1s = laneSlope(xi, theta, slope, n)
  const k2t = slope + 0.5 * h * k1s
  const k2s = laneSlope(xi + 0.5 * h, theta + 0.5 * h * k1t, slope + 0.5 * h * k1s, n)
  const k3t = slope + 0.5 * h * k2s
  const k3s = laneSlope(xi + 0.5 * h, theta + 0.5 * h * k2t, slope + 0.5 * h * k2s, n)
  const k4t = slope + h * k3s
  const k4s = laneSlope(xi + h, theta + h * k3t, slope + h * k3s, n)
  let nextXi = xi + h
  let nextTheta = theta + h * (k1t + 2 * k2t + 2 * k3t + k4t) / 6
  let nextSlope = slope + h * (k1s + 2 * k2s + 2 * k3s + k4s) / 6
  const ended = nextTheta <= 0
  if (ended) {
    // The surface, where theta crosses 0 inside the step
    const share = theta / (theta - nextTheta)
    nextXi = xi + h * share
    nextSlope = slope + (nextSlope - slope) * share
    nextTheta = 0
  }
  lane[LANE_NEXT + LANE_XI] = nextXi
  lane[LANE_NEXT + LANE_THETA] = nextTheta
  lane[LANE_NEXT + LANE_SLOPE] = nextSlope
  lane[LANE_H] = h
  return ended
}

// Moves Lane and Emden's solution on to the end of its last step
function laneOn (lane: Float64Array) {
  lane[LANE_XI] = lane[LANE_NEXT + LANE_XI]
  lane[LANE_THETA] = lane[LANE_NEXT + LANE_THETA]
  lane[LANE_SLOPE] = lane[LANE_NEXT + LANE_SLOPE]
}

const tableLane = new Float64Array(LANE_FLOATS)

/**
 * Writes the table of a star of polytropic index `index` (0 to STAR_INDEX_MOST) into `out`, STAR_TABLE numbers:
 * its radius cubed, as a share of the cube of its whole radius, at each step (i + 1) / STAR_TABLE along
 * its mass (starStep). Returns the mean square of its radius over its mass, <r^2> / R^2: 3/5 for even density. Solves Lane and
 * Emden's equation twice (once for the surface and the whole mass, once for the table) and allocates nothing.
 */
export function starTable (index: number, out: Float32Array | Float64Array) {
  const n = Math.min(Math.max(index, 0), STAR_INDEX_MOST)
  const lane = tableLane
  let surface = 0
  let whole = 0
  let moment = 0
  for (let pass = 0; pass < 2; pass++) {
    laneStart(lane, n)
    let mass = -lane[LANE_XI] * lane[LANE_XI] * lane[LANE_SLOPE]
    let written = 0
    let squares = 0
    for (;;) {
      const ended = laneStep(lane, n)
      const xi = lane[LANE_XI]
      const nextXi = lane[LANE_NEXT + LANE_XI]
      const nextSlope = lane[LANE_NEXT + LANE_SLOPE]
      const nextMass = -nextXi * nextXi * nextSlope
      if (pass === 0) {
        if (ended) {
          surface = nextXi
          whole = nextMass
          break
        }
      } else {
        // Each point of the table the step's mass passes, its radius between the step's ends
        squares += 0.5 * (xi * xi + nextXi * nextXi) * (nextMass - mass)
        while (written < STAR_TABLE - 1 && nextMass >= whole * (1 - Math.pow(1 - (written + 1) / STAR_TABLE, n + 1))) {
          const target = whole * (1 - Math.pow(1 - (written + 1) / STAR_TABLE, n + 1))
          const at = xi + (nextXi - xi) * (target - mass) / (nextMass - mass)
          const radius = at / surface
          out[written++] = radius * radius * radius
        }
        if (ended) {
          out[STAR_TABLE - 1] = 1
          moment = squares / (whole * surface * surface)
          break
        }
      }
      laneOn(lane)
      mass = nextMass
    }
  }
  return moment
}

/**
 * The distance a star is torn at by the tides of a body of mass `hole`, in the unit of `radius`: Tidal Radius
 * (`scale`, 1 nature's) times R (M_hole / M_star)^(1/3), the star of radius `radius` and mass `star` in the
 * body's unit of mass. 0, never, where any of them is 0 or below.
 */
export function tidalRadius (scale: number, radius: number, star: number, hole: number) {
  return scale > 0 && radius > 0 && star > 0 && hole > 0 ? scale * radius * Math.cbrt(hole / star) : 0
}

// How much of itself a star loses on one pass, by how deep it passes and how its mass lies: the fits of
// Guillochon and Ramirez-Ruiz (2013, eqs. A9 and A10) to their hydrodynamic passes of polytropes, the mass a
// pass leaves unbound to the star, Delta M / M = exp((a + b beta + c beta^2) / (1 + d beta + e beta^2)) of the
// penetration beta = r_t / r_p; each fit from where its star first loses mass to where it is torn whole
// (beta_d), the papers' own runs, nothing below and the whole star past it. Index 1.5 (gamma 5/3) loses mass from
// beta 0.5 and is torn whole from 0.9, index 3 (gamma 4/3) from 0.6 and 1.85.
// The operator's standing word of 09.12.2026, taken 12.12.2026 (E25): the fits stand in for the star's own
// hydrodynamics. They leave out its spin, its shocks and the pass's relativity, and an index between 1.5 and 3 is
// the two fits blended along beta / beta_d, the nearer fit outside them; they stop holding outside indices 1.5 to
// 3, past beta 4 and for a pericentre within a few r_s. Nature's would cost a smoothed-particle run of each star's
// pass, hours of a graphics card, far past a frame
const LOST_SOFT = [3.1647, -6.3777, 3.1797, -3.4137, 2.4616, 0.5, 0.9] as const
const LOST_STIFF = [12.996, -31.149, 12.865, -5.3232, 6.4262, 0.6, 1.85] as const
// How far out a star's pass begins to take any of it, in its r_t: 1 / 0.5, where the softer fit begins
export const LOSS_REACH = 1 / Math.min(LOST_SOFT[5], LOST_STIFF[5])
const SOFT_INDEX = 1.5
const STIFF_INDEX = 3

// A fit's share lost at penetration `beta`: its rows a..e, where it begins and where its star is torn whole
function fitLost (beta: number, fit: readonly number[]) {
  if (beta < fit[5]) return 0
  if (beta >= fit[6]) return 1
  return Math.min(Math.exp((fit[0] + beta * (fit[1] + beta * fit[2])) / (1 + beta * (fit[3] + beta * fit[4]))), 1)
}

// How far from the soft fit to the stiff an index stands, 0 to 1
const stiffness = (index: number) => Math.min(Math.max((index - SOFT_INDEX) / (STIFF_INDEX - SOFT_INDEX), 0), 1)

/**
 * The penetration r_t / r_p from which a star of polytropic index `index` is torn whole, beta_d: 0.9 at 1.5
 * and below, 1.85 at 3 and above, and between the two in step with the index.
 */
export function tornWholeFrom (index: number) {
  const stiff = stiffness(index)
  return LOST_SOFT[6] + (LOST_STIFF[6] - LOST_SOFT[6]) * stiff
}

/**
 * The share of its mass a star of polytropic index `index` loses passing a hole at `beta` = r_t / r_p: 0 till
 * its fit begins, 1 from beta_d (tornWholeFrom), between them the fits' Delta M / M (LOST_SOFT, LOST_STIFF).
 */
export function massLost (beta: number, index: number) {
  if (!(beta > 0)) return 0
  const stiff = stiffness(index)
  const whole = tornWholeFrom(index)
  if (beta >= whole) return 1
  const depth = beta / whole
  const soft = stiff < 1 ? fitLost(depth * LOST_SOFT[6], LOST_SOFT) : 0
  const hard = stiff > 0 ? fitLost(depth * LOST_STIFF[6], LOST_STIFF) : 0
  return (1 - stiff) * soft + stiff * hard
}

/**
 * The radius, as a share of the star's, inside which the share `mass` of its mass lies, by the star's table
 * (starTable, for its polytropic `index`): where a piece drawn at that share stands (debrisOffset), and the
 * radius of the share `mass` of a star's mass as it stands.
 */
export function massReach (mass: number, index: number, table: ArrayLike<number>) {
  const along = starStep(mass, index) * STAR_TABLE
  const point = Math.min(Math.floor(along), STAR_TABLE - 1)
  const below = point > 0 ? table[point - 1] : 0
  const cube = below + (table[point] - below) * (along - point)
  return Math.cbrt(Math.max(cube, 0))
}

// ---- What a pass leaves of a star, settled ----

// The index whose polytrope's entropy is even in an ideal gas, 1 / (Gamma - 1): a convective star's. Above it a
// star of ideal gas has its entropy rise outward, carrying its heat by radiation; below it an ideal gas's would
// fall outward and the star would churn, so its gas is its index's own adiabat, 1 + 1 / n, stiffer than an ideal
// gas (n = 0 incompressible)
export const CONVECTIVE_INDEX = 1.5
// A star's entropy along its mass, ln(P / rho^Gamma) of an ideal gas, in units G = M = R = 1 (starProfile): Lane
// and Emden's solution at index 4.9 reaches its surface in some 5 100 steps of LANE_STEP
const PROFILE_MOST = 8192
const profileMass = new Float64Array(PROFILE_MOST)
const profileEntropy = new Float64Array(PROFILE_MOST)
const profileLane = new Float64Array(LANE_FLOATS)
// The index the profile was solved for, how many points it has, ln of the star's central pressure, and the point a
// remnant's integration last read (entropyAt walks from it)
let profileIndex = NaN
let profileCount = 0
let profileCentre = 0
let profileCursor = 0
// A remnant's hydrostatic star is integrated from this share of its size, (M' / rho_c)^(1/3), out of its centre's
// series, in steps of SETTLE_STEP of the radius and of the pressure's scale height, to where its pressure is
// SETTLE_EDGE of the centre's: the thin rest to its surface, whose entropy and mass stand still, is closed form.
// 1 500 steps a star; at 0.005 the radius moves 2e-7, at SETTLE_EDGE 1e-6 3e-6
const SETTLE_START = 1e-3
const SETTLE_STEP = 0.02
const SETTLE_EDGE = 1e-7
// A trial central pressure whose star holds more than this many times the mass kept is too high, its
// integration ended there
const SETTLE_MOST = 4
// The central pressure is solved to this in ln(M / M'), the remnant's polytrope index to this
const SETTLE_SOLVED = 1e-10
const INDEX_SOLVED = 1e-5
// A remnant's integration as it ends (settle): its radius and central density, G = M = R = 1
let settledRadius = 0
let settledCentre = 0

// The entropy of a star of ideal gas and index `n` along its mass (profileMass, profileEntropy), solved when the
// index changes: theta of Lane and Emden's solution makes P = 4 pi a^2 rho_c^2 theta^(n + 1) / (n + 1) and rho =
// rho_c theta^n, a = R / xi_1, rho_c = xi_1^3 / (4 pi omega) of a star of mass and radius 1, omega = -xi_1^2 theta'(xi_1)
function starProfile (n: number) {
  if (n === profileIndex) return
  const lane = profileLane
  laneStart(lane, n)
  let count = 0
  for (;;) {
    if (count < PROFILE_MOST) {
      profileMass[count] = -lane[LANE_XI] * lane[LANE_XI] * lane[LANE_SLOPE]
      profileEntropy[count] = Math.log(lane[LANE_THETA])
      count++
    }
    if (laneStep(lane, n)) break
    laneOn(lane)
  }
  const surface = lane[LANE_NEXT + LANE_XI]
  const omega = -surface * surface * lane[LANE_NEXT + LANE_SLOPE]
  const centre = surface * surface * surface / (4 * Math.PI * omega)
  const pressure = 4 * Math.PI * centre * centre / (surface * surface * (n + 1))
  const base = Math.log(pressure) - IDEAL_GAS_GAMMA * Math.log(centre)
  const power = n + 1 - n * IDEAL_GAS_GAMMA
  for (let k = 0; k < count; k++) {
    profileMass[k] /= omega
    profileEntropy[k] = base + power * profileEntropy[k]
  }
  profileIndex = n
  profileCount = count
  profileCentre = Math.log(pressure)
  profileCursor = 0
}

// The star's entropy at the share `mass` of its mass, between the profile's points (its first inside the first,
// its last past the last)
function entropyAt (mass: number) {
  const last = profileCount - 1
  let k = profileCursor
  while (k > 0 && profileMass[k] > mass) k--
  while (k < last && profileMass[k + 1] <= mass) k++
  profileCursor = k
  if (k >= last) return profileEntropy[last]
  if (mass <= profileMass[k]) return profileEntropy[k]
  return profileEntropy[k] + (profileEntropy[k + 1] - profileEntropy[k]) * (mass - profileMass[k]) / (profileMass[k + 1] - profileMass[k])
}

// The density of gas of the star's entropy at `mass` under the pressure `pressure`
const settledDensity = (mass: number, pressure: number) => Math.exp((Math.log(Math.max(pressure, 1e-300)) - entropyAt(mass)) / IDEAL_GAS_GAMMA)

/**
 * Integrates the hydrostatic star of central pressure e^`centre` out from its centre, each shell of gas carrying the
 * entropy it had at its mass in the star (starProfile): dm / dr = 4 pi r^2 rho, dP / dr = -G m rho / r^2. Returns its
 * mass, its radius and central density in settledRadius and settledCentre. With a `table`, that of the remnant of
 * mass `kept` and polytrope index `index` is written into it as starTable writes a star's.
 */
function settle (kept: number, centre: number, index: number, table: Float32Array | Float64Array | null) {
  const gas = IDEAL_GAS_GAMMA
  const central = Math.exp(centre)
  profileCursor = 0
  const densest = settledDensity(0, central)
  let r = SETTLE_START * Math.cbrt(kept / densest)
  let m = 4 / 3 * Math.PI * densest * r * r * r
  let p = central - 2 / 3 * Math.PI * densest * densest * r * r
  let written = 0
  let target = table ? kept * (1 - Math.pow(1 - 1 / STAR_TABLE, index + 1)) : Infinity
  for (;;) {
    const rho = settledDensity(m, p)
    const fall = m * rho / (r * r)
    if (p <= SETTLE_EDGE * central || m > SETTLE_MOST * kept) {
      // The rest to the surface: P^((Gamma - 1) / Gamma) falls evenly with r, and rho as its power 1 / (Gamma - 1)
      const rest = gas / (gas - 1) * p / fall
      const restMass = 4 * Math.PI * r * r * rho * rest * (gas - 1) / gas
      settledRadius = r + rest
      while (written < STAR_TABLE - 1 && target < m + restMass) {
        const at = r + rest * (1 - Math.pow(1 - (target - m) / restMass, (gas - 1) / gas))
        if (table) table[written] = at * at * at
        written++
        target = kept * (1 - Math.pow(1 - (written + 1) / STAR_TABLE, index + 1))
      }
      m += restMass
      break
    }
    const h = SETTLE_STEP * Math.min(r, gas / (gas - 1) * p / fall)
    const k1m = 4 * Math.PI * r * r * rho
    const k1p = -fall
    let r2 = r + 0.5 * h
    let m2 = m + 0.5 * h * k1m
    let p2 = p + 0.5 * h * k1p
    let rho2 = settledDensity(m2, p2)
    const k2m = 4 * Math.PI * r2 * r2 * rho2
    const k2p = -m2 * rho2 / (r2 * r2)
    m2 = m + 0.5 * h * k2m
    p2 = p + 0.5 * h * k2p
    rho2 = settledDensity(m2, p2)
    const k3m = 4 * Math.PI * r2 * r2 * rho2
    const k3p = -m2 * rho2 / (r2 * r2)
    r2 = r + h
    m2 = m + h * k3m
    p2 = p + h * k3p
    rho2 = settledDensity(m2, p2)
    const k4m = 4 * Math.PI * r2 * r2 * rho2
    const k4p = -m2 * rho2 / (r2 * r2)
    const nextM = m + h * (k1m + 2 * k2m + 2 * k3m + k4m) / 6
    // Each point of the table the step's mass passes, its radius between the step's ends
    while (written < STAR_TABLE - 1 && target < nextM) {
      const at = r + h * (target - m) / (nextM - m)
      if (table) table[written] = at * at * at
      written++
      target = kept * (1 - Math.pow(1 - (written + 1) / STAR_TABLE, index + 1))
    }
    p += h * (k1p + 2 * k2p + 2 * k3p + k4p) / 6
    m = nextM
    r += h
  }
  settledCentre = densest
  if (table) {
    const cube = settledRadius * settledRadius * settledRadius
    for (let k = 0; k < STAR_TABLE - 1; k++) table[k] /= cube
    table[STAR_TABLE - 1] = 1
  }
  return m
}

// rho_c / rho_mean of the polytrope of index `n`, xi_1^3 / (3 omega)
function polytropeConcentration (n: number) {
  const lane = profileLane
  laneStart(lane, n)
  while (!laneStep(lane, n)) laneOn(lane)
  const surface = lane[LANE_NEXT + LANE_XI]
  return -surface / (3 * lane[LANE_NEXT + LANE_SLOPE])
}

// The root of `f` between `low` and `high`, where it changes sign, to `within` of the argument or `|f|` below
// `small`: false position, the end that stays halved in weight (Illinois), so it converges as fast as the secant
function rootBetween (f: (x: number) => number, low: number, high: number, within: number, small: number) {
  let fLow = f(low)
  let fHigh = f(high)
  let side = 0
  for (let k = 0; k < 100; k++) {
    const x = (low * fHigh - high * fLow) / (fHigh - fLow)
    const fx = f(x)
    if (Math.abs(fx) < small || high - low < within) return x
    if ((fx > 0) === (fHigh > 0)) {
      high = x
      fHigh = fx
      if (side === 1) fLow *= 0.5
      side = 1
    } else {
      low = x
      fLow = fx
      if (side === -1) fHigh *= 0.5
      side = -1
    }
  }
  return (low + high) / 2
}

// What remnantStar solves for, in names of its own: the mass kept, the concentration wanted
let solvingKept = 0
let solvingConcentration = 0
const keptOff = (centre: number) => Math.log(settle(solvingKept, centre, 0, null) / solvingKept)
const concentrationOff = (n: number) => Math.log(polytropeConcentration(n) / solvingConcentration)

/**
 * What is left of a star of polytropic index `index` (Star Index) once a pass has taken all but the share `kept`
 * of its mass and it has settled, into `out`: its radius as a share of the star's, then the index of the
 * polytrope as concentrated as it is (rho_c / rho_mean), by which a pass's fits (massLost) read it; and its
 * table of mass, as starTable writes a star's along that index's steps, into `into` (`table` the star's own).
 * Stripped of the layers that pressed on it, the core swells or shrinks on its dynamical time to the hydrostatic
 * star its own gas makes, each shell keeping its entropy (Bandopadhyay, Coughlin and Nixon 2025, whose adiabatic
 * response FLASH and SPH runs of the stripped star match, its tidal heating two or three orders of magnitude
 * below; Hjellming and Webbink 1987): the entropy each shell had in the star, the pass's heat and spin left out.
 * At CONVECTIVE_INDEX and below the star's gas is its own adiabat, the remnant the same polytrope at the same K,
 * R ∝ M^((1 - n) / (3 - n)): a core of index 1.5 that kept half the mass stands at 2^(1/3) of the star's
 * radius, one of even density at the same density as the star. Above it the gas is ideal, its entropy rising
 * outward, and the remnant is integrated whole (settle), its central pressure solved so it holds the mass kept:
 * some 3 ms on the main thread, once a pass. Allocates nothing.
 */
export function remnantStar (index: number, kept: number, table: ArrayLike<number>, into: Float32Array | Float64Array, out: Float64Array) {
  const n = Math.min(Math.max(index, 0), STAR_INDEX_MOST)
  if (!(kept < 1) || n <= CONVECTIVE_INDEX) {
    out[0] = kept < 1 ? Math.pow(kept, (1 - n) / (3 - n)) : 1
    out[1] = n
    for (let k = 0; k < STAR_TABLE; k++) into[k] = table[k]
    return
  }
  starProfile(n)
  solvingKept = kept
  // A convective star's central pressure goes as M^(10/3): the first guess, then out by e-folds till it brackets
  let low = profileCentre + 10 / 3 * Math.log(kept)
  let fLow = keptOff(low)
  let reach = fLow > 0 ? -1 : 1
  let high = low + reach
  let fHigh = keptOff(high)
  while ((fHigh > 0) === (fLow > 0)) {
    low = high
    fLow = fHigh
    reach *= 2
    high = low + reach
    fHigh = keptOff(high)
  }
  const centre = rootBetween(keptOff, Math.min(low, high), Math.max(low, high), 1e-12, SETTLE_SOLVED)
  settle(kept, centre, 0, null)
  const radius = settledRadius
  solvingConcentration = settledCentre * 4 * Math.PI * radius * radius * radius / (3 * kept)
  // Its concentration lies between a convective star's and the star's own
  const own = solvingConcentration <= polytropeConcentration(CONVECTIVE_INDEX)
    ? CONVECTIVE_INDEX
    : solvingConcentration >= polytropeConcentration(n) ? n : rootBetween(concentrationOff, CONVECTIVE_INDEX, n, INDEX_SOLVED, 1e-9)
  settle(kept, centre, own, into)
  out[0] = radius
  out[1] = own
}

/**
 * Where a piece of a torn star stands from its centre, into `out`: drawn by its mass from the star's table
 * (starTable, for the star's polytropic `index`) by three numbers of [0, 1), the first the share of the mass
 * inside it, the next two its direction, evenly over the sphere. `radius` is the star's, in the unit `out`
 * takes. Of a star that loses the share L of itself the debris is its outer layers, the share drawn 1 - L + L u.
 */
export function debrisOffset (
  radius: number, index: number, mass: number, upDraw: number, roundDraw: number, table: ArrayLike<number>, out: Float64Array
) {
  const reach = radius * massReach(mass, index, table)
  const up = 2 * upDraw - 1
  const across = Math.sqrt(Math.max(1 - up * up, 0))
  const round = 2 * Math.PI * roundDraw
  out[0] = reach * across * Math.cos(round)
  out[1] = reach * across * Math.sin(round)
  out[2] = reach * up
}

/**
 * The velocity of a piece of a torn star that stands `offset` from its centre, into `out`: the star's
 * `velocity`, its speed beside the body that tore it (`body`, that body's velocity) sped or slowed so the piece
 * has 2 kick . offset more of its square: `kick` is Debris Spread less 1 times the tide's energy across a unit
 * of place (the body's pull, the other way), over the square of that speed (scene.ts, tornAt in orbiters.ts).
 * A piece the kick would slow past rest stands still beside the body. Velocities in one unit, `offset` in the
 * unit `kick` is per.
 */
export function debrisSpeed (
  vx: number, vy: number, vz: number, bx: number, by: number, bz: number, kx: number, ky: number, kz: number, ox: number, oy: number, oz: number,
  out: Float64Array
) {
  const kept = Math.sqrt(Math.max(1 + 2 * (kx * ox + ky * oy + kz * oz), 0))
  out[0] = bx + (vx - bx) * kept
  out[1] = by + (vy - by) * kept
  out[2] = bz + (vz - bz) * kept
}
