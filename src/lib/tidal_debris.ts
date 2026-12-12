// A star torn by a hole's tides, and the debris it becomes (Tidal Radius of the Orbiting Stars; docs/scene/
// orbiting_stars.md, "A star is torn where its size and mass say").
//
// - Where. A star of radius R and mass M_star is torn where the hole's tide across it matches its own pull,
//   r_t = R (M_hole / M_star)^(1/3) (Hills 1975; Rees 1988): tidalRadius. A hole whose r_t lies inside its
//   horizon swallows the star whole.
// - How much. A pass takes as much of a star as its depth beta = r_t / r_p and the star's structure say
//   (massLost, the hydrodynamic fits of Guillochon and Ramirez-Ruiz 2013): a star of index 1.5 loses its outer
//   layers from beta 0.5 and is torn whole from 0.9, one of index 3 from 0.6 and 1.85. What is left flies on, the
//   core where the rest of its mass lay (massReach).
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

/**
 * Writes the table of a star of polytropic index `index` (0 to STAR_INDEX_MOST) into `out`, STAR_TABLE numbers:
 * its radius cubed, as a share of the cube of its whole radius, at each step (i + 1) / STAR_TABLE along
 * its mass (starStep). Returns the mean square of its radius over its mass, <r^2> / R^2: 3/5 for even density. Solves Lane and
 * Emden's equation twice (once for the surface and the whole mass, once for the table) and allocates nothing.
 */
export function starTable (index: number, out: Float32Array | Float64Array) {
  const n = Math.min(Math.max(index, 0), STAR_INDEX_MOST)
  let surface = 0
  let whole = 0
  let moment = 0
  for (let pass = 0; pass < 2; pass++) {
    let xi = LANE_START
    let theta = 1 - xi * xi / 6 + n * xi * xi * xi * xi / 120
    let slope = -xi / 3 + n * xi * xi * xi / 30
    let mass = -xi * xi * slope
    let written = 0
    let squares = 0
    for (;;) {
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
      xi = nextXi
      theta = nextTheta
      slope = nextSlope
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
 * radius of the core a pass leaves of the star.
 */
export function massReach (mass: number, index: number, table: ArrayLike<number>) {
  const along = starStep(mass, index) * STAR_TABLE
  const point = Math.min(Math.floor(along), STAR_TABLE - 1)
  const below = point > 0 ? table[point - 1] : 0
  const cube = below + (table[point] - below) * (along - point)
  return Math.cbrt(Math.max(cube, 0))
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
