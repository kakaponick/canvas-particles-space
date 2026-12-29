// A star cluster as a body of the scene, globular by default, open or the Pleiades by its knobs: its stars drawn one by
// one from the laws a real cluster keeps, seen from wherever the scene's camera stands. star_cluster_shaders.ts holds
// its programs, star_cluster_pass.ts draws them.
//
// - Where its stars stand: King's law (1962), a core as dense as its middle and a thinning past it to the edge the
//   galaxy's tide cuts, by the space density whose projection it is. The heavier stars sink to the middle; a young
//   cluster still stands in the clumps it was born in.
// - What its stars are: one age and one share of metals, so its colour-magnitude diagram is an isochrone. Births by
//   mass: Kroupa (2001); lifetimes: Hurley, Pols and Tout (2000); light by mass: the measured main sequence (Pecaut and
//   Mamajek 2013). A star whose time is up is a giant as long as each stage lasts: the red branch, the horizontal one,
//   a supergiant.
// - What a star shows: a black body's light of its heat, by the square of the distance, dimmed and reddened by the dust
//   on the way, through a telescope's point.
//
// Simplifications, taken as recommended by the operator's standing word (09.12.2026) on 26.12.2026, each with what it
// leaves out, where it stops holding and what nature's law would cost, by estimate:
// - The stages past the main sequence are closed forms of each one's light, heat and time, fitted to the diagrams of
//   real clusters. Left out: a stage's bumps and gaps, up to some 300 K and half a magnitude. Held against photographs
//   at Age 12 and 40 with Metals 0 and -0.7, and at 12 500 and 13 000 with -0.85 and -2; between those ages only
//   against the Hyades' giants (scripts/laws/star_cluster.mjs), past Metals 0.15 against none. Stellar evolution tables
//   read between their tracks: a megabyte or two, fetched when a cluster is first shown.
// - The stars stand still among themselves, and the cloud of dust goes by them. In the core a star crosses a cluster in a hundred thousand years, which no film's time
//   holds. Their orbits under their own gravity: some 10 ms a step on the card.
// - Dust throws a star's light once and dims it on its way to the camera, not from the star: true while the cloud is
//   thin, as the Pleiades' is, a depth under 1. A march to every star from every step: ten times the pass.
// - The eight brightest stars alone light the dust: half of all the stars' light in the Pleiades, a twenty-fifth in a
//   cluster of thousands like NGC 290, whose dust would stay too dark. Eight more would add a third to the dust's pass.
// - The glow of the stars too faint to be seen one by one is King's law round the middle, one for them all. Left out:
//   their clumps and how the heavy have sunk, so it stops holding with Clumps or Heavy Stars Sink above 0 far from the
//   cluster, where much of the light is the glow's. A law for each clump: nine more a pixel of the join.
// - A star is dimmed by the cloud's veils, not by the threads before it: true at Streaks 0, and at any while the dust
//   is thin. A search for every sheet on its way: the dust's march again for each star, a hundred thousand times.
// - The threads of the dust bend round a star as a stream's lines round a ball, a closed form. Left out: the grains'
//   sorting by size and the shock where the light stops them; it holds for the threads' shape, not for how much dust
//   stands where. The gas, the field and the grains stepped together: a volume solved ahead, minutes a cluster.
// - A sheet's threads are read once where the ray meets it, not through its thickness (by the same word, 29.12.2026).
//   Left out: how threads at two depths of one sheet slide past each other as the camera moves; it holds while a sheet
//   is met steeply, and along one the threads are run together. A read for each thread's own thickness on the way: some
//   ten times the reads, by estimate.
// - The cloud is a chain of thicker and thinner places along its way past the stars, without an end, a pattern laid by
//   hand (by the same word, 29.12.2026), and only what lies within some 3 Dust Sizes of the middle along that way is
//   drawn, thinning toward it. Left out: the farther dust, which no star here lights and which would dim the sky alone;
//   it stops holding where the camera looks along the way. The whole of it: as many more steps as it is longer.
//
// Lengths are in the radius that holds half the cluster's stars as seen on the sky (some 3 parsecs in nature), times in
// millions of years, light in the Sun's.

import { BLACK_BODY_HEATS, BLACK_BODY_WEIGHTS, LUMA } from './black_body'
import { centreAhead, layCentreHole, layGalaxyView, type CentreHole } from './galaxy'
import type { SimulationSettings } from './simulation_presets'
import { KPC_MYR_PER_KM_S } from './units'

export const CLUSTER_STARS_MOST = 600000
/** Points of the tables the programs draw stars from */
export const CLUSTER_KINDS = 64

/** The settings the cluster's programs take as they are, by the store's keys */
export const CLUSTER_COPIES = [
  'clusterStars', 'clusterClumps', 'clusterSegregation', 'clusterColor', 'clusterWhite', 'clusterRange',
  'clusterPoint', 'clusterSeed', 'clusterDust', 'clusterDustLight', 'clusterStreaks', 'clusterDustSize', 'clusterDustColor',
  'starsSize', 'starTelescope', 'starSpikes', 'starSpikeTurn', 'starHalo', 'starNeedles',
  'starGhost', 'starGhostSize', 'starGhostShift'
] as const
export type ClusterCopied = Record<typeof CLUSTER_COPIES[number], number>

/** What a frame hands the cluster's pass */
export interface ClusterFrame extends ClusterCopied {
  /** Its brightness on the screen; 0 leaves it undrawn */
  brightness: number
  /** The camera's place in the cluster's frame, then its right, down and ahead there, each three numbers */
  view: Float64Array
  /** The focal length and where straight ahead stands on the picture, CSS pixels */
  focal: number
  middleX: number
  middleY: number
  /** How far ahead of the camera the plane through the centre lies, in the cluster's unit, and the CSS pixels that unit is where the
   *  camera rests */
  centre: number
  across: number
  /** What the hole there takes of its light (layCentreHole), in the cluster's unit */
  hole: Float64Array
  /** What a star's light is multiplied by, over the square of its distance (layCluster) */
  exposure: number
  /** How far the cloud of dust has gone past the stars, in the cluster's unit, and the thousands of years its own pace has added */
  drift: number
  paced: number
  population: ClusterPopulation
  /** What the population was last laid from, and the scratch it is laid in */
  laid: Float64Array
  bins: Bins
}

// ---- Where the stars stand ----

/** King's law: how many stars stand over a place `x` = (R / core)^2 on the sky, `edge` = (tide / core)^2 */
export function kingSeen (x: number, edge: number) {
  if (x >= edge) return 0
  const gap = 1 / Math.sqrt(1 + x) - 1 / Math.sqrt(1 + edge)
  return gap * gap
}

/** How many stars stand within that place on the sky, pi core^2 the unit */
export const kingWithin = (x: number, edge: number) =>
  Math.log(1 + x) - 4 * (Math.sqrt(1 + x) - 1) / Math.sqrt(1 + edge) + x / (1 + edge)

/** The density in space whose stars on the sky are King's (King 1962, equation 27), at `x` = (r / core)^2 */
export function kingDensity (x: number, edge: number) {
  if (x >= edge) return 0
  const z = Math.sqrt((1 + x) / (1 + edge))
  return (Math.acos(z) / z - Math.sqrt(Math.max(1 - z * z, 0))) / (z * z)
}

// ---- What the stars are ----

// Hurley, Pols and Tout's (2000) a1 to a5 of a star's lifetime, each a polynomial in log10 of its metals over the Sun's
const LIFE = [
  [1.593890e3, 2.053038e3, 1.231226e3, 2.327785e2],
  [2.706708e3, 1.483131e3, 5.772723e2, 7.411230e1],
  [1.466143e2, -1.048442e2, -6.795374e1, -1.391127e1],
  [4.141960e-2, 4.564888e-2, 2.958542e-2, 5.571483e-3],
  [3.426349e-1, 0, 0, 0]
]
const life = new Float64Array(5)
function readLife (metals: number) {
  const zeta = Math.log10(metals)
  for (let i = 0; i < 5; i++) life[i] = LIFE[i][0] + zeta * (LIFE[i][1] + zeta * (LIFE[i][2] + zeta * LIFE[i][3]))
}
/** Millions of years a star of `mass` Suns burns its core's hydrogen, for the metals last read (readLife) */
function lifeOf (mass: number) {
  const m2 = mass * mass
  const m4 = m2 * m2
  const m55 = m4 * mass * Math.sqrt(mass)
  const m7 = m4 * m2 * mass
  return 0.95 * (life[0] + life[1] * m4 + life[2] * m55 + m7) / (life[3] * m2 + life[4] * m7)
}
/** The mass whose time is up at an age, Suns; `metals` over the Sun's */
export function turnoffMass (age: number, metals: number) {
  readLife(metals)
  let low = 0.4
  let high = 120
  for (let i = 0; i < 50; i++) {
    const mass = Math.sqrt(low * high)
    if (lifeOf(mass) > age) low = mass
    else high = mass
  }
  return Math.sqrt(low * high)
}

// The measured main sequence (Pecaut and Mamajek 2013): mass, log of light, heat
const SEQUENCE = [
  [0.08, -3.4, 2400], [0.12, -2.95, 2900], [0.2, -2.25, 3200], [0.4, -1.62, 3520], [0.57, -1.12, 3850], [0.7, -0.75, 4450],
  [0.82, -0.46, 5100], [1, 0, 5772], [1.2, 0.33, 6200], [1.45, 0.75, 6800], [1.8, 1.1, 8000], [2.3, 1.55, 9800], [3, 2.0, 11700],
  [4, 2.45, 14200], [5.5, 2.95, 17200], [7.5, 3.4, 20500], [10, 3.8, 24000], [15, 4.3, 29000], [20, 4.63, 33000], [32, 5.1, 38500], [60, 5.75, 44500], [120, 6.25, 50000]
]
// The last readSequence: log of light, heat
const shone = new Float64Array(2)
function readSequence (mass: number, metals: number) {
  // Fewer metals make a star hotter and brighter, as a heavier one: 1.56 times its mass at a 56th of the Sun's metals,
  // which puts an old cluster's turn-off at its 6 500 K
  const as = Math.min(Math.max(mass * metals ** -0.11, SEQUENCE[0][0]), 120)
  let i = 1
  while (i < SEQUENCE.length - 1 && SEQUENCE[i][0] < as) i++
  const [m0, l0, t0] = SEQUENCE[i - 1]
  const [m1, l1, t1] = SEQUENCE[i]
  const part = Math.log(as / m0) / Math.log(m1 / m0)
  shone[0] = l0 + (l1 - l0) * part
  shone[1] = t0 * (t1 / t0) ** part
}

/** The log of the eye's light of a star over the Sun's whole light, at a heat: `light` the log of its own */
export function seenLight (light: number, kelvin: number) {
  let sum = 0
  for (let k = 0; k < 3; k++) sum += LUMA[k] * BLACK_BODY_WEIGHTS[k] / Math.expm1(BLACK_BODY_HEATS[k] / kelvin)
  // A body of the Sun's heat gives the eye the most for its light; hotter and cooler ones shine past it
  return light + Math.log10(sum / kelvin ** 4 / SUN_SEEN)
}
const SUN_SEEN = LUMA.reduce((sum, share, k) => sum + share * BLACK_BODY_WEIGHTS[k] / Math.expm1(BLACK_BODY_HEATS[k] / 5772), 0) / 5772 ** 4

/** Stars born per unit mass (Kroupa 2001) */
const born = (mass: number) => mass < 0.5 ? 2 * mass ** -1.3 : mass ** -2.3

const BINS_SEQUENCE = 260
const BINS = BINS_SEQUENCE + 400

/** Points of the table of what shows star by star (fadedAt) */
const FADES = CLUSTER_KINDS
/** A star whose light is this many times the least that is seen is drawn whole; down to that least it passes into the glow */
export const SHOWN_WHOLE = 3
/** The share of a star's light its own picture holds, at its light over the least that is seen; the glow holds the rest */
export function shownOf (over: number) {
  const at = Math.min(Math.max((over - 1) / (SHOWN_WHOLE - 1), 0), 1)
  return at * at * (3 - 2 * at)
}

/** What the programs draw a cluster's stars from (layPopulation) */
export interface ClusterPopulation {
  /** For each rank by brightness (rankOf): the logarithm of the light seen, the heat of the stars on the cool side of the
   *  diagram and on the hot side, the share on the hot side */
  kinds: Float32Array
  /** For each: the way out that holds its share of the stars (shareWithin), their mass over the middle rank's; and of
   *  evenly spaced logarithms of light, `low` the first and `span` points to each e-fold, the share of all the cluster's
   *  light that lies in the glow where that is the least light seen, and the heat of the stars it comes from */
  more: Float32Array
  low: number
  span: number
  /** How many stars have a number of their own: all down to the least that burns hydrogen, or CLUSTER_STARS_MOST */
  count: number
  /** The table's points for each e-fold of a rank */
  ranks: number
  /** The light of the stars fainter than Depth asks for, over that of the others */
  unseen: number
  /** The mean light of a star down to Depth over the faintest's of them */
  mean: number
  /** The core over the length unit; the edge over the core, squared, and one over its root */
  core: number
  edge: number
  /** The turn of the sequence, Suns */
  turnoff: number
  /** Counts the tables laid, so the pass sends them once */
  version: number
}

/** The rank a point of the tables stands for, among `stars`: points stand evenly in the logarithm of the rank */
export const rankOf = (point: number, stars: number) => (1 + stars) ** (point / (CLUSTER_KINDS - 1)) - 1

const createPopulation = (): ClusterPopulation => ({
  kinds: new Float32Array(4 * CLUSTER_KINDS), more: new Float32Array(4 * CLUSTER_KINDS), low: 0, span: 1, count: 1, ranks: 1, unseen: 0, mean: 1, core: 1, edge: 1, turnoff: 1, version: 0
})

// Scratch of layPopulation, made with the scene
interface Bins {
  weight: Float64Array
  light: Float64Array
  kelvin: Float64Array
  mass: Float64Array
  hot: Float64Array
  order: Float64Array
}
const createBins = (): Bins => ({
  weight: new Float64Array(BINS), light: new Float64Array(BINS), kelvin: new Float64Array(BINS), mass: new Float64Array(BINS),
  hot: new Float64Array(BINS), order: new Float64Array(BINS)
})

/**
 * Lays into `into`'s tables a cluster `age` million years old with `metals` over the Sun's: `stars` of them down to
 * `depth` magnitudes under the turn of its sequence and as many fainter ones as were born with those, `giants` times as many past it as nature leaves, `stragglers` blue
 * stragglers for each star of the horizontal branch. Its core and edge by `concentration`, the log of their ratio
 */
export function layPopulation (into: ClusterPopulation, bins: Bins, age: number, metals: number, stars: number, depth: number, giants: number, stragglers: number, concentration: number) {
  const { weight, light, kelvin, mass, hot, order } = bins
  const turn = turnoffMass(age, metals)
  into.turnoff = turn
  let used = 0
  const put = (many: number, bright: number, heat: number, heavy: number, isHot: number) => {
    weight[used] = many
    light[used] = seenLight(bright, heat)
    kelvin[used] = heat
    mass[used] = heavy
    hot[used] = isHot
    used++
  }
  // The stars still burning hydrogen, and a young cluster's light ones yet to begin: those shrink along the giants'
  // heat, brighter than they will be, for some 30 million years at the Sun's mass (Hayashi 1961)
  const lightest = 0.08
  const step = Math.log(turn / lightest) / BINS_SEQUENCE
  let atTurn = 0
  for (let i = 0; i < BINS_SEQUENCE; i++) {
    const heavy = lightest * Math.exp((i + 0.5) * step)
    readSequence(heavy, metals)
    const lived = Math.min(age / lifeOf(heavy), 1)
    let bright = shone[0] - 0.12 + 0.42 * lived * lived
    let heat = shone[1] * (1.02 - 0.09 * lived ** 4)
    const settles = 30 * heavy ** -2.5
    if (age < settles) {
      bright += 0.6 * Math.log10(settles / age)
      heat = Math.min(heat, 4100 * heavy ** 0.12)
    }
    put(born(heavy) * heavy * step, bright, heat, heavy, 0)
    atTurn = shone[0] + 0.3
  }
  const seenAtTurn = light[BINS_SEQUENCE - 1]
  const turnHeat = kelvin[BINS_SEQUENCE - 1]
  // How many leave the sequence in a million years: none while the heaviest star there is has not
  const nudge = 1.02
  const leaving = turn > 119 ? 0 : born(turn) * turn * (nudge - 1) / (lifeOf(turn) - lifeOf(turn * nudge)) * giants
  const old = turn < 2.2
  if (old) {
    // The way over to the giants, and up them: the higher a star stands the faster it climbs, by the 0.86th power of
    // its light, some 75 million years above the horizontal branch
    const branch = (bright: number) => 4450 * metals ** -0.035 * (10 ** bright / 50) ** -(0.08 + 0.017 * Math.log10(metals))
    const foot = Math.max(atTurn + 0.3, 0.5)
    for (let i = 0; i < 20; i++) {
      const part = (i + 0.5) / 20
      put(leaving * 0.08 * age / 20, atTurn + 0.05 + (foot - atTurn - 0.05) * part, turnHeat + (branch(foot) - turnHeat) * part, turn, 0)
    }
    const top = 3.35
    for (let i = 0; i < 140; i++) {
      const bright = foot + (top - foot) * (i + 0.5) / 140
      const above = (from: number) => 75 * (50 / 10 ** from) ** 0.86
      put(leaving * (above(bright - (top - foot) / 280) - above(bright + (top - foot) / 280)), bright, branch(bright), turn, 0)
    }
    // The horizontal branch: a red clump where metals are many, spread to the blue where they are few
    const blue = Math.min(Math.max((-0.45 - Math.log10(metals)) / 0.9, 0), 1)
    for (let i = 0; i < 60; i++) {
      const part = (i + 0.5) / 60
      const heat = 4900 * metals ** -0.02 * (1 - blue) + blue * (7200 + 4300 * part + 3500 * part ** 6)
      put(leaving * 100 / 60, 1.68, heat, 0.9 * turn, heat > 6500 ? 1 : 0)
    }
    // and up once more, a little hotter than the first time
    for (let i = 0; i < 40; i++) {
      const bright = 2.05 + 1.25 * (i + 0.5) / 40
      put(leaving * 14 / 40, bright, branch(bright) * 1.05, 0.8 * turn, 0)
    }
    // Two stars become one, which lives again past the turn (Sandage 1953)
    for (let i = 0; i < 40; i++) {
      const heavy = turn * (1.12 + 0.75 * ((i + 0.5) / 40) ** 2)
      readSequence(heavy, metals)
      put(leaving * 100 * stragglers / 40, shone[0], shone[1], heavy, 1)
    }
  } else {
    // A heavy star's last tenth: a blue supergiant first, then a red one, at a light that hardly changes
    const last = 0.10 * lifeOf(turn) + 0.4
    for (let i = 0; i < 80; i++) {
      const part = (i + 0.5) / 80
      const heavy = turn * (1 + 0.10 * part)
      readSequence(heavy, metals)
      const bright = shone[0] + 0.42 + 0.1 * part
      const red = part > 0.55
      // The heavier, the cooler its red end: a yellow giant of 5 000 K to a red one of 3 500
      const coolest = Math.min(Math.max(5000 - 1500 * Math.log10(turn / 2.2) / 0.75, 3450), 5000)
      put(leaving * last / 80, bright, red ? coolest * (1 + 0.08 * (1 - part)) : Math.max(shone[1] * (0.85 - part), coolest), heavy, red ? 0 : 1)
    }
    for (let i = 0; i < 20; i++) {
      const heavy = turn * (1.1 + 0.6 * (i + 0.5) / 20)
      readSequence(heavy, metals)
      put(leaving * last * 0.4 * stragglers / 20, shone[0], shone[1], heavy, 1)
    }
  }
  // From the brightest down to `depth` magnitudes under the turn
  for (let i = 0; i < used; i++) order[i] = -Math.round(light[i] * 1e6) + i / 1024
  for (let i = used; i < BINS; i++) order[i] = Infinity
  order.sort()
  const at = (k: number) => Math.round((order[k] - Math.floor(order[k])) * 1024)
  const floor = seenAtTurn - 0.4 * depth
  let all = 0
  let shines = 0
  let dark = 0
  let drawn = 0
  for (let k = 0; k < used; k++) {
    const i = at(k)
    const gives = weight[i] * 10 ** light[i]
    if (light[i] >= floor) {
      all += weight[i]
      shines += gives
      drawn = k + 1
    } else dark += gives
  }
  into.unseen = dark / shines
  const faintest = light[at(drawn - 1)]
  into.mean = shines / all / 10 ** faintest
  let every = 0
  for (let i = 0; i < used; i++) every += weight[i]
  into.count = Math.max(Math.min(Math.round(stars * every / all), CLUSTER_STARS_MOST), Math.round(stars))
  into.ranks = (CLUSTER_KINDS - 1) / Math.log(1 + into.count)
  let k = 0
  let before = 0
  for (let point = 0; point < CLUSTER_KINDS; point++) {
    // The stars between this point's neighbours: the light of the one it stands for, the mean heat of either side
    const share = (p: number) => Math.min(rankOf(Math.max(p, 0), into.count) / stars * all, every)
    const from = share(point - 0.5)
    const to = Math.max(share(point + 0.5), from + 1e-12 * all)
    const middle = share(point)
    while (k < used - 1 && before + weight[at(k)] <= from) before += weight[at(k++)]
    let sumCool = 0
    let coolHeat = 0
    let sumHot = 0
    let hotHeat = 0
    let heavy = 0
    let seen = light[at(k)]
    let under = before
    for (let j = k; j < used && under < to; j++) {
      const i = at(j)
      const over = Math.min(under + weight[i], to) - Math.max(under, from)
      if (over > 0) {
        if (hot[i] > 0) {
          sumHot += over
          hotHeat += over * Math.log(kelvin[i])
        } else {
          sumCool += over
          coolHeat += over * Math.log(kelvin[i])
        }
        heavy += over * mass[i]
      }
      if (under <= middle && under + weight[i] >= middle) {
        const next = j + 1 < used ? light[at(j + 1)] : light[i]
        seen = light[i] + (next - light[i]) * (middle - under) / weight[i]
      }
      under += weight[i]
    }
    const o = 4 * point
    const cool = sumCool > 0 ? Math.exp(coolHeat / sumCool) : 0
    const warm = sumHot > 0 ? Math.exp(hotHeat / sumHot) : 0
    into.kinds[o] = seen * Math.LN10
    into.kinds[o + 1] = cool || warm
    into.kinds[o + 2] = warm || cool
    into.kinds[o + 3] = sumHot / Math.max(sumHot + sumCool, 1e-30)
    into.more[o + 1] = heavy / Math.max(sumHot + sumCool, 1e-30)
  }
  // Light over the faintest down to Depth, mass over the one of the middle rank of those
  const least = faintest * Math.LN10
  const middle = Math.min(Math.round(Math.log(1 + 0.5 * stars) * into.ranks), CLUSTER_KINDS - 1)
  const typical = into.more[4 * middle + 1]
  for (let point = 0; point < CLUSTER_KINDS; point++) {
    into.kinds[4 * point] -= least
    into.more[4 * point + 1] /= typical
  }
  layFades(into, bins, used, faintest, Math.min(into.count / stars * all, every), at)
  layPlaces(into, concentration)
  into.version++
}

// What the glow holds where each light is the least that is seen: every star its share not drawn (shownOf), the stars past
// `numbered` of them, which have no number, whole. `faintest`: the log of the light the tables' unit is
function layFades (into: ClusterPopulation, { weight, light, kelvin }: Bins, used: number, faintest: number, numbered: number, at: (k: number) => number) {
  into.low = (light[at(used - 1)] - faintest) * Math.LN10 - Math.log(SHOWN_WHOLE)
  into.span = (FADES - 1) / ((light[at(0)] - faintest) * Math.LN10 - into.low)
  for (let point = 0; point < FADES; point++) {
    const least = into.low + point / into.span
    let whole = 0
    let kept = 0
    let heat = 0
    let before = 0
    for (let k = 0; k < used; k++) {
      const i = at(k)
      const gives = weight[i] * 10 ** (light[i] - faintest)
      const drawn = Math.min(Math.max((numbered - before) / weight[i], 0), 1) * shownOf(Math.exp((light[i] - faintest) * Math.LN10 - least))
      whole += gives
      kept += gives * (1 - drawn)
      heat += gives * (1 - drawn) * Math.log(kelvin[i])
      before += weight[i]
    }
    into.more[4 * point + 2] = kept / whole
    into.more[4 * point + 3] = kept > 0 ? Math.exp(heat / kept) : kelvin[at(used - 1)]
  }
}

const PLACE_STEPS = 1500
/**
 * The share of the stars within the way out of table point `at` (0 to 1): fine at the middle, where the share goes by
 * the cube of the way, and at the edge, where the last few stand far apart (the shaders' kingRadius undoes it)
 */
const shareWithin = (at: number) => at < 0.5 ? 4 * at ** 3 : 1 - 2 * (1 - at) ** 2
// The ways out of King's law at each point's share, in the radius that holds half of the stars as they are seen on the sky
function layPlaces (into: ClusterPopulation, concentration: number) {
  const edge = 10 ** (2 * concentration)
  const half = 0.5 * kingWithin(edge, edge)
  let low = 0
  let high = edge
  for (let i = 0; i < 60; i++) {
    const x = 0.5 * (low + high)
    if (kingWithin(x, edge) < half) low = x
    else high = x
  }
  const core = 1 / Math.sqrt(0.5 * (low + high))
  into.core = core
  into.edge = edge
  // Steps even in asinh of the way out, so a core a hundredth of a cluster is as fine as its rim
  const span = Math.asinh(Math.sqrt(edge))
  const held = (i: number) => {
    const r = Math.sinh((i + 0.5) / PLACE_STEPS * span)
    return kingDensity(r * r, edge) * r * r * Math.cosh((i + 0.5) / PLACE_STEPS * span)
  }
  let whole = 0
  for (let i = 0; i < PLACE_STEPS; i++) whole += held(i)
  let sum = 0
  let i = 0
  into.more[0] = 0
  for (let point = 1; point < CLUSTER_KINDS; point++) {
    const want = shareWithin(point / (CLUSTER_KINDS - 1)) * whole
    let next = held(i)
    while (i < PLACE_STEPS - 1 && sum + next < want) {
      sum += next
      next = held(++i)
    }
    const part = Math.min((want - sum) / next, 1)
    into.more[4 * point] = core * Math.sinh((i + part) / PLACE_STEPS * span)
  }
}

// ---- A frame of it ----

/**
 * The mean of 1 / distance^2 over the stars from a camera `away` from the middle, each star a shell of its own radius
 */
export function clusterNearness (population: ClusterPopulation, away: number) {
  let sum = 0
  for (let point = 1; point < CLUSTER_KINDS; point++) {
    const r = 0.5 * (population.more[4 * point] + population.more[4 * point - 4])
    const share = shareWithin(point / (CLUSTER_KINDS - 1)) - shareWithin((point - 1) / (CLUSTER_KINDS - 1))
    // A shell's mean; the log's pole at the shell itself is softened by a tenth of its radius
    const soft = 0.01 * r * r
    const near = Math.max(away, 0.02 * r)
    sum += share * Math.log(((near + r) ** 2 + soft) / ((near - r) ** 2 + soft)) / (4 * near * r)
  }
  return sum
}

/** Kilometres a second the Pleiades and the cloud they pass through go by each other (IC 349 at Merope; Herbig and Simon 2001) */
const CLOUD_KM_S = 11
/** The cluster's unit in nature, kiloparsecs: the radius that holds half an open cluster's stars as seen */
const UNIT_KPC = 0.003
/** How far the cloud goes in a thousand years, in the cluster's unit */
export const CLOUD_DRIFT = CLOUD_KM_S * KPC_MYR_PER_KM_S / UNIT_KPC / 1000

/** The distance a cluster is exposed for while Exposure Follows is 0, in its radii */
const EXPOSED_FROM = 20
/** The light of the faintest star drawn, seen from afar, of the light that makes the picture white */
export const FAINTEST_SHOWN = 0.02

export function createClusterFrame (): ClusterFrame {
  const copied = {} as ClusterCopied
  for (const key of CLUSTER_COPIES) copied[key] = 0
  return {
    ...copied, brightness: 0, view: new Float64Array(12), focal: 1, middleX: 0, middleY: 0, centre: 0, across: 1, hole: new Float64Array(3), exposure: 1, drift: 0, paced: 0, population: createPopulation(),
    bins: createBins(), laid: new Float64Array(7).fill(NaN)
  }
}

// Where the main hole stands in the scene and what the camera sees it through (StepSettings)
interface HolePlace {
  focal: number
  vanishX: number
  vanishY: number
  holeWorldX: number
  holeWorldY: number
  holeWorldZ: number
}

/**
 * Lays a frame's cluster: at the main hole's place, the circle that holds half its stars Cluster Size of the frame's short
 * side across where the resting camera sees the hole. `pose` and `pivot` are the camera's, `dt` the frame's seconds.
 */
export function layCluster (
  frame: ClusterFrame, state: SimulationSettings, place: HolePlace, pose: ArrayLike<number>, pivot: number, hole: CentreHole, shortSide: number, dt: number
) {
  frame.brightness = state.cluster
  frame.paced += state.clusterPace * dt
  if (state.cluster <= 0) return
  for (let i = 0; i < CLUSTER_COPIES.length; i++) {
    const key = CLUSTER_COPIES[i]
    frame[key] = state[key]
  }
  const { laid } = frame
  if (laid[0] !== state.clusterAge || laid[1] !== state.clusterMetals || laid[2] !== state.clusterStars || laid[3] !== state.clusterDepth ||
    laid[4] !== state.clusterGiants || laid[5] !== state.clusterStragglers || laid[6] !== state.clusterConcentration) {
    laid[0] = state.clusterAge
    laid[1] = state.clusterMetals
    laid[2] = state.clusterStars
    laid[3] = state.clusterDepth
    laid[4] = state.clusterGiants
    laid[5] = state.clusterStragglers
    laid[6] = state.clusterConcentration
    layPopulation(frame.population, frame.bins, state.clusterAge, 10 ** state.clusterMetals, Math.max(Math.round(state.clusterStars), 1), state.clusterDepth, state.clusterGiants, state.clusterStragglers, state.clusterConcentration)
  }
  frame.drift = (state.clusterClock + frame.paced) * CLOUD_DRIFT
  frame.focal = place.focal
  frame.middleX = place.vanishX
  frame.middleY = place.vanishY
  frame.across = state.clusterSize / 200 * shortSide
  const unit = frame.across * pivot / place.focal
  frame.centre = centreAhead(pose, pivot, place) / unit
  layCentreHole(frame.hole, hole, frame.across, state)
  layGalaxyView(frame.view, pose, pivot, place.holeWorldX, place.holeWorldY, place.holeWorldZ, unit, 0, 0, 0)
  // At Exposure Follows 1, exposed as a photograph, for all the light reaching the camera: the cluster as bright on the
  // picture from any distance, a star by the square of its own distance
  const { view, population } = frame
  const away = Math.sqrt(view[0] * view[0] + view[1] * view[1] + view[2] * view[2])
  const follows = state.clusterFollows
  frame.exposure = FAINTEST_SHOWN * state.cluster * clusterNearness(population, away) ** -follows * EXPOSED_FROM ** (2 - 2 * follows)
}
