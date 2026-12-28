// What the pass that follows a pair's rays (pair_rays_pass.ts, pair_rays_glsl.ts) is handed of a frame: the pair as the
// camera has it and the camera's own light, laid from the holes' places once a frame. Laws: docs/scene/pair_light.md.
//
// A simplification, the operator's yes under the standing word of 09.12.2026, taken 28.12.2026: while light crosses the
// pair the holes keep to one plane, on a circle or closing by the pair's clock (pairRayHeard), and past the moment they are
// one each goes on evenly. What it leaves out: the turn of the orbit's plane by the spins and the spins' own, and the one
// hole they leave, which light on its way out from the pair to the camera is overtaken by in the last few r_s / c. Where
// it stops holding: Precession far above 1. What nature's law would cost: the pair's clock asked where each hole is heard
// (clockHoles of pair_clock.ts), two reads of its table and some 150 operations more for each of a ray's hundred looks at
// each hole, about half the pass again, and a step stopped short of the merger's news with its kick.
import { pairLateness } from './pair_late'
import { closingSpan } from './companion'
import { PAIR_FLOORS, PAIR_LIGHT, PAIR_PLACES, PAIR_ROW, PAIR_SIZES, PAIR_SPEEDS, PAIR_SPIN, pairMetric } from './pair_metric'
import { PAIR_RAYS } from './pair_rays_glsl'
import { PHOTON_SPHERE, SHADOW_RADII, THORNE_SPIN, horizonRadius } from './units'
import type { Pair } from './companion'
import type { HoleBeside } from './pair_sight'

// The fastest a hole of the pair goes, of light's speed: Orbit Speed turns it faster than nature, and past light no metric
// of it is left
const SWIFTEST = 0.9
// The nearest a camera may stand to a hole for its rays to be followed, in the radii of the sphere of light
const CLOSEST = 1.2
// How far in, r_s of a still hole, light is followed before it is the hole's: in another's well a hole takes light from
// nearer than alone, some 1.2 r_s for one a third of the other's size that touches it
const ENDS = 1.1
// How near a spinning hole the way a ray passes it is told, its r_s: its spin has turned the ray's plane by little there,
// and what bends it further is the hole's own
const TOLD = 6
// A hair outside the horizon, where a distance from a hole is taken at the least
const FLOOR = 1.02
// The spin under which a hole is one that stands still
const LEAST_SPIN = 1e-4

/** What the renderer reads of it, among the composite's numbers */
export interface PairRaysLaid {
  /** u_pairRays, PAIR_RAYS; and which program follows them: 1, 2 where a hole of the pair spins, 2 more where
   * the pair closes, 0 for none */
  pairRays: Float32Array
  pairRaysOn: number
  /** Of each hole, the sine of the angle a ray of the impact parameter 1 (the main hole's r_s) is seen at from its direction */
  pairSines: Float64Array
}
export const createPairRaysLaid = (): PairRaysLaid => ({ pairRays: new Float32Array(4 * PAIR_RAYS.length), pairRaysOn: 0, pairSines: new Float64Array(2) })

/** What it reads of the step's settings */
export interface PairPlaced {
  holeWorldX: number
  holeWorldY: number
  holeWorldZ: number
  companionWorldX: number
  companionWorldY: number
  companionWorldZ: number
}

const places = new Float64Array(6)
const centre = new Float64Array(3)
const across = new Float64Array(3)
const ahead = new Float64Array(3)
const axis = new Float64Array(3)
const spun = new Float64Array(6)
const row = new Float64Array(PAIR_ROW)
const ORIGIN = new Float64Array(3)
const metric = new Float64Array(10)
const space = new Float64Array(9)
const root = new Float64Array(9)
const twice = new Float64Array(9)
const next = new Float64Array(9)
const held = new Float64Array(9)

function times (a: Float64Array, b: Float64Array, out: Float64Array) {
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) out[3 * i + j] = a[3 * i] * b[j] + a[3 * i + 1] * b[3 + j] + a[3 * i + 2] * b[6 + j]
  }
}

// The inverse root of the symmetric `space` into `root`: Newton's rounds Z (3 - A Z^2) / 2, from a start that takes the
// largest of its stretches to 1 at most
function inverseRoot () {
  let most = 0
  for (let i = 0; i < 3; i++) most = Math.max(most, Math.abs(space[3 * i]) + Math.abs(space[3 * i + 1]) + Math.abs(space[3 * i + 2]))
  root.fill(0)
  root[0] = root[4] = root[8] = 1 / Math.sqrt(most)
  for (let round = 0; round < 12; round++) {
    times(root, root, twice)
    times(space, twice, next)
    for (let k = 0; k < 9; k++) next[k] = (k % 4 === 0 ? 1.5 : 0) - 0.5 * next[k]
    times(root, next, twice)
    root.set(twice)
  }
}

// A vector of the scene, or a place from the pivot, along the camera's right, down and ahead
function turned (pose: ArrayLike<number>, x: number, y: number, z: number, out: Float64Array, at: number) {
  for (let i = 0; i < 3; i++) out[at + i] = pose[3 * i] * x + pose[3 * i + 1] * y + pose[3 * i + 2] * z
}

// How the line between the holes runs, by its length at the moment 0: along `across` and along `ahead`, and their rates
const run = { x: 1, y: 0, dx: 0, dy: 0 }
// A pair that closes: K how fast the gap's fourth power falls (0 on a circle), q what its top speed adds, the Orbit Floor,
// the moment the two are one, the angle the floor adds (PAIR_RAYS.closes), and the turn at the moment 0
const closes = { fall: 0, held: 0, floor: 0, one: 0, adds: 0, rate: 0 }
const GAP_ROUNDS = 40
// The angle turned since the moment 0 above the floor, at the gap `gap` and the moment `when`, for a turn of 1 there
const swept = (gap: number, when: number, held: number) => {
  const root = Math.sqrt(gap)
  return when * (1.6 * (1 + root + gap + gap * root + gap * gap) + 2 * held / root) / ((1 + root) * ((1 + gap) * (1 + gap * gap) + held))
}
/** `run` at `time` after the moment 0 of the frame layPairRays laid last. Twin: pairRayHeard's (CLOSING_RUN) */
export function closingRun (time: number) {
  let gap = 1
  let shuts = 0
  let rate = closes.rate
  let angle = rate * time
  let past = 0
  if (closes.fall > 0) {
    past = Math.max(time - closes.one, 0)
    const when = time - past
    const ran = closes.fall * when
    const whole = 1 + closes.held - ran
    gap = Math.min(Math.sqrt(Math.sqrt(Math.max(whole, 0))), closes.held > 0 ? whole / closes.held : Infinity)
    for (let round = 0; round < GAP_ROUNDS; round++) {
      const by = ((1 - gap) * ((1 + gap) * (1 + gap * gap) + closes.held) - ran) / (4 * gap * gap * gap + closes.held)
      gap += by
      if (Math.abs(by) < 1e-15) break
    }
    const inside = closes.floor > 1
    const kepler = rate * (inside ? closes.floor ** 1.5 : 1)
    if (gap > closes.floor) {
      rate = kepler / gap ** 1.5
      angle = kepler * swept(gap, when, closes.held) + (inside ? closes.adds : 0)
    } else {
      rate = kepler / closes.floor ** 1.5
      angle = rate * when - (inside ? 0 : closes.adds)
    }
    shuts = -closes.fall / (4 * gap * gap * gap + closes.held)
  }
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  run.dx = shuts * cos - rate * gap * sin
  run.dy = shuts * sin + rate * gap * cos
  run.x = gap * cos + past * run.dx
  run.y = gap * sin + past * run.dy
  return run
}

// Hole `a` of the row where the camera at the origin hears it at the moment `now`, as the hole moving on evenly since
function hearHole (a: number, along: number, now: number) {
  let delay = 0
  for (let round = 0; round < 12; round++) {
    closingRun(now - delay)
    let square = 0
    for (let c = 0; c < 3; c++) square += (centre[c] + along * (across[c] * run.x + ahead[c] * run.y)) ** 2
    delay = Math.sqrt(square)
  }
  for (let c = 0; c < 3; c++) {
    const speed = along * (ahead[c] * run.dy + across[c] * run.dx)
    row[PAIR_SPEEDS + 3 * a + c] = speed
    row[PAIR_PLACES + 3 * a + c] = centre[c] + along * (across[c] * run.x + ahead[c] * run.y) + delay * speed
  }
}

/**
 * Lays the pair's rays of a frame. `main`, `second`: each hole's r_s, scene units (layPairBends has laid them); `pose`: the
 * camera's (cameraPose), `pivot` the depth it circles; `plane`: the pair's (tiltPlane); `spins`: chi along the scene's
 * axes, the main hole's then the second's; `light`: scene units a second; `delayed`: the share of light's delay the
 * holes are drawn by (layHolesSeen); `lens`: the share of the lens shown; `mainU`, `secondU`: 1 / the camera's
 * distance from each hole in its own r_s
 */
export function layPairRays (
  out: PairRaysLaid, settings: PairPlaced, pose: ArrayLike<number>, pivot: number, pair: Pair, plane: ArrayLike<number>, main: HoleBeside, second: HoleBeside,
  spins: ArrayLike<number>, light: number, delayed: number, lens: number, mainU: number, secondU: number
) {
  out.pairRaysOn = 0
  if (!(lens > 0) || !(main.size > 0) || !(second.size > 0) || !(pair.companion > 0) || pair.since >= 0) return
  const unit = 1 / main.size
  const size = second.size * unit
  turned(pose, settings.holeWorldX, settings.holeWorldY, settings.holeWorldZ - pivot, places, 0)
  turned(pose, settings.companionWorldX, settings.companionWorldY, settings.companionWorldZ - pivot, places, 3)
  let gap = 0
  let far = 0
  for (let c = 0; c < 3; c++) {
    places[c] = (places[c] + pose[9 + c]) * unit
    places[3 + c] = (places[3 + c] + pose[9 + c]) * unit
    across[c] = places[3 + c] - places[c]
    gap += across[c] * across[c]
    centre[c] = (places[c] + size * places[3 + c]) / (1 + size)
    far += centre[c] * centre[c]
  }
  gap = Math.sqrt(gap)
  far = Math.sqrt(far)
  const firstOff = Math.hypot(places[0], places[1], places[2])
  const secondOff = Math.hypot(places[3], places[4], places[5])
  // One hole within the other, or the camera beside one, has no pair to be seen
  if (!(gap > 0.5 * (1 + size)) || firstOff < CLOSEST * PHOTON_SPHERE || secondOff < CLOSEST * PHOTON_SPHERE * size) return
  // The way the pair turns, by its plane's two directions
  turned(pose, plane[1] * plane[5] - plane[2] * plane[4], plane[2] * plane[3] - plane[0] * plane[5], plane[0] * plane[4] - plane[1] * plane[3], axis, 0)
  const turns = pair.omega < 0 ? -1 : 1
  for (let c = 0; c < 3; c++) across[c] /= gap
  for (let c = 0; c < 3; c++) {
    const i = (c + 1) % 3
    const j = (c + 2) % 3
    ahead[c] = turns * (axis[i] * across[j] - axis[j] * across[i])
  }
  const long = Math.hypot(ahead[0], ahead[1], ahead[2])
  for (let c = 0; c < 3; c++) ahead[c] /= long
  // Radians in r_s / c, and the closing by the pair's clock, by the share of light's delay the picture has
  const clock = light > 0 ? delayed * main.size / light : 0
  const outer = gap * Math.max(size, 1) / (1 + size)
  const rate = Math.min(Math.abs(pair.omega) * clock, SWIFTEST / outer)
  const span = pair.gap * SHADOW_RADII
  closes.rate = rate
  closes.fall = pair.closing > 0 && clock > 0 && span > pair.meet ? pair.closing * clock / span ** 4 : 0
  if (closes.fall > 0) {
    closes.held = pair.closing / (pair.top * span ** 3)
    closes.floor = pair.floor / span
    closes.one = closingSpan(span, pair.meet, pair.closing, pair.top) / clock
    // (the floor's crossing, before the moment 0 or after it, and the angle there by its even turn less the closing's)
    const floor = closes.floor
    const crosses = (1 - floor) * ((1 + floor) * (1 + floor * floor) + closes.held) / closes.fall
    closes.adds = floor > 0 ? rate * Math.max(floor, 1) ** 1.5 * (crosses / floor ** 1.5 - swept(floor, crosses, closes.held)) : 0
  }
  const now = pivot * unit + pairLateness(size, gap, Math.max(far, gap), rate * gap)
  const firstAt = -gap * size / (1 + size)
  const secondAt = gap / (1 + size)

  const to = out.pairRays
  const R = PAIR_RAYS
  for (let c = 0; c < 3; c++) {
    to[4 * R.centre + c] = centre[c]
    to[4 * R.across + c] = across[c]
    to[4 * R.ahead + c] = ahead[c]
  }
  to[4 * R.centre + 3] = now
  to[4 * R.across + 3] = rate
  to[4 * R.ahead + 3] = closes.fall
  to[4 * R.closes] = closes.held
  to[4 * R.closes + 1] = closes.floor
  to[4 * R.closes + 2] = closes.one
  to[4 * R.closes + 3] = closes.adds
  to[4 * R.holes] = firstAt
  to[4 * R.holes + 1] = secondAt
  to[4 * R.holes + 2] = 1
  to[4 * R.holes + 3] = size

  // (and what the two will leave, by the share they are one: seeSpins of companion.ts)
  const apart = 1 - pair.merged
  const left = pair.spin * pair.merged
  turned(pose, spins[0] * apart + left * pair.spinX, spins[1] * apart + left * pair.spinY, spins[2] * apart + left * pair.spinZ, spun, 0)
  turned(pose, spins[3] * apart, spins[4] * apart, spins[5] * apart, spun, 3)
  let whirls = false
  for (let a = 0; a < 2; a++) {
    const own = a === 0 ? 1 : size
    let chi = Math.hypot(spun[3 * a], spun[3 * a + 1], spun[3 * a + 2])
    const kept = chi < LEAST_SPIN ? 0 : Math.min(1, THORNE_SPIN / chi)
    chi *= kept
    whirls ||= chi > 0
    for (let c = 0; c < 3; c++) {
      spun[3 * a + c] *= kept
      to[4 * (R.spins + a) + c] = spun[3 * a + c]
      row[PAIR_SPIN + 3 * a + c] = spun[3 * a + c]
    }
    const horizon = own * horizonRadius(chi)
    // Light that comes in within its circle round a lone hole never goes out again; beside another hole some does, from
    // deeper: a still hole's light is followed on to ENDS
    const taken = chi > 0 ? Math.max(own * (1 + Math.cos(2 / 3 * Math.acos(-chi))), 1.05 * horizon) : own * PHOTON_SPHERE
    to[4 * (R.spins + a) + 3] = FLOOR * horizon
    to[4 * R.reach + a] = chi > 0 ? taken : ENDS * own
    to[4 * R.reach + 2 + a] = chi > 0 ? Math.max(taken, Math.min(TOLD * own, 0.5 * gap)) : taken
    row[PAIR_SIZES + a] = own
    row[PAIR_FLOORS + a] = FLOOR * horizon
  }

  // The camera at rest: its light's momentum along each way it sees, by the metric where it stands
  row[PAIR_LIGHT] = 1
  hearHole(0, firstAt, now)
  hearHole(1, secondAt, now)
  pairMetric(row, ORIGIN, metric)
  const lapse = metric[0]
  let o = 4
  for (let i = 0; i < 3; i++) {
    for (let j = i; j < 3; j++) {
      space[3 * i + j] = metric[o] - metric[1 + i] * metric[1 + j] / lapse
      space[3 * j + i] = space[3 * i + j]
      twice[3 * i + j] = metric[o]
      twice[3 * j + i] = metric[o++]
    }
  }
  held.set(twice)
  inverseRoot()
  times(held, root, next)
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      const leans = metric[1] * root[j] + metric[2] * root[3 + j] + metric[3] * root[6 + j]
      to[4 * (R.camera + i) + j] = next[3 * i + j] - metric[1 + i] * leans / lapse
    }
    to[4 * (R.camera + i) + 3] = -metric[1 + i] / Math.sqrt(-lapse)
  }
  out.pairSines[0] = mainU * Math.sqrt(Math.max(1 - mainU, 0))
  out.pairSines[1] = secondU * Math.sqrt(Math.max(1 - secondU, 0)) / size
  out.pairRaysOn = (whirls ? 2 : 1) + (closes.fall > 0 ? 2 : 0)
}
