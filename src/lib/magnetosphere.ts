// A neutron star's twisted magnetosphere: the field outside the star where its currents twist its dipole, as
// nature's law gives it, the loops of it Field Lines and Loop Light draw (layDipoleLoop in sheet_marks.ts), and
// the angle it stands at to the star's surface, which the caps' heat goes by (fillSurfaceLean, star_surface.ts).
//
// The law. Outside the star the field is force-free and axisymmetric about the magnetic axis, in the star's own
// curved space (Schwarzschild's metric, alpha^2 = 1 - r_s / r): the Grad-Shafranov equation of Kojima (2017),
// his eq. 9, in u = R / r, mu = cos(theta), the flux Psi in units whose surface field at the pole is 2,
//   d_u(alpha^2 u^2 d_u Psi) + (1 - mu^2) d_mu^2 Psi + I I'(Psi) / (alpha^2 u^2) = 0,
// with the surface flux and the current of the self-similar twisted dipole of Thompson, Lyutikov and Kulkarni
// (2002, TLK): Psi(R, mu) = F_p(mu), I(Psi) = sqrt(C p / (1 + p)) Psi^(1 + 1/p), F_p and C_p theirs, so that at
// r_s / R -> 0 the field is theirs, Psi = u^p F_p(mu). A static observer there measures (Kojima's eq. 6)
//   B_r = -u^2 d_mu Psi,  B_theta = alpha u^3 d_u Psi / sin(theta),  B_phi = u I(Psi) / (alpha sin(theta)),
// and a line of the flux psi turns round the axis by dphi / dtheta = I(psi) / (alpha^2 sin(theta) u^2 d_u Psi)
// (his eq. 13). The field's twist is its most twisted line's, pole to pole: TLK's where r_s / R -> 0, whose most
// twisted lines are those nearest the poles. Along the family, from the untwisted dipole (p = 1, Wasserman and
// Shapiro's in the star's gravity) down, the twist rises to a largest value and falls: no static field holds
// more (Kojima: "Beyond this, we could not find any static solutions"), and a magnetosphere twisted past it
// opens and sheds the excess. The star holds 0.94 to 1.13 radians at the depths Star Surface makes; a twist
// asked past its largest is drawn at its largest, the most a static field of that star holds.
//
// The table. scripts/magnetosphere/build.mjs solves the law ahead of time (Newton's method, solve.mjs) at
// depths r_s / R from Star Surface 6's to the photon sphere's 2/3 and at twists out to each depth's largest, even
// in sigma = 1 - sqrt(1 - twist / largest), in which the field is smooth at both ends; a node holds p, C and
// the field's modes over w, u = w^3 (3 - 2 w): Psi = u sum_l h_l(w) (1 - mu^2) P_l'(mu) for odd l, h the field
// over a dipole's, finite out to u = 0 where the field is a dipole again; w's nodes reach far out as u^(1/3)
// does and lie three times as close by the star, where a deep star's field changes fastest. The table is a
// chunk of its own (magnetosphere_table.ts), which the page and a film's render fetch and hand to the scene
// (setMagnetosphere), as a planet's map: the scene reads no network and its first script carries none of it.
// Between nodes it is read by Catmull-Rom's cubic, in the depth and sigma, then in w, a node past an end standing
// for the parabola through the last three. It holds the solved field to some 1e-4 of the flux and its loops to
// some 1e-4 of their place (scripts/laws/field.mjs); the untwisted dipole needs no table and is read from its
// closed form (fillDipole).
//
// A frame that moves the twist fills one field (fillTwisted: 4 x 4 nodes) and traces each shell's loop through
// it (traceLoop: Newton's method in w for each point, a few reads of eight modes): nothing is allocated. It
// also fills the star's own field and from it the field's lean at the surface (updateStarLean), whose slope in
// u there it reads through the table's last five nodes: the angle the heat goes by is the solver's within
// 1e-4 rad between the table's nodes (scripts/laws/field.mjs).

import { LEAN_CELLS, dipoleLean, dipoleRadial, type StarLean } from './star_surface'

// The table's shape: its modes (odd l = 1 .. 2 MODES - 1) and its intervals of w. build.mjs writes this shape;
// the table's header carries it, and readMagnetosphere refuses another
export const MAGNETO_MODES = 8
export const MAGNETO_CELLS = 24
// What the field at a magnetic pole is in the table's units (|F'(1)| = 2 at the surface)
const POLE_FIELD = 2

/** The table, read from its floats: its shape, its depths, each depth's largest twist and p, and its nodes. */
export interface Magnetosphere {
  depths: number
  twists: number
  dMin: number
  dMax: number
  // per depth: the largest twist and its p
  ends: Float32Array
  // per node (depth by depth, twists within): p, C, then the modes, each MAGNETO_CELLS + 1 values of h over w
  nodes: Float32Array
}

const HEADER = 8
const PER_NODE = 2 + MAGNETO_MODES * (MAGNETO_CELLS + 1)

/** The table from its floats as build.mjs packs them; throws on a table of another shape. */
export function readMagnetosphere (floats: Float32Array): Magnetosphere {
  const depths = floats[1]
  const twists = floats[2]
  if (floats[0] !== 1 || floats[3] !== MAGNETO_CELLS || floats[4] !== MAGNETO_MODES || floats.length !== HEADER + 2 * depths + depths * twists * PER_NODE) {
    throw new Error('The magnetosphere\'s table is not of the shape this scene reads')
  }
  return {
    depths,
    twists,
    dMin: floats[5],
    dMax: floats[6],
    ends: floats.subarray(HEADER, HEADER + 2 * depths),
    nodes: floats.subarray(HEADER + 2 * depths)
  }
}

/** The table from the base64 of its floats (magnetosphere_table.ts). */
export function decodeMagnetosphere (text: string): Magnetosphere {
  const bytes = Uint8Array.from(atob(text), c => c.charCodeAt(0))
  return readMagnetosphere(new Float32Array(bytes.buffer, bytes.byteOffset, bytes.byteLength / 4))
}

/** One field: a star's depth and twist, its current, and its modes over w. Made once, filled in place. */
export interface MagnetoField {
  depth: number
  // the twist it holds (the asked one, or the star's largest past it) and the star's largest; 0 and 0 for the
  // untwisted dipole filled without a table
  twist: number
  largest: number
  p: number
  // I(psi) = current psi^(1 + 1/p)
  current: number
  // 1 for the untwisted dipole, which is read from its closed form, not from the modes; 0 for a twisted field
  dipole: number
  // 1 / F(r_s / R) of the dipole (dipoleRadial), its flux's scale
  dipoleScale: number
  // h_l over w, a mode after a mode, each its MAGNETO_CELLS + 1 nodes with one more before and after them that
  // stands for the parabola through the last three (3 y_0 - 3 y_1 + y_2), so a read of the cubic needs no test of
  // the ends and keeps its third order there
  h: Float64Array
}

// A mode's values in a field: its nodes and the two beyond them
const ROW = MAGNETO_CELLS + 3

export function createMagnetoField (): MagnetoField {
  return { depth: 0, twist: 0, largest: 0, p: 1, current: 0, dipole: 0, dipoleScale: 1, h: new Float64Array(MAGNETO_MODES * ROW) }
}

// Catmull-Rom's weights at t of the four nodes i - 1 .. i + 2 round an interval
const raw = new Float64Array(4)

// The weights of the cubic at `x` (in node units, 0 .. count - 1, count at least 4) on four nodes in a row,
// into w[0 .. 3], and the first of those nodes, which it returns. A node past an end stands for the parabola
// through the last three (3 y_0 - 3 y_1 + y_2), folded into their weights
function foldWeights (x: number, count: number, w: Float64Array) {
  const i = Math.min(Math.max(Math.floor(x), 0), count - 2)
  const t = Math.min(Math.max(x - i, 0), 1)
  const t2 = t * t
  const t3 = t2 * t
  raw[0] = -0.5 * t + t2 - 0.5 * t3
  raw[1] = 1 - 2.5 * t2 + 1.5 * t3
  raw[2] = 0.5 * t + 2 * t2 - 1.5 * t3
  raw[3] = -0.5 * t2 + 0.5 * t3
  const first = Math.min(Math.max(i - 1, 0), count - 4)
  w[0] = 0
  w[1] = 0
  w[2] = 0
  w[3] = 0
  for (let j = 0; j < 4; j++) {
    const node = i - 1 + j
    const weight = raw[j]
    if (node < 0) {
      // A node before the first stands only where the first is node 0. Its places are written as numbers:
      // -first is -0 there, an index the engine takes for no integer, so it threw the function's compiled
      // code away at each such read and boxed every number of the next calls till it compiled it again
      w[0] += 3 * weight
      w[1] -= 3 * weight
      w[2] += weight
    } else if (node > count - 1) {
      w[count - 1 - first] += 3 * weight
      w[count - 2 - first] -= 3 * weight
      w[count - 3 - first] += weight
    } else w[node - first] += weight
  }
  return first
}

const depthWeights = new Float64Array(4)
const twistWeights = new Float64Array(4)

/** The largest twist a star `depth` deep holds (r_s / R), by the table, radians. */
export function largestTwist (table: Magnetosphere, depth: number) {
  const x = (Math.min(Math.max(depth, table.dMin), table.dMax) - table.dMin) / (table.dMax - table.dMin) * (table.depths - 1)
  const first = foldWeights(x, table.depths, depthWeights)
  let largest = 0
  for (let a = 0; a < 4; a++) largest += depthWeights[a] * table.ends[2 * (first + a)]
  return largest
}

/**
 * Fills `field` with the field of a star `depth` deep (r_s / R, held to the table's depths) twisted by `twist`
 * radians, its most twisted line's twist pole to pole, held to the star's largest.
 */
export function fillTwisted (field: MagnetoField, table: Magnetosphere, depth: number, twist: number) {
  const d = Math.min(Math.max(depth, table.dMin), table.dMax)
  const x = (d - table.dMin) / (table.dMax - table.dMin) * (table.depths - 1)
  const firstDepth = foldWeights(x, table.depths, depthWeights)
  // The star's largest twist, as largestTwist reads it, from the depth's weights it shares: a number handed
  // back by a call is a box the engine makes for it, each frame the twist moves
  let largest = 0
  for (let a = 0; a < 4; a++) largest += depthWeights[a] * table.ends[2 * (firstDepth + a)]
  const held = Math.min(Math.max(twist, 0), largest)
  const sigma = largest > 0 ? 1 - Math.sqrt(Math.max(1 - held / largest, 0)) : 0
  const firstTwist = foldWeights(sigma * (table.twists - 1), table.twists, twistWeights)
  const h = field.h
  h.fill(0)
  let p = 0
  let C = 0
  for (let a = 0; a < 4; a++) {
    const wd = depthWeights[a]
    if (wd === 0) continue
    for (let b = 0; b < 4; b++) {
      const w = wd * twistWeights[b]
      if (w === 0) continue
      const at = ((firstDepth + a) * table.twists + firstTwist + b) * PER_NODE
      p += w * table.nodes[at]
      C += w * table.nodes[at + 1]
      for (let a = 0; a < MAGNETO_MODES; a++) {
        const from = at + 2 + a * (MAGNETO_CELLS + 1)
        const to = a * ROW + 1
        for (let m = 0; m <= MAGNETO_CELLS; m++) h[to + m] += w * table.nodes[from + m]
      }
    }
  }
  addEnds(h)
  field.depth = d
  field.twist = held
  field.largest = largest
  field.p = Math.min(Math.max(p, 0.05), 1)
  field.current = Math.sqrt(Math.max(C, 0) * field.p / (1 + field.p))
  field.dipole = 0
}

// Each mode's values beyond its first and last nodes: the parabola through the last three
function addEnds (h: Float64Array) {
  for (let a = 0; a < MAGNETO_MODES; a++) {
    const row = a * ROW
    h[row] = 3 * h[row + 1] - 3 * h[row + 2] + h[row + 3]
    const last = row + MAGNETO_CELLS + 1
    h[last + 1] = 3 * h[last] - 3 * h[last - 1] + h[last - 2]
  }
}

/** u at the table's coordinate w: u = w^3 (3 - 2 w). */
export function magnetoU (w: number) {
  return w * w * w * (3 - 2 * w)
}

/** w at u (0 <= u <= 1), by Newton's method from u's cube root, which lies at or above it. */
export function magnetoW (u: number) {
  const target = Math.min(Math.max(u, 0), 1)
  let w = Math.cbrt(target)
  for (let i = 0; i < 40 && w > 0; i++) {
    const step = (w * w * w * (3 - 2 * w) - target) / (w * w * (9 - 8 * w))
    w = Math.min(Math.max(w - step, 0), 1)
    if (Math.abs(step) < 1e-14) break
  }
  return w
}

/**
 * Fills `field` with the untwisted dipole of a star `depth` deep in its own gravity (Wasserman and Shapiro):
 * Psi = (1 - mu^2) u F(r_s / r) / F(r_s / R) (dipoleRadial), read from that closed form, which needs no table.
 */
export function fillDipole (field: MagnetoField, depth: number) {
  field.h.fill(0)
  field.depth = depth
  field.twist = 0
  field.largest = 0
  field.p = 1
  field.current = 0
  field.dipole = 1
  field.dipoleScale = 1 / dipoleRadial(depth)
}

// ---------------------------------------------------------------------------------------------------------
// The field at a place

// Legendre's P_l and P_l' at one mu, for the odd l, and the basis (1 - mu^2) P_l'
const legendreValue = new Float64Array(MAGNETO_MODES)
const legendreSlope = new Float64Array(MAGNETO_MODES)
const basis = new Float64Array(MAGNETO_MODES)
// l (l + 1) of each mode
const MODE_SQUARES = Float64Array.from({ length: MAGNETO_MODES }, (_, a) => (2 * a + 1) * (2 * a + 2))

// Bonnet's recurrence two degrees at a time, from the odd l - 2 and the even l - 1 to the even l - 1 + 2 .. : for
// each odd l = 2 a + 1 (a from 1), the factors of P_(l-1) = A mu P_(l-2) - B P_(l-3) and of P_l likewise
const STEP_EVEN = Float64Array.from({ length: MAGNETO_MODES }, (_, a) => (4 * a - 1) / (2 * a))
const BACK_EVEN = Float64Array.from({ length: MAGNETO_MODES }, (_, a) => (2 * a - 1) / (2 * a))
const STEP_ODD = Float64Array.from({ length: MAGNETO_MODES }, (_, a) => (4 * a + 1) / (2 * a + 1))
const BACK_ODD = Float64Array.from({ length: MAGNETO_MODES }, (_, a) => (2 * a) / (2 * a + 1))

// Where the field is read, mu and w: legendreAt and sumsAt take them from here. A number handed to a call the
// engine does not fold into its caller is a box it makes for the call, and these are called thousands of times
// a frame
const place = new Float64Array(2)
const MU = 0
const W = 1

function legendreAt () {
  const mu = place[MU]
  // P_l' = P_(l-2)' + (2 l - 1) P_(l-1)
  let odd = mu
  let even = 1
  let slope = 1
  legendreValue[0] = mu
  legendreSlope[0] = 1
  const s = 1 - mu * mu
  basis[0] = s
  for (let a = 1; a < MAGNETO_MODES; a++) {
    const nextEven = STEP_EVEN[a] * mu * odd - BACK_EVEN[a] * even
    const nextOdd = STEP_ODD[a] * mu * nextEven - BACK_ODD[a] * odd
    slope += (4 * a + 1) * nextEven
    even = nextEven
    odd = nextOdd
    legendreValue[a] = odd
    legendreSlope[a] = slope
    basis[a] = s * slope
  }
}

// The sums over the modes at w, at the mu legendreAt was last called for: S = sum h_l B_l, its slope in w, and
// T = sum h_l l (l + 1) P_l (for d_mu Psi = -u T). In a typed array: a number kept at a module's level is a box
// the engine makes anew at each write, and these are written thousands of times a frame
const sums = new Float64Array(3)
const S = 0
const SLOPE = 1
const T = 2

function sumsAt (field: MagnetoField) {
  if (field.dipole > 0) {
    // The untwisted dipole: h_1 = F(r_s / r) / F(r_s / R), its slope in w F'(x) r_s / R du / dw. F and F' are
    // written out here, as dipoleRadial has them, so no number is handed to a call: F = -3 L / x^3 with
    // L = ln(1 - x) + x + x^2 / 2, F' = -3 F / x + 3 / (x (1 - x)), and their series where x is small
    const w = Math.min(Math.max(place[W], 0), 1)
    const x = Math.min(field.depth * w * w * w * (3 - 2 * w), 0.999)
    let radial = 1 + 0.75 * x + 0.6 * x * x
    let slope = 0.75 + 1.2 * x
    if (x >= 0.001) {
      radial = -3 / (x * x * x) * (Math.log(1 - x) + x + 0.5 * x * x)
      slope = -3 * radial / x + 3 / (x * (1 - x))
    }
    sums[S] = radial * field.dipoleScale * basis[0]
    sums[SLOPE] = slope * field.depth * w * w * (9 - 8 * w) * field.dipoleScale * basis[0]
    sums[T] = radial * field.dipoleScale * 2 * legendreValue[0]
    return
  }
  const x = Math.min(Math.max(place[W], 0), 1) * MAGNETO_CELLS
  const i = Math.min(Math.floor(x), MAGNETO_CELLS - 1)
  const t = x - i
  const t2 = t * t
  const t3 = t2 * t
  // Catmull-Rom's weights of the nodes i - 1 .. i + 2, and of its slope in t
  const w0 = -0.5 * t + t2 - 0.5 * t3
  const w1 = 1 - 2.5 * t2 + 1.5 * t3
  const w2 = 0.5 * t + 2 * t2 - 1.5 * t3
  const w3 = -0.5 * t2 + 0.5 * t3
  const d0 = -0.5 + 2 * t - 1.5 * t2
  const d1 = -5 * t + 4.5 * t2
  const d2 = 0.5 + 4 * t - 4.5 * t2
  const d3 = -t + 1.5 * t2
  const h = field.h
  let s = 0
  let slope = 0
  let sum = 0
  for (let a = 0; a < MAGNETO_MODES; a++) {
    // node i - 1 stands at i in a mode's row, which starts with the value before node 0
    const row = a * ROW + i
    const y0 = h[row]
    const y1 = h[row + 1]
    const y2 = h[row + 2]
    const y3 = h[row + 3]
    const value = w0 * y0 + w1 * y1 + w2 * y2 + w3 * y3
    s += value * basis[a]
    slope += (d0 * y0 + d1 * y1 + d2 * y2 + d3 * y3) * basis[a]
    sum += value * MODE_SQUARES[a] * legendreValue[a]
  }
  sums[S] = s
  sums[SLOPE] = slope * MAGNETO_CELLS
  sums[T] = sum
}

/**
 * The flux at (u, mu) and its slopes d_u Psi and d_mu Psi, into `out[0..2]`: Psi = u S(w), d_u Psi = S + u S' /
 * (du / dw), d_mu Psi = -u sum h_l l (l + 1) P_l(mu).
 */
export function fluxAt (field: MagnetoField, u: number, mu: number, out: Float64Array) {
  place[MU] = mu
  legendreAt()
  const w = magnetoW(u)
  place[W] = w
  sumsAt(field)
  out[0] = u * sums[S]
  // u / (du / dw) = w (3 - 2 w) / (9 - 8 w), which stays finite where both go to 0
  out[1] = sums[S] + w * (3 - 2 * w) / (9 - 8 * w) * sums[SLOPE]
  out[2] = -u * sums[T]
  return out
}

// ---------------------------------------------------------------------------------------------------------
// The field at the surface, which the caps' heat goes by

// The flux's slope in u at the surface from a field's modes, chi_l = u h_l: Lagrange's polynomial in u through
// the table's last SURFACE_NODES nodes of w, d chi_l / du = sum_j SURFACE_SLOPE[j] h_l(w_j), w_j = 1 - j /
// MAGNETO_CELLS. The cubic in w the loops are read by (sumsAt) bends with u(w), whose curve is strongest at the
// surface (d^2 u / dw^2 = -6): its slope there is some 0.6% off the solver's, this one within 3e-5 of it
const SURFACE_NODES = 5
const SURFACE_SLOPE = surfaceSlopeWeights()

function surfaceSlopeWeights () {
  const us = Float64Array.from({ length: SURFACE_NODES }, (_, j) => magnetoU((MAGNETO_CELLS - j) / MAGNETO_CELLS))
  return Float64Array.from(us, (at, j) => {
    // The slope at u = 1 of node j's polynomial of Lagrange's basis, times its u
    let slope = 0
    for (let i = 0; i < SURFACE_NODES; i++) {
      if (i === j) continue
      let term = 1 / (at - us[i])
      for (let k = 0; k < SURFACE_NODES; k++) if (k !== j && k !== i) term *= (1 - us[k]) / (at - us[k])
      slope += term
    }
    return slope * at
  })
}

// A field's modes at the surface: its flux's, h_l(1), and the flux's slope in u
const surfaceFlux = new Float64Array(MAGNETO_MODES)
const surfaceSlope = new Float64Array(MAGNETO_MODES)

/**
 * Fills `leans` (StarLean's table) with how far the field of `field` leans from the normal at the star's
 * surface, at LEAN_CELLS + 1 cosines c from the magnetic north pole, 0 to 1, each cell its lean at its start
 * and the step to its end: the lean over the flat dipole's, squared, L = (tan Theta / (tan theta / 2))^2 =
 * 4 c^2 (B_theta^2 + B_phi^2) / ((1 - c^2) B_r^2), which the heat goes by (surfaceHeat). At u = 1, with
 * Psi = (1 - c^2) Q(c), Q = sum h_l P_l', d_u Psi = (1 - c^2) Q_s, Q_s = sum s_l P_l', and B_r = c R(c), R =
 * sum h_l l (l + 1) P_l / c: L = 4 (alpha^2 Q_s^2 + I_0^2 (1 - c^2)^(2/p) Q^(2 + 2/p) / alpha^2) / R^2, I(psi)
 * = I_0 psi^(1 + 1/p). The untwisted dipole's is dipoleLean squared everywhere, from its closed form.
 */
export function fillSurfaceLean (field: MagnetoField, leans: Float64Array) {
  if (field.dipole > 0) {
    const lean = dipoleLean(field.depth)
    for (let k = 0; k < LEAN_CELLS; k++) {
      leans[2 * k] = lean * lean
      leans[2 * k + 1] = 0
    }
    return leans
  }
  const h = field.h
  for (let a = 0; a < MAGNETO_MODES; a++) {
    const surface = a * ROW + 1 + MAGNETO_CELLS
    surfaceFlux[a] = h[surface]
    let slope = 0
    for (let j = 0; j < SURFACE_NODES; j++) slope += SURFACE_SLOPE[j] * h[surface - j]
    surfaceSlope[a] = slope
  }
  const alpha2 = 1 - field.depth
  const round = field.current * field.current / alpha2
  const narrows = 2 / field.p
  const swells = 2 + 2 / field.p
  let before = 0
  for (let k = 0; k <= LEAN_CELLS; k++) {
    const c = k / LEAN_CELLS
    place[MU] = c
    legendreAt()
    let q = 0
    let qs = 0
    let r = 0
    for (let a = 0; a < MAGNETO_MODES; a++) {
      q += surfaceFlux[a] * legendreSlope[a]
      qs += surfaceSlope[a] * legendreSlope[a]
      // B_r / c: P_l / c, and on the magnetic equator, where both go to 0 (odd l), P_l'(0)
      r += surfaceFlux[a] * MODE_SQUARES[a] * (k > 0 ? legendreValue[a] / c : legendreSlope[a])
    }
    const lean = 4 * (alpha2 * qs * qs + round * Math.pow(Math.max(1 - c * c, 0), narrows) * Math.pow(Math.max(q, 0), swells)) / (r * r)
    if (k > 0) {
      leans[2 * k - 2] = before
      leans[2 * k - 1] = lean - before
    }
    before = lean
  }
  return leans
}

// The star's own field, filled, read for its surface and done with within one call of updateStarLean
const surfaceField = createMagnetoField()

/**
 * Brings the table of the field's lean at a star's surface (StarLean) to the star's depth (r_s / R) and twist
 * (radians, held to the most the star holds): from the twisted field of its magnetosphere's table once that is
 * handed over, and the untwisted dipole's before it comes and at twist 0. Fills only when one of them changes,
 * and says whether it did.
 */
export function updateStarLean (lean: StarLean, table: Magnetosphere | null, depth: number, twist: number) {
  const tabled = table !== null && twist > 0 ? 1 : 0
  const held = tabled > 0 ? twist : 0
  if (depth === lean.depth && held === lean.twist && tabled === lean.tabled) return false
  if (table !== null && tabled > 0) fillTwisted(surfaceField, table, depth, held)
  else fillDipole(surfaceField, depth)
  fillSurfaceLean(surfaceField, lean.table)
  lean.depth = depth
  lean.twist = held
  lean.tabled = tabled
  lean.version++
  return true
}

// ---------------------------------------------------------------------------------------------------------
// A loop of the field

/** A loop traced through a field: at each of its points, its colatitude, distance (star radii), turn round the
 * axis from its middle (radians) and the log of its field over the pole's, times the climb of light from it. */
export interface LoopTrace {
  theta: Float64Array
  // the colatitude's cosine and sine
  cos: Float64Array
  sin: Float64Array
  r: Float64Array
  phi: Float64Array
  field: Float64Array
  // the turn of its south foot from its north, radians
  twist: number
}

export function createLoopTrace (points: number): LoopTrace {
  return { theta: new Float64Array(points), cos: new Float64Array(points), sin: new Float64Array(points), r: new Float64Array(points), phi: new Float64Array(points), field: new Float64Array(points), twist: 0 }
}


/**
 * Traces into `trace` the loop of `field` that crosses the magnetic equator `reach` star radii out, at its
 * points evenly in colatitude from its north foot, where it leaves the surface, to its south foot: its distance,
 * its turn round the axis (centred on its middle, so its feet are turned -twist / 2 and twist / 2) and its field.
 */
export function traceLoop (field: MagnetoField, reach: number, trace: LoopTrace) {
  const points = trace.theta.length
  const half = points >> 1
  // the line's flux, where it crosses the equator
  place[MU] = 0
  legendreAt()
  const uEquator = 1 / Math.max(reach, 1.000001)
  const wEquator = magnetoW(uEquator)
  place[W] = wEquator
  sumsAt(field)
  const psi = uEquator * sums[S]
  // its north foot: Psi(1, mu) = psi, Psi falling from the equator to 0 at the pole, by Newton's method in mu
  // (d_mu Psi = -T at the surface) from the flat dipole's foot, kept inside the bracket
  let lo = 0
  let hi = 1
  let mu = Math.sqrt(1 - uEquator)
  for (let i = 0; i < 60; i++) {
    place[MU] = mu
    legendreAt()
    place[W] = 1
    sumsAt(field)
    const gap = sums[S] - psi
    if (gap > 0) lo = mu
    else hi = mu
    let next = sums[T] > 0 ? mu + gap / sums[T] : 0.5 * (lo + hi)
    if (!(next > lo && next < hi)) next = 0.5 * (lo + hi)
    if (Math.abs(next - mu) < 1e-13) {
      mu = next
      break
    }
    mu = next
  }
  const foot = Math.acos(mu)
  // the line's current, I(psi), and what turns its field into the share of the pole's times light's climb
  const current = field.current > 0 ? field.current * Math.pow(Math.max(psi, 0), 1 + 1 / field.p) : 0
  const climb = 1 / (POLE_FIELD * Math.sqrt(1 - field.depth))
  const span = Math.PI - 2 * foot
  // The north half, then the middle on the equator (k = half), half a step past the north half's last point
  // when the points are even. At each: where the line stands, by Newton's method in w from the line through
  // the last two points' w, kept inside the bracket where Psi - psi changes sign; then the field there, and the
  // rate the line turns round the axis, dphi / dtheta = I(psi) / (alpha^2 sin(theta) u^2 d_u Psi), summed by the
  // trapezoid in theta from the foot. Written out here, in one function: a number handed to or returned by a
  // call the engine does not fold in is a box it makes each time
  let w = 1
  let before = 1
  let turned = 0
  let lastRate = 0
  let middle = 0
  for (let k = 0; k <= half; k++) {
    const equator = k === half
    const theta = equator ? Math.PI / 2 : foot + span * k / (points - 1)
    const mu = equator ? 0 : Math.cos(theta)
    place[MU] = mu
    legendreAt()
    if (k === 0 || equator) {
      before = w
      w = equator ? wEquator : 1
      place[W] = w
      sumsAt(field)
    } else {
      const guess = k > 1 ? 2 * w - before : w
      before = w
      let low = 0
      let high = 1
      w = Math.min(Math.max(guess, 1e-3), 1)
      for (let i = 0; i < 60; i++) {
        place[W] = w
        sumsAt(field)
        const u = w * w * w * (3 - 2 * w)
        const gap = u * sums[S] - psi
        if (gap > 0) high = w
        else low = w
        const slope = w * w * (9 - 8 * w) * sums[S] + u * sums[SLOPE]
        let next = slope > 0 ? w - gap / slope : 0.5 * (low + high)
        if (!(next > low && next < high)) next = 0.5 * (low + high)
        // Newton's step from within a millionth leaves w within some 1e-12 of the line, far below a pixel; the
        // sums stay those a millionth away, which moves the field and the turn read from them by as little
        const close = Math.abs(next - w) < 1e-6
        w = next
        if (close) break
        if (i === 59) {
          place[W] = w
          sumsAt(field)
        }
      }
    }
    // The field a static observer measures there over the pole's, times light's climb: a photon of the surface
    // is alpha(r) / alpha(R) as energetic here, so the field it resonates with is that much less
    const u = w * w * w * (3 - 2 * w)
    const alpha2 = 1 - field.depth * u
    const alpha = Math.sqrt(alpha2)
    const sine = Math.sqrt(Math.max(1 - mu * mu, 1e-30))
    const du = sums[S] + w * (3 - 2 * w) / (9 - 8 * w) * sums[SLOPE]
    const rate = current / (alpha2 * sine * u * u * du)
    const radial = u * u * u * sums[T]
    const meridian = alpha * u * u * u * du / sine
    const round = u * current / (alpha * sine)
    const strength = Math.log(Math.sqrt(radial * radial + meridian * meridian + round * round) * alpha * climb)
    if (equator) {
      middle = turned + 0.5 * (rate + lastRate) * (Math.PI / 2 - trace.theta[half - 1])
      if (points % 2 === 1) trace.field[half] = strength
      break
    }
    if (k > 0) turned += 0.5 * (rate + lastRate) * span / (points - 1)
    lastRate = rate
    trace.theta[k] = theta
    trace.cos[k] = mu
    trace.sin[k] = sine
    trace.r[k] = 1 / u
    trace.phi[k] = turned
    trace.field[k] = strength
  }
  for (let k = 0; k < half; k++) {
    trace.phi[k] -= middle
    const south = points - 1 - k
    trace.theta[south] = Math.PI - trace.theta[k]
    trace.cos[south] = -trace.cos[k]
    trace.sin[south] = trace.sin[k]
    trace.r[south] = trace.r[k]
    trace.phi[south] = -trace.phi[k]
    trace.field[south] = trace.field[k]
  }
  if (points % 2 === 1) {
    trace.theta[half] = Math.PI / 2
    trace.cos[half] = 0
    trace.sin[half] = 1
    trace.r[half] = 1 / uEquator
    trace.phi[half] = 0
  }
  trace.twist = 2 * middle
  return trace
}

/**
 * The share of its light a point of a twisted loop sends: a bell in the logarithm of its field over the field
 * that resonates with the surface's light there, whole where they are equal and a tenth where they are 8.6
 * times apart. `strength` is the log of the field over the pole's times light's climb from there (traceLoop),
 * `resonance` the field at the pole over the field that resonates with the surface's light there
 * (resonantField). 1 for `resonance` 0, a line that is no loop's light. The GLSL twin is loopLight
 * (marks_program.ts).
 */
export function loopLight (strength: number, resonance: number) {
  if (!(resonance > 0)) return 1
  const off = Math.log(resonance) + strength
  return Math.exp(-0.5 * off * off)
}
