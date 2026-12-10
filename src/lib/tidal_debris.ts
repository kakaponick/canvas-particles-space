// A star torn by a hole's tides, and the debris it becomes (Tidal Radius of the Orbiting Stars; docs/scene/
// orbiting_stars.md, "A star is torn where its size and mass say").
//
// - Where. A star of radius R and mass M_star is torn where the hole's tide across it matches its own pull,
//   r_t = R (M_hole / M_star)^(1/3) (Hills 1975; Rees 1988): tidalRadius. A hole whose r_t lies inside its
//   horizon swallows the star whole.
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

/**
 * Where a piece of a torn star stands from its centre, into `out`: drawn by its mass from the star's table
 * (starTable, for the star's polytropic `index`) by three numbers of [0, 1), the first the share of the mass
 * inside it, the next two its direction, evenly over the sphere. `radius` is the star's, in the unit `out`
 * takes.
 */
export function debrisOffset (
  radius: number, index: number, mass: number, upDraw: number, roundDraw: number, table: ArrayLike<number>, out: Float64Array
) {
  const along = starStep(mass, index) * STAR_TABLE
  const point = Math.min(Math.floor(along), STAR_TABLE - 1)
  const below = point > 0 ? table[point - 1] : 0
  const cube = below + (table[point] - below) * (along - point)
  const reach = radius * Math.cbrt(Math.max(cube, 0))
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
