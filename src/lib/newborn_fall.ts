// The newborn's past where every newborn falls from rest toward one hole that does not spin: Base Speed 0 at
// Inertia 1, the flight's matter alone, no Expansion, no second hole, no Orbital Force (E13,
// docs/physics_plan/e_matter.md; docs/scene.md, "The field is born as the stream"). There the past is SETTLE_FALLS falls
// from the field's farthest place, which past Pull Falloff 4 runs for days to years on the card. Each newborn
// is carried through it here instead, event by event, by the law the step follows, and goes up where its
// fall puts it, with its fall's speed: so the card runs no step of it, and the field shows at once.
//
// The law: along the line from the hole a body falls from rest at r0 by Newton's pull falling by Pull
// Falloff's power n (pullAt in step_laws.ts), v^2 = 2 (psi(r0) - psi(r)) by its own clock, psi = -k r^(1 - n) /
// (n - 1) (k ln r at n = 1); relativity's term is nothing for a body with no angular momentum (wellPull).
// Its own clock runs at the pace Far Clock gives it against the far camera's (ownClock: (1 - r_s / r) /
// sqrt(1 - r_s / r + u^2) for a body moving along the radius at u light's speeds), so the far camera's time from
// r0 to r is the one-dimensional integral of dr / (v pace). The step takes the same law in pieces; this takes
// it whole, from tables of that integral laid once a past over the heights falls begin from.
//
// A fall's events are the step's: a horizon takes what reaches the capture radius, and the step makes it anew
// at the far end, at rest, outside the horizon's sphere, with a look of its own, at the end of the step it was
// taken in (rebirth in step_birth.ts); what crosses the camera's plane, or the far end going away, toward a
// hole beyond them, leaves the field at the end of the step it crossed in. Beyond Gravity Reach a body at rest
// stays at rest. The step's chances are the card's own and these are drawn here from the particle's number
// and the scene's seed: the same laws, other draws.
//
// Checked (scripts/laws/birth.mjs): the field placed so against the whole past on a model of the step in Node,
// at Pull Falloff 2 and 4, within the counts' own noise; each fall, in doubles, against a direct quadrature of
// its time, within 1e-10 of the whole fall's, at its fall's speed within 1e-9.
import { SHADOW_RADII } from './units'
import { SETTLE_SCALE, edgePull, fieldLight, type PaletteSampler, type ParticleField, type SpawnSettings, type StepSettings } from './particle_simulation'
import { FIELD_PALETTE, RESPAWN_TRIES } from './step_birth'
import { COLOR_KEPT } from './step_record'

// The cells each node's two tables are laid on: the fall's far half in sigma = sqrt(1 - r / r0), its near half
// in mu, the log of the way from the horizon's radius. Precision sets them, with the nodes below: a fall's time
// is read within some 1e-11 of itself, which scripts/laws/birth.mjs holds within 1e-10
const CELLS = 1024
const SIGMA_HALF = Math.SQRT1_2
// The heights falls begin from are cut into pieces of at most this ratio of their ends, each with NODES
// nodes (Chebyshev's, of the second kind), across which a fall's tables are interpolated: narrower where the
// pull falls steeper, since the speed's share of light's, which Far Clock reads, goes as the height to
// (1 - n) / 2. So a fall's time is read within some 1e-11 of itself; three nodes for a sliver of heights,
// as the corner of Size 44 and Depth 0 has, read it within 1e-9 (scripts/laws/birth.mjs)
const PIECE_RATIO = 1.25
const NODES = 9
// The most events a newborn's past may hold here: a horizon's take or a way out, each followed by a birth
// at the far end. Past this many (a hole near the far end of a long field, whose births fall in many times
// over the fall from the camera's end) the past stays the card's whole
export const FALL_EVENTS_MOST = 64
// The least share of a fall from rest to the middle that the fall to the capture radius takes, for a fall
// that begins NEAREST_CAPTURES capture radii out or farther: the fall to 1 / 2.5 of its height, 0.775 of
// the whole under a pull that does not fall off (Pull Falloff 0) and more the steeper it falls
const CAPTURE_SHARE = 0.75
// Lanczos's coefficients (g 7, nine terms) for the log of the gamma function, within 1e-15 of it
const LANCZOS = [
  0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905,
  -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7
]
// Gauss-Legendre's four points and weights on [-1, 1], a cell's integral
const GAUSS_AT = [-0.8611363115940526, -0.3399810435848563, 0.3399810435848563, 0.8611363115940526]
const GAUSS_WEIGHT = [0.3478548451374538, 0.6521451548625461, 0.6521451548625461, 0.3478548451374538]
// The nearest a fall may begin to the hole, in capture radii: the near half of its table runs from the capture
// radius to half its height
const NEAREST_CAPTURES = 2.5

// The past's numbers, in place: a number handed to a function or returned by one that the engine does not
// fold into its caller is a box made at each call (the friction log, "Main-thread arithmetic that allocates
// nothing in the source and still fills the heap")
const fall = new Float64Array(17)
// The law's: the pull's constant k (the pull is k r^-n), its power n, the radius whose lapse is 0 (the mass's
// Schwarzschild radius), the capture radius, Gravity Reach, the speed of light, Far Clock
const K = 0
const N = 1
const HORIZON = 2
const CAPTURE = 3
const REACH = 4
const LIGHT = 5
const CLOCK = 6
// The field's: the hole's place, the far end, the birth disc's radius, Speed Variance, the past's frames
const HOLE_X = 7
const HOLE_Y = 8
const HOLE_Z = 9
const FAR = 10
const DISC = 11
const VARIANCE = 12
const PAST = 13
// What a lookup leaves: a time, a radius
const TIME = 14
const RADIUS = 15
const SPEED = 16

// The tables: for each node a height a fall begins from, and four rows of CELLS + 1, the far half's time from
// the start over the Newtonian scale and its slope, the near half's time left to the capture radius and its
// slope; grown when a past needs more nodes, then kept
let nodeHeights = new Float64Array(0)
let tables = new Float64Array(0)
const ROW = CELLS + 1
const NODE = 4 * ROW
// The pieces: the first node of each and how many it has, and their ends
let pieceFirst = new Int32Array(0)
let pieceNodes = new Int32Array(0)
let pieceTop = new Float64Array(0)
let pieces = 0
// A fall's barycentric weights over its piece's nodes, and which piece
const weights = new Float64Array(NODES)
let weighed = 0
// A newborn's chances, a word of its own
const word = new Uint32Array(1)
// How many times the fall's tables have been laid (prepareFall): a placing carried over several frames lays
// them again where another scene has laid its own in between
let laid = 0
/** Which laying of the fall's tables the module holds, a count that only grows. */
export const fallLaid = () => laid

/**
 * Whether the past at these numbers is one the fall carries: every newborn of the flight falling from rest
 * toward one hole that pulls and does not spin (matter in orbit and on the sheet has a past of its own, orbit_age.ts), with a past of `steps` steps of SETTLE_SCALE frames that
 * holds no more than FALL_EVENTS_MOST events a newborn. `spawn` is the birth's (its disc's radius).
 */
export function fallCarries (step: StepSettings, spawn: SpawnSettings, steps: number) {
  if (!(steps > 0)) return false
  const unit = step.holeDepth / step.focal
  const placed = Number.isFinite(step.holeWorldX) && Number.isFinite(step.holeWorldY) && Number.isFinite(step.holeWorldZ)
  if (!(step.holeRadius > 0) || !placed || !(unit > 0) || !(step.farZ > 0)) return false
  if (!(step.gravityStrength > 0) || step.speed !== 0 || !(step.inertia >= 1) || step.expansion !== 0) return false
  if (step.companionRadius > 0 || step.orbitalStrength !== 0) return false
  if (step.shape.held > 0) return false
  if (step.spinRight !== 0 || step.spinUp !== 0 || step.spinToward !== 0) return false
  // A hole in front of the camera's plane: no fall toward it crosses that plane
  if (!(step.holeWorldZ > 0)) return false
  const capture = step.captureRadius * unit
  const reach = step.gravityReach * unit
  // The near half of a fall's table runs on the log of the way from the radius whose lapse is 0 to the
  // capture radius: with no capture outside that radius (Event Horizon 0) a fall has no end to run to
  const heavy = step.holeRadius * unit * step.holeMass
  if (!(capture > heavy / SHADOW_RADII * (1 + 1e-6))) return false
  const holeAside = Math.sqrt(step.holeWorldX * step.holeWorldX + step.holeWorldY * step.holeWorldY)
  const deep = step.farZ - step.holeWorldZ
  const nearest = Math.sqrt(Math.max(holeAside - spawn.radius, 0) ** 2 + deep * deep)
  if (!(nearest > NEAREST_CAPTURES * capture) || !(reach > NEAREST_CAPTURES * capture)) return false
  // A hole beyond the far end makes its births leave in their first step, whose past is a birth's however long
  if (deep < 0) return true
  // The births nearest the hole fall in the soonest. A fall from rest at d to the middle takes, by its own
  // clock, fallShare(n) d^((n + 1) / 2) / sqrt(2 k) frames, the pull being k r^-n, and to the capture radius no
  // less than CAPTURE_SHARE of that; the far camera's clock, which Far Clock slows near the hole, takes no
  // less. So a newborn's past holds at most that many such falls, a first fall of its own and its birth as the
  // past ends besides
  const n = step.gravityFalloff
  const k = edgePull(step) * unit / step.holeMass * Math.pow(heavy, n)
  const shortest = CAPTURE_SHARE * fallShare(n) * Math.pow(Math.min(nearest, reach), (n + 1) / 2) / Math.sqrt(2 * k)
  return 2 + steps * SETTLE_SCALE / shortest <= FALL_EVENTS_MOST
}

// The log of the gamma function, for x of 1/2 and above (Lanczos)
function lnGamma (x: number) {
  const y = x - 1
  let sum = LANCZOS[0]
  for (let i = 1; i < LANCZOS.length; i++) sum += LANCZOS[i] / (y + i)
  const t = y + 7.5
  return 0.5 * Math.log(2 * Math.PI) + (y + 0.5) * Math.log(t) - t + Math.log(sum)
}

// The time a fall from rest to the middle takes under a pull k r^-n, in d^((n + 1) / 2) / sqrt(2 k): the
// integral of dx / sqrt((x^(1 - n) - 1) / (n - 1)) over x from 0 to 1, which y = x^|n - 1| turns into
// Euler's beta function, B(1/2 + 1 / (n - 1), 1/2) / sqrt(n - 1) above n = 1 and B(1 / (1 - n), 1/2) /
// sqrt(1 - n) below it; pi / 2 at Newton's 2, sqrt(pi) at 1, 2 at 0, and 0.85 at 12, where settleSteps,
// which reckons a fall by Newton's law under the pull where it begins, takes 1.9 times as long
function fallShare (n: number) {
  if (Math.abs(n - 1) < 1e-9) return Math.sqrt(Math.PI)
  const a = n > 1 ? 0.5 + 1 / (n - 1) : 1 / (1 - n)
  return Math.exp(lnGamma(a) + lnGamma(0.5) - lnGamma(a + 0.5)) / Math.sqrt(Math.abs(n - 1))
}

// (x^(1 - n) - 1) / (n - 1) of x = r / r0, from its log, -ln x at n = 1: the potential's fall from r0 to r over
// k r0^(1 - n), so v^2 = 2 k r0^(1 - n) times this. fall[TIME] gets it
function shapeOf (lnx: number) {
  const n = fall[N]
  fall[TIME] = n === 1 ? -lnx : Math.expm1((1 - n) * lnx) / (n - 1)
}

// The speed of the fall from rest at r0 where it stands at x = r / r0, given ln x, into fall[SPEED]
function speedAt (r0: number, lnx: number) {
  shapeOf(lnx)
  fall[SPEED] = Math.sqrt(2 * fall[K] * Math.pow(r0, 1 - fall[N]) * Math.max(fall[TIME], 0))
}

// The pace of a body's own clock at r moving along the radius at v against the far camera's (ownClock in
// step_laws.ts, Far Clock's share of it), into fall[TIME]
function paceAt (r: number, v: number) {
  const clock = fall[CLOCK]
  if (!(clock > 0)) {
    fall[TIME] = 1
    return
  }
  const lapse = Math.max(1 - fall[HORIZON] / Math.max(r, 1e-6), 0)
  const light = fall[LIGHT]
  const u = light > 0 ? v / light : 0
  fall[TIME] = 1 + (lapse / Math.sqrt(Math.max(lapse + u * u, 1e-6)) - 1) * clock
}

// The far camera's time a sigma of the far half takes, dt / dsigma at sigma, r = r0 (1 - sigma^2), into fall[TIME]
function farRate (r0: number, sigma: number) {
  if (sigma === 0) {
    paceAt(r0, 0)
    fall[TIME] = 2 * r0 / (Math.sqrt(2 * fall[K] * Math.pow(r0, 1 - fall[N])) * fall[TIME])
    return
  }
  speedAt(r0, Math.log1p(-sigma * sigma))
  const v = fall[SPEED]
  paceAt(r0 * (1 - sigma * sigma), v)
  fall[TIME] = 2 * r0 * sigma / (v * fall[TIME])
}

// The near half's radius at mu: r = h + (c - h) q^mu, q = (r0 / 2 - h) / (c - h), h the lapse's radius and c
// the capture radius, so a cell is a share of the way's log however near the horizon; into fall[RADIUS]
function nearRadius (r0: number, mu: number) {
  const h = fall[HORIZON]
  const c = fall[CAPTURE]
  fall[RADIUS] = h + (c - h) * Math.pow((r0 / 2 - h) / (c - h), mu)
}

// The far camera's time a mu of the near half takes, dt / dmu, into fall[TIME]
function nearRate (r0: number, mu: number) {
  const h = fall[HORIZON]
  const span = Math.log((r0 / 2 - h) / (fall[CAPTURE] - h))
  nearRadius(r0, mu)
  const r = fall[RADIUS]
  speedAt(r0, Math.log(r / r0))
  const v = fall[SPEED]
  paceAt(r, v)
  fall[TIME] = (r - h) * span / (v * fall[TIME])
}

// The Newtonian scale of the fall from rest at r0, r0^((n + 1) / 2) / sqrt(k): the far half's table is over it
function scaleOf (r0: number) {
  return Math.pow(r0, (fall[N] + 1) / 2) / Math.sqrt(fall[K])
}

// Lays node j's tables for a fall from rest at r0: each cell's integral by Gauss-Legendre, summed with Kahan's
// carry, and the slope at each edge
function layNode (j: number, r0: number) {
  nodeHeights[j] = r0
  const base = j * NODE
  const scale = scaleOf(r0)
  const far = SIGMA_HALF / CELLS
  let sum = 0
  let carry = 0
  farRate(r0, 0)
  tables[base] = 0
  tables[base + ROW] = fall[TIME] / scale
  for (let i = 0; i < CELLS; i++) {
    let cell = 0
    for (let g = 0; g < 4; g++) {
      farRate(r0, (i + 0.5 + 0.5 * GAUSS_AT[g]) * far)
      cell += GAUSS_WEIGHT[g] * fall[TIME]
    }
    const y = cell * 0.5 * far / scale - carry
    const t = sum + y
    carry = (t - sum) - y
    sum = t
    tables[base + i + 1] = sum
    farRate(r0, (i + 1) * far)
    tables[base + ROW + i + 1] = fall[TIME] / scale
  }
  const near = 1 / CELLS
  sum = 0
  carry = 0
  nearRate(r0, 0)
  tables[base + 2 * ROW] = 0
  tables[base + 3 * ROW] = fall[TIME]
  for (let i = 0; i < CELLS; i++) {
    let cell = 0
    for (let g = 0; g < 4; g++) {
      nearRate(r0, (i + 0.5 + 0.5 * GAUSS_AT[g]) * near)
      cell += GAUSS_WEIGHT[g] * fall[TIME]
    }
    const y = cell * 0.5 * near - carry
    const t = sum + y
    carry = (t - sum) - y
    sum = t
    tables[base + 2 * ROW + i + 1] = sum
    nearRate(r0, (i + 1) * near)
    tables[base + 3 * ROW + i + 1] = fall[TIME]
  }
}

// Lays the tables over the heights [low, high], in pieces
function layTables (low: number, high: number) {
  const wide = high > low * (1 + 1e-12)
  const widest = Math.log(PIECE_RATIO) / Math.max(1, (fall[N] - 1) / 2)
  const count = wide ? Math.max(1, Math.ceil(Math.log(high / low) / widest)) : 1
  const ratio = Math.pow(high / low, 1 / count)
  const each = wide ? NODES : 1
  const total = count * each
  if (nodeHeights.length < total) {
    nodeHeights = new Float64Array(total)
    tables = new Float64Array(total * NODE)
  }
  if (pieceFirst.length < count) {
    pieceFirst = new Int32Array(count)
    pieceNodes = new Int32Array(count)
    pieceTop = new Float64Array(count)
  }
  pieces = count
  for (let p = 0; p < count; p++) {
    const a = low * Math.pow(ratio, p)
    const b = p === count - 1 ? high : low * Math.pow(ratio, p + 1)
    pieceFirst[p] = p * each
    pieceNodes[p] = each
    pieceTop[p] = b
    for (let j = 0; j < each; j++) {
      layNode(p * each + j, each === 1 ? a : 0.5 * (a + b) + 0.5 * (b - a) * Math.cos(Math.PI * j / (each - 1)))
    }
  }
}

// Weighs the nodes of the piece that holds r0 for the fall from rest there (barycentric, of Chebyshev's nodes
// of the second kind): `weights` and `weighed`, the piece
function weigh (r0: number) {
  let p = 0
  while (p < pieces - 1 && r0 > pieceTop[p]) p++
  weighed = p
  const first = pieceFirst[p]
  const count = pieceNodes[p]
  if (count === 1) {
    weights[0] = 1
    return
  }
  let total = 0
  for (let j = 0; j < count; j++) {
    const apart = r0 - nodeHeights[first + j]
    if (apart === 0) {
      for (let i = 0; i < count; i++) weights[i] = i === j ? 1 : 0
      return
    }
    const w = (j % 2 === 0 ? 1 : -1) * (j === 0 || j === count - 1 ? 0.5 : 1) / apart
    weights[j] = w
    total += w
  }
  for (let j = 0; j < count; j++) weights[j] /= total
}

// The weighed fall's value of row `row` (0 the far half, 2 the near half) at cell `i` and its share `u`, a
// cubic of Hermite's through the cell's ends and slopes, with the cell `width`; into fall[TIME]
function rowAt (row: number, i: number, u: number, width: number) {
  const first = pieceFirst[weighed]
  const count = pieceNodes[weighed]
  const u2 = u * u
  const u3 = u2 * u
  const a = 2 * u3 - 3 * u2 + 1
  const b = (u3 - 2 * u2 + u) * width
  const c = -2 * u3 + 3 * u2
  const d = (u3 - u2) * width
  let value = 0
  for (let j = 0; j < count; j++) {
    const at = (first + j) * NODE + row * ROW + i
    value += weights[j] * (a * tables[at] + b * tables[at + ROW] + c * tables[at + 1] + d * tables[at + ROW + 1])
  }
  fall[TIME] = value
}

// The slope of rowAt's cubic over the cell's share `u`, d/du, into fall[TIME]: what Newton's steps on the
// cubic's root follow
function rowSlope (row: number, i: number, u: number, width: number) {
  const first = pieceFirst[weighed]
  const count = pieceNodes[weighed]
  const u2 = u * u
  const a = 6 * u2 - 6 * u
  const b = (3 * u2 - 4 * u + 1) * width
  const c = -a
  const d = (3 * u2 - 2 * u) * width
  let value = 0
  for (let j = 0; j < count; j++) {
    const at = (first + j) * NODE + row * ROW + i
    value += weights[j] * (a * tables[at] + b * tables[at + ROW] + c * tables[at + 1] + d * tables[at + ROW + 1])
  }
  fall[TIME] = value
}

// The weighed fall's value of row `row` at the edge of cell `i`, into fall[TIME]
function rowEdge (row: number, i: number) {
  const first = pieceFirst[weighed]
  const count = pieceNodes[weighed]
  let value = 0
  for (let j = 0; j < count; j++) value += weights[j] * tables[(first + j) * NODE + row * ROW + i]
  fall[TIME] = value
}

// The time from the start of the weighed fall from rest at r0 to sigma, into fall[TIME]
function farTime (r0: number, sigma: number) {
  const width = SIGMA_HALF / CELLS
  const x = Math.min(Math.max(sigma, 0) / width, CELLS - 1e-9)
  const i = Math.floor(x)
  rowAt(0, i, x - i, width)
  fall[TIME] *= scaleOf(r0)
}

// The time left from mu of the near half to the capture radius on the weighed fall, into fall[TIME]
function nearTime (mu: number) {
  const width = 1 / CELLS
  const x = Math.min(Math.max(mu, 0) / width, CELLS - 1e-9)
  const i = Math.floor(x)
  rowAt(2, i, x - i, width)
}

// The time the weighed fall from rest at r0 takes from r to the capture radius, read without a difference of
// two times where it is short; into fall[TIME]
function timeLeft (r0: number, r: number) {
  if (r < r0 / 2) {
    const h = fall[HORIZON]
    nearTime(Math.log((r - h) / (fall[CAPTURE] - h)) / Math.log((r0 / 2 - h) / (fall[CAPTURE] - h)))
    return
  }
  farTime(r0, Math.sqrt(Math.max(1 - r / r0, 0)))
  const at = fall[TIME]
  farTime(r0, SIGMA_HALF)
  const half = fall[TIME]
  nearTime(1)
  fall[TIME] += half - at
}

// The time the weighed fall from rest at r0 takes from its start to r, into fall[TIME]
function timeFrom (r0: number, r: number) {
  if (r >= r0 / 2) {
    farTime(r0, Math.sqrt(Math.max(1 - r / r0, 0)))
    return
  }
  timeLeft(r0, r)
  const left = fall[TIME]
  farTime(r0, SIGMA_HALF)
  const half = fall[TIME]
  nearTime(1)
  fall[TIME] += half - left
}

// Where along row `row` of the weighed fall (0 the far half, 2 the near half, each rising cell by cell) its
// value is `want`, in cells, into fall[RADIUS]: the cell by halving over the edges, then the root of its
// cubic by Newton's steps from the straight line between them
function cellOf (row: number, want: number, width: number) {
  let low = 0
  let high = CELLS
  while (high - low > 1) {
    const mid = (low + high) >> 1
    rowEdge(row, mid)
    if (fall[TIME] <= want) low = mid
    else high = mid
  }
  rowEdge(row, low)
  const from = fall[TIME]
  rowEdge(row, low + 1)
  let u = fall[TIME] > from ? Math.min(Math.max((want - from) / (fall[TIME] - from), 0), 1) : 0.5
  for (let k = 0; k < 40; k++) {
    rowAt(row, low, u, width)
    const off = fall[TIME] - want
    rowSlope(row, low, u, width)
    const next = Math.min(Math.max(u - off / Math.max(fall[TIME], 1e-300), 0), 1)
    const done = Math.abs(next - u) < 1e-14
    u = next
    if (done) break
  }
  fall[RADIUS] = low + u
}

// Where the weighed fall from rest at r0 stands `age` after its start, below the whole fall's time, into
// fall[RADIUS]
function radiusAt (r0: number, age: number) {
  farTime(r0, SIGMA_HALF)
  const half = fall[TIME]
  if (age <= half) {
    const width = SIGMA_HALF / CELLS
    cellOf(0, age / scaleOf(r0), width)
    const sigma = fall[RADIUS] * width
    fall[RADIUS] = r0 * (1 - sigma * sigma)
    return
  }
  nearTime(1)
  const width = 1 / CELLS
  cellOf(2, half + fall[TIME] - age, width)
  nearRadius(r0, fall[RADIUS] * width)
}

// The next of the newborn's chances, in [0, 1): drawn as the step draws its own (drawn and nextOf in
// step_chance.ts)
function chance () {
  let w = (Math.imul(word[0], 747796405) + 2891336453) >>> 0
  word[0] = w
  w = Math.imul(((w >>> ((w >>> 28) + 4)) ^ w) >>> 0, 277803737) >>> 0
  w = ((w >>> 22) ^ w) >>> 0
  return (w >>> 8) / 16777216
}

/**
 * Lays the fall's tables for the past of `steps` steps the newborn `from` to `to` of `field` go through under
 * `step`, the frame's numbers, with a birth disc of `disc` scene units and Speed Variance `variance`: over
 * every height a fall of theirs begins from, their own and the far end's. Only where fallCarries says so.
 */
export function prepareFall (step: StepSettings, disc: number, variance: number, field: ParticleField, from: number, to: number, steps: number) {
  laid++
  const unit = step.holeDepth / step.focal
  const radius = step.holeRadius * unit
  const heavy = radius * step.holeMass
  const n = step.gravityFalloff
  fall[N] = n
  fall[K] = edgePull(step) * unit / step.holeMass * Math.pow(heavy, n)
  fall[HORIZON] = heavy / SHADOW_RADII
  fall[CAPTURE] = step.captureRadius * unit
  fall[REACH] = step.gravityReach * unit
  fall[LIGHT] = fieldLight(step) * unit
  fall[CLOCK] = step.farClock
  fall[HOLE_X] = step.holeWorldX
  fall[HOLE_Y] = step.holeWorldY
  fall[HOLE_Z] = step.holeWorldZ
  fall[FAR] = step.farZ
  fall[DISC] = disc
  fall[VARIANCE] = variance
  fall[PAST] = steps * SETTLE_SCALE
  const reach = fall[REACH]
  const capture = fall[CAPTURE]
  // The far end's births, and every newborn's own fall
  const holeAside = Math.sqrt(step.holeWorldX * step.holeWorldX + step.holeWorldY * step.holeWorldY)
  const deep = step.farZ - step.holeWorldZ
  let low = Math.sqrt(Math.max(holeAside - disc, 0) ** 2 + deep * deep)
  let high = Math.sqrt((holeAside + disc) ** 2 + deep * deep)
  for (let i = from; i < to; i++) {
    const ox = field.x[i] - step.holeWorldX
    const oy = field.y[i] - step.holeWorldY
    const oz = field.z[i] - step.holeWorldZ
    const r = Math.sqrt(ox * ox + oy * oy + oz * oz)
    if (!(r > capture) || !(r < reach)) continue
    // A newborn goes up at the speed of its fall from its birth at the far end, or at rest where that is
    // above it (bornSpeed): its fall begins at the nearer of that birth and Gravity Reach
    const born = Math.min(Math.sqrt(ox * ox + oy * oy + deep * deep), reach)
    const height = Math.max(born, r)
    low = Math.min(low, height)
    high = Math.max(high, height)
  }
  low = Math.max(Math.min(low, reach), NEAREST_CAPTURES * capture)
  high = Math.max(Math.min(high, reach), low)
  layTables(low, high)
}

// Writes the record of a body at the far end, freshly born at (x, y): at rest, with a look of its own drawn
// as the step draws one, its colour from `palette` by weight
function bornAt (out: Float32Array, bits: Uint32Array, at: number, x: number, y: number, palette: PaletteSampler) {
  const target = chance() * palette.totalWeight
  const colors = Math.min(palette.colors.length, FIELD_PALETTE)
  let color = 0xffffff
  for (let c = 0; c < colors; c++) {
    color = palette.colors[c]
    if (target <= palette.cumulativeWeights[c]) break
  }
  const alpha = 0.3 + chance() * 0.7
  const phase = chance() * Math.PI * 2
  const r = chance()
  out[at] = x
  out[at + 1] = y
  out[at + 2] = fall[FAR]
  out[at + 3] = 1 + fall[VARIANCE] * (2 + r * r * r * r * r * 98)
  out[at + 4] = 0
  out[at + 5] = 0
  out[at + 6] = 0
  out[at + 7] = alpha
  out[at + 8] = phase
  out[at + 9] = 0
  bits[at + 10] = (color & 0xffffff) | COLOR_KEPT
}

// The next event of the weighed fall from rest at `height` along the unit ray (rx, ry, rz) from the hole, from
// `r` on, whose fall began at `began` and whose first step is `first`: the horizon takes it at the capture
// radius during a step, or it leaves the field at the end of the step it crossed the camera's plane in toward
// a hole behind it, or the far end toward a hole beyond it, unless the horizon takes it before that step
// ends. Into fall[TIME] the step after which it is made anew, and fall[RADIUS] the capture radius when the
// horizon takes it, 0 when it leaves
function nextEvent (height: number, r: number, rz: number, began: number, first: number) {
  const hz = fall[HOLE_Z]
  const capture = fall[CAPTURE]
  timeFrom(height, capture)
  const takenAt = began + fall[TIME]
  const takenStep = Math.floor(takenAt / SETTLE_SCALE) + 1
  let leaving = Infinity
  if (hz <= 0 && rz > 0) leaving = -hz / rz
  else if (hz > fall[FAR] && rz < 0) leaving = (hz - fall[FAR]) / -rz
  if (leaving > capture && leaving < Infinity) {
    let leaves = began
    if (leaving < r) {
      timeFrom(height, leaving)
      leaves += fall[TIME]
    }
    const leftStep = Math.max(Math.ceil(leaves / SETTLE_SCALE), first + 1)
    if (takenAt > leftStep * SETTLE_SCALE) {
      fall[TIME] = leftStep
      fall[RADIUS] = 0
      return
    }
  }
  fall[TIME] = takenStep
  fall[RADIUS] = capture
}

/**
 * Carries newborn `i` of `field` through its past by the fall (prepareFall first) and writes its record's
 * state into `out` and `bits` (a view of the same floats) from `at` on: place and speed share, kept speed and
 * alpha, phase, claim and colour. `seed` is the scene's.
 */
export function placeNewborn (field: ParticleField, i: number, palette: PaletteSampler, seed: number, out: Float32Array, bits: Uint32Array, at: number) {
  word[0] = (Math.imul(i + 1, 2654435761) ^ (Math.imul(seed | 0, 2246822519) + 3266489917)) >>> 0
  const hx = fall[HOLE_X]
  const hy = fall[HOLE_Y]
  const hz = fall[HOLE_Z]
  const farZ = fall[FAR]
  const capture = fall[CAPTURE]
  const reach = fall[REACH]
  const pastSteps = fall[PAST] / SETTLE_SCALE
  // The newborn as the scene made it, at rest, the flight being none
  out[at] = field.x[i]
  out[at + 1] = field.y[i]
  out[at + 2] = field.z[i]
  out[at + 3] = field.speedMultiplier[i]
  out[at + 4] = 0
  out[at + 5] = 0
  out[at + 6] = 0
  out[at + 7] = field.alpha[i]
  out[at + 8] = field.pulsePhase[i]
  out[at + 9] = 0
  bits[at + 10] = (field.color[i] & 0xffffff) | COLOR_KEPT
  let ox = field.x[i] - hx
  let oy = field.y[i] - hy
  let oz = field.z[i] - hz
  let r = Math.sqrt(ox * ox + oy * oy + oz * oz)
  // It goes up at the speed of its fall from its birth at the far end, or at rest where that stands above it,
  // within Gravity Reach (bornSpeed): its fall begins at the higher of the two. Beyond the reach it stays at
  // rest, and inside the capture radius the horizon takes it in the first step
  let height = r
  let began = 0
  let next = 1
  let taken = true
  if (r > capture) {
    if (!(r < reach)) return
    height = Math.max(Math.min(Math.sqrt(ox * ox + oy * oy + (farZ - hz) * (farZ - hz)), reach), r)
    weigh(height)
    timeFrom(height, r)
    began = -fall[TIME]
    nextEvent(height, r, oz / r, began, 0)
    next = fall[TIME]
    taken = fall[RADIUS] > 0
  }
  // Each event is a step or more after the one before, and fallCarries holds their count to FALL_EVENTS_MOST
  while (next <= pastSteps) {
    // Made anew at the far end at the end of the step of its event, outside the horizon's sphere when a
    // horizon took it
    began = next * SETTLE_SCALE
    const deep = farZ - hz
    let x = 0
    let y = 0
    let placed = false
    for (let attempt = 0; attempt < RESPAWN_TRIES; attempt++) {
      const angle = chance() * Math.PI * 2
      const disc = fall[DISC] * Math.sqrt(chance())
      x = Math.cos(angle) * disc
      y = Math.sin(angle) * disc
      if (!taken || (x - hx) * (x - hx) + (y - hy) * (y - hy) + deep * deep >= capture * capture) {
        placed = true
        break
      }
    }
    if (!placed) {
      const angle = chance() * Math.PI * 2
      const outer = Math.max(fall[DISC], capture * 2)
      const disc = Math.sqrt(capture * capture + (outer * outer - capture * capture) * chance())
      x = hx + Math.cos(angle) * disc
      y = hy + Math.sin(angle) * disc
    }
    bornAt(out, bits, at, x, y, palette)
    ox = x - hx
    oy = y - hy
    oz = deep
    r = Math.sqrt(ox * ox + oy * oy + oz * oz)
    height = r
    // At rest beyond Gravity Reach for good, or born as the past ends
    if (!(r < reach) || next === pastSteps) return
    weigh(height)
    nextEvent(height, r, oz / r, began, next)
    // Toward a hole beyond the far end each birth leaves in its first step, and the last is born as the past
    // ends: the births are alike, so that is the one drawn
    if (deep < 0 && fall[RADIUS] === 0 && fall[TIME] === next + 1) {
      next = pastSteps
      taken = false
      continue
    }
    next = fall[TIME]
    taken = fall[RADIUS] > 0
  }
  // Where its fall stands as the past ends, and its fall's speed there, toward the hole
  radiusAt(height, fall[PAST] - began)
  const end = Math.min(fall[RADIUS], height)
  speedAt(height, Math.log(end / height))
  const speed = fall[SPEED]
  out[at] = hx + ox * end / r
  out[at + 1] = hy + oy * end / r
  out[at + 2] = hz + oz * end / r
  out[at + 4] = -ox / r * speed
  out[at + 5] = -oy / r * speed
  out[at + 6] = -oz / r * speed
}
