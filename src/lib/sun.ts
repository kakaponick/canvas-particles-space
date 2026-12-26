// A star seen near, as a body of the scene (Sun above 0): the Sun as solar telescopes photograph it, and the giants whose
// faces have been imaged. Here are its numbers: the magnetic field its spots, loops and streamers all follow, its limb,
// its turn and the picture's view of it. sun_glsl.ts and sun_corona.ts are the text of its passes, sun_pass.ts makes and
// draws them.
//
// - The field is a potential one in closed form (SunField, sunField): each active region is ten magnetic charges a
//   little under the surface, plus and minus alike in sum, over a dipole along the star's axis. Past the source surface,
//   Open Field From radii out, the wind draws every line straight out (Schatten, Wilcox and Ness 1969; Altschuler and Newkirk
//   1969). A charge q at c with its image, -q Rs / c at c Rs^2 / c^2, holds the potential at nought on that sphere, as
//   an earthed ball does, so the field meets it square: the same boundary as those authors', with no sum of harmonics.
// - A spot is where this field is strong: its umbra where the upright part passes 1867 gauss (Jurcak and others 2018), its
//   penumbra out to where the whole of it falls under PENUMBRA_GAUSS.
// - The limb darkens by the grey atmosphere of Eddington: a ray that meets the surface at cosine mu shows the heat at the
//   depth mu, T^4 = 3/4 Teff^4 (mu + 2/3), and each colour of it is a black body's (calm, sun_glsl.ts).
//
// Simplifications (the operator's standing word, 09.12.2026, taken 26.12.2026):
// - The view's rays run parallel, as a telescope's far from a star do: no part of the limb is hidden by nearness. It stops
//   holding for a camera within some tens of the star's radii; nature's law is a ray's own eye, the same cost.
// - The star turns as one body. The Sun's equator turns in 25 days and its poles in some 34 (Snodgrass and Ulrich 1990), so
//   a region keeps its place only over a turn or two; nature's law would lay the field and its maps anew every frame,
//   some 20 ms of the card.
// - The field has no currents: loops are not twisted, and nothing erupts. It holds for a quiet region at every setting,
//   never for a flare or an eruption; nature's law steps a plasma's equations over the whole corona, which no frame can run.

import { createRandom, nextRandom, streamSeed, type Random } from './random'
import type { SimulationSettings } from './simulation_presets'

const DEGREE = Math.PI / 180

/** The Sun's radius, kilometres, and a granule of it across, as a share of it: 1300 km from middle to middle */
export const SUN_RADIUS_KM = 695700
export const SUN_GRANULE = 1300 / SUN_RADIUS_KM

/** The upright field at an umbra's edge, gauss (Jurcak and others 2018) */
export const UMBRA_GAUSS = 1867
/** The whole field at a penumbra's outer edge, gauss */
export const PENUMBRA_GAUSS = 900
// The field at the middle of a grown spot, gauss: with its flux it says how deep its charge lies
const SPOT_GAUSS = 3000

/** How far out the wind draws every line straight, the star's radii (Altschuler and Newkirk 1969) */
export const SOURCE_SURFACE = 2.5

/** The most active regions, the charges of each, and the wide weak ones that stand for the remains of older regions */
export const SUN_REGIONS = 9
export const REGION_CHARGES = 10
/** The last of them, which hold pores: too little flux to lay a penumbra round */
export const REGION_PORES = 3
export const WIDE_CHARGES = 14
export const SUN_CHARGES = SUN_REGIONS * REGION_CHARGES + WIDE_CHARGES

/** The star's magnetic field: `count` charges, each its place in the star's radii and its strength in gauss of a radius squared; the dipole's field at the poles, gauss; and how far out the source surface lies */
export interface SunField {
  charges: Float32Array
  /** How far each charge stands out of the surface's own noise: a region's share of the light its loops give */
  weights: Float32Array
  count: number
  dipole: number
  source: number
}

export const createSunField = (): SunField => ({
  charges: new Float32Array(4 * SUN_CHARGES), weights: new Float32Array(SUN_CHARGES), count: 0, dipole: 0, source: 2.5
})

const smooth = (from: number, to: number, x: number) => {
  const t = Math.min(Math.max((x - from) / (to - from), 0), 1)
  return t * t * (3 - 2 * t)
}

const bell = (random: Random) => nextRandom(random) + nextRandom(random) + nextRandom(random) - 1.5

// The star's axes: y its north, z the way longitude 0 faces, x a quarter turn on. A place at `latitude` and `longitude`,
// radians, `r` out
function place (field: SunField, at: number, latitude: number, longitude: number, r: number, charge: number, weight: number) {
  const { charges, weights } = field
  const c = Math.cos(latitude)
  charges[4 * at] = r * c * Math.sin(longitude)
  charges[4 * at + 1] = r * Math.sin(latitude)
  charges[4 * at + 2] = r * c * Math.cos(longitude)
  charges[4 * at + 3] = charge
  weights[at] = weight
}

/**
 * Lays the field of the star `seed`: `activity`, 0 to 1, says how many regions stand and how strong the dipole is, `spots`
 * how wide a spot is against the Sun's, `source` the source surface. Regions stand at 13 to 29 degrees either side of the equator (Spoerer),
 * the leading pole nearer to it and of opposite signs north and south (Joy, Hale). Allocates nothing.
 */
export function laySunField (field: SunField, random: Random, seed: number, activity: number, spots: number, source: number) {
  random.state = streamSeed(seed, 'sun')
  field.source = source
  // The dipole is strongest when the regions are fewest: some 10 gauss at the poles, down to 1
  field.dipole = 1 + 9 * (1 - activity) ** 2
  let at = 0
  for (let k = 0; k < SUN_REGIONS; k++) {
    // Every number of a region is drawn whether it stands or not, so Activity adds regions and moves none. They crowd in
    // three nests, as the Sun's do for months at the same longitudes (Castenmiller, Zwaan and van der Zalm 1986)
    const north = k % 2 === 0 ? 1 : -1
    const latitude = north * (13 + 16 * nextRandom(random)) * DEGREE
    const nest = 360 * (Math.floor(k / 3) * 0.618034 % 1)
    const longitude = (nest + 17 * bell(random)) * DEGREE
    const size = 0.0050 + 0.0095 * nextRandom(random) ** 1.7
    const wide = 0.5 + size / 0.0145
    const apart = (0.060 + 0.055 * nextRandom(random)) * wide
    const lean = -0.45 * latitude * (0.2 + 1.8 * nextRandom(random)) + 0.35 * bell(random)
    const born = (k + 0.35) / SUN_REGIONS
    // At no activity none stands, the first, which grows from the start, too
    const stands = smooth(born - 0.12, born + 0.12, activity * 1.08) * Math.min(activity / 0.05, 1)
    // A spot grows at one field: its flux with its size's square, its charge as deep as it is wide. The depth has a floor
    // and the flux none, so a spot of no size has no field
    const broad = size * spots * Math.sqrt(stands)
    const deep = Math.max(broad, 1e-3)
    const flux = SPOT_GAUSS * broad * broad * north
    const cosLatitude = Math.cos(latitude)
    const put = (along: number, across: number, depth: number, share: number) => {
      const east = along * Math.cos(lean) - across * Math.sin(lean)
      const up = along * Math.sin(lean) + across * Math.cos(lean)
      place(field, at++, latitude + up, longitude + east / cosLatitude, 1 - depth, share * flux, stands)
    }
    // Ahead, one spot with a smaller one at its side and a patch; behind, a small spot in two unequal patches; among them a
    // patch of the wrong sign, which ties the loops into a tangle
    const side = nextRandom(random) * 2 * Math.PI
    const near = (1.9 + 0.9 * nextRandom(random)) * size
    const second = 0.22 + 0.25 * nextRandom(random)
    const follower = 0.20 + 0.25 * nextRandom(random)
    const wrong = 0.15 + 0.25 * nextRandom(random)
    const ahead = 0.15 + 0.45 * nextRandom(random)
    const pores = 0.10
    const behind = 1 + second + ahead + wrong + pores - follower
    const uneven = 0.3 + 0.4 * nextRandom(random)
    put(apart / 2, 0, deep, 1)
    put(apart / 2 + near * Math.cos(side), near * Math.sin(side), Math.sqrt(second) * deep, second)
    put(-apart / 2, 0.035 * wide * bell(random), Math.sqrt(follower) * deep, -follower)
    put(-apart / 2 + 0.05 * wide * bell(random), 0.05 * wide * bell(random), 0.020 + 0.012 * nextRandom(random), -behind * uneven)
    put(-apart / 2 - 0.03 * wide + 0.05 * wide * bell(random), 0.05 * wide * bell(random), 0.022 + 0.014 * nextRandom(random), -behind * (1 - uneven))
    put(apart / 2 + 0.05 * wide * bell(random), 0.045 * wide * bell(random), 0.018 + 0.012 * nextRandom(random), ahead)
    put(0.045 * wide * bell(random), 0.045 * wide * bell(random), 0.014 + 0.010 * nextRandom(random), wrong)
    // Pores about the two leading spots, to one side of the smaller and to the other, their field just short of an umbra's
    for (let pore = 0; pore < REGION_PORES; pore++) {
      const way = side + (pore % 2 === 0 ? 1 : -1) * (0.55 + 0.55 * nextRandom(random))
      const off = (1.9 + 0.55 * pore + 0.6 * nextRandom(random)) * size
      put(apart / 2 + off * Math.cos(way), off * Math.sin(way), 0.25 * deep * (0.8 + 0.5 * nextRandom(random)), pores / REGION_PORES)
    }
  }
  // What older regions left: wide weak patches everywhere, their sum nought, which part the quiet Sun into open and closed
  let sum = 0
  for (let k = 0; k < WIDE_CHARGES; k++) {
    const latitude = Math.asin(1.7 * nextRandom(random) - 0.85)
    const longitude = 2 * Math.PI * ((k * 0.618034 + 0.12 * nextRandom(random)) % 1)
    const gauss = (5 + 9 * nextRandom(random)) * (0.12 + 0.88 * activity)
    const depth = 0.12 + 0.20 * nextRandom(random)
    const charge = k === WIDE_CHARGES - 1 ? -sum : (k % 2 === 0 ? 1 : -1) * gauss * depth * depth
    sum += charge
    place(field, at++, latitude, longitude, 1 - depth, charge, 0)
  }
  field.count = at
}

/** The field at x, y, z, gauss, into `out`; past the source surface it runs straight out and falls by the square of the way */
export function sunField ({ charges, count, dipole, source }: SunField, x: number, y: number, z: number, out: Float64Array) {
  let r = Math.hypot(x, y, z)
  let thinned = 1
  if (r > source) {
    thinned = (source / r) ** 2
    x *= source / r
    y *= source / r
    z *= source / r
    r = source
  }
  // The dipole and its image: the potential m y (1 / r^3 - 1 / Rs^3), m so that the pole's own field is `dipole`
  const m = dipole / (2 + 1 / source ** 3)
  const inner = m / r ** 3
  let bx = 3 * inner * y * x / (r * r)
  let by = 3 * inner * y * y / (r * r) - inner + m / source ** 3
  let bz = 3 * inner * y * z / (r * r)
  for (let i = 0; i < count; i++) {
    const cx = charges[4 * i]
    const cy = charges[4 * i + 1]
    const cz = charges[4 * i + 2]
    const q = charges[4 * i + 3]
    const c = Math.hypot(cx, cy, cz)
    const k = source * source / (c * c)
    const near = q / Math.hypot(x - cx, y - cy, z - cz) ** 3
    const far = -q * source / c / Math.hypot(x - k * cx, y - k * cy, z - k * cz) ** 3
    bx += near * (x - cx) + far * (x - k * cx)
    by += near * (y - cy) + far * (y - k * cy)
    bz += near * (z - cz) + far * (z - k * cz)
  }
  out[0] = bx * thinned
  out[1] = by * thinned
  out[2] = bz * thinned
  return out
}

/** The potential whose slope down is that field, inside the source surface, where it is nought */
export function sunPotential ({ charges, count, dipole, source }: SunField, x: number, y: number, z: number) {
  const r = Math.hypot(x, y, z)
  const m = dipole / (2 + 1 / source ** 3)
  let sum = m * y * (1 / r ** 3 - 1 / source ** 3)
  for (let i = 0; i < count; i++) {
    const cx = charges[4 * i]
    const cy = charges[4 * i + 1]
    const cz = charges[4 * i + 2]
    const c = Math.hypot(cx, cy, cz)
    const k = source * source / (c * c)
    sum += charges[4 * i + 3] * (1 / Math.hypot(x - cx, y - cy, z - cz) - source / c / Math.hypot(x - k * cx, y - k * cy, z - k * cz))
  }
  return sum
}

/** The settings the passes take as they are, by the store's keys */
export const SUN_LOOK = [
  'sun', 'sunSeen', 'sunSeed', 'sunKelvin', 'sunLimb', 'sunGranules', 'sunCells', 'sunPenumbra', 'sunFaculae', 'sunTint', 'sunUneven', 'sunAir',
  'sunSoft', 'sunBands', 'sunLoops', 'sunStrands', 'sunNetwork', 'sunHoles', 'sunFilaments', 'sunCorona', 'sunCoronaHeight', 'sunRange', 'sunRays', 'sunSky'
] as const
export type SunLook = Record<typeof SUN_LOOK[number], number>

// What a frame hands the passes. The renderer lays `x`, `y` and `radius`, the disc's middle and radius on the target in
// device pixels, y down, from the disc's radius in the scene's own
export interface SunFrame {
  look: SunLook
  field: SunField
  /** The settings the field was laid from, so what is traced through it is laid anew with it */
  from: Float64Array
  random: Random
  /** The star's own axes: the way the picture's right, its up and the way to the camera point there */
  turn: Float64Array
  /** The time in a granule's lives */
  lives: number
  pacedDays: number
  /** Longitude, Days and Seed as the star was last aimed, which that turn counts from */
  aimed: Float64Array
  pacedLives: number
  /** The disc's radius, CSS pixels at the depth of the scene's middle before the zoom */
  reach: number
  x: number
  y: number
  radius: number
}

export function createSunFrame (): SunFrame {
  const look = {} as SunLook
  for (const key of SUN_LOOK) look[key] = 0
  return {
    look, field: createSunField(), from: new Float64Array(4).fill(NaN), random: createRandom(0), turn: new Float64Array([1, 0, 0, 0, 1, 0, 0, 0, 1]), lives: 0, pacedDays: 0, aimed: new Float64Array(3).fill(NaN),
    pacedLives: 0, reach: 0, x: 0, y: 0, radius: 1
  }
}

/** Days the Sun's middle latitudes take to turn once against the stars (Carrington) */
export const SUN_TURN_DAYS = 25.38

/**
 * The star's axes as the picture sees them, into `out`: right, up and toward the camera, each a way in the star's own
 * axes. `scene` is the turn from the scene's axes to the camera's, a row an axis (right, down, ahead); `longitude` and
 * `latitude`, radians, are the place of the star the resting camera faces, `roll` its north turned from up.
 */
export function laySunTurn (out: Float64Array, scene: ArrayLike<number>, longitude: number, latitude: number, roll: number) {
  for (let k = 0; k < 3; k++) {
    const flip = k === 0 ? 1 : -1
    // The picture's axis in the scene's, then with y up and z toward the camera
    const sx = flip * scene[3 * k]
    const sy = -flip * scene[3 * k + 1]
    const sz = -flip * scene[3 * k + 2]
    const x = sx * Math.cos(roll) + sy * Math.sin(roll)
    const up = sy * Math.cos(roll) - sx * Math.sin(roll)
    const y = up * Math.cos(latitude) + sz * Math.sin(latitude)
    const z = sz * Math.cos(latitude) - up * Math.sin(latitude)
    out[3 * k] = x * Math.cos(longitude) + z * Math.sin(longitude)
    out[3 * k + 1] = y
    out[3 * k + 2] = z * Math.cos(longitude) - x * Math.sin(longitude)
  }
}

/** Lays a frame's star, a stage of advance (scene.ts): `scale` how much larger it is seen than at the depth the camera rests at, `dt` the frame's seconds */
export function laySun (frame: SunFrame, state: SimulationSettings, scene: ArrayLike<number>, scale: number, shortSide: number, dt: number) {
  frame.look.sun = scale > 0 ? state.sun : 0
  const { aimed } = frame
  if (frame.look.sun <= 0) {
    aimed[0] = NaN
    return
  }
  frame.pacedDays += state.sunPace * dt
  frame.pacedLives += state.sunLife * dt
  // A view aimed anew, or a star that comes on, shows the place it names: the turn of its own begins again from there
  if (aimed[0] !== state.sunLongitude || aimed[1] !== state.sunClock || aimed[2] !== state.sunSeed) {
    aimed[0] = state.sunLongitude
    aimed[1] = state.sunClock
    aimed[2] = state.sunSeed
    frame.pacedDays = 0
  }
  for (let i = 0; i < SUN_LOOK.length; i++) frame.look[SUN_LOOK[i]] = state[SUN_LOOK[i]]
  const { from } = frame
  if (from[0] !== state.sunSeed || from[1] !== state.sunActivity || from[2] !== state.sunSpots || from[3] !== state.sunSource) {
    from[0] = state.sunSeed
    from[1] = state.sunActivity
    from[2] = state.sunSpots
    from[3] = state.sunSource
    laySunField(frame.field, frame.random, state.sunSeed, state.sunActivity, state.sunSpots, state.sunSource)
  }
  frame.reach = state.sunSize / 200 * shortSide * scale
  frame.lives = state.sunAge + frame.pacedLives
  const turned = (state.sunClock + frame.pacedDays) / SUN_TURN_DAYS * 360
  laySunTurn(frame.turn, scene, ((state.sunLongitude - turned) % 360) * DEGREE, state.sunTilt * DEGREE, state.sunRoll * DEGREE)
}
