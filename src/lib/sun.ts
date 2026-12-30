// A star seen near, a face a body of the star system's list wears (Face): the Sun as solar telescopes photograph it, and the
// giants whose faces have been imaged. Its place, its mass, its size, its heat and its Light are its row's (star_system.ts);
// here is its look, one for every body with the face: the magnetic field its spots, loops and streamers all follow, its limb,
// its turn. The passes' text is sun_glsl.ts and sun_corona.ts; sun_pass.ts makes and draws them.
//
// - The field: potential, in closed form (SunField, sunField). Each active region is ten magnetic charges a little
//   under the surface, plus and minus alike in sum, over a dipole along the star's axis. Past the source surface, Open
//   Field From radii out, the wind draws every line straight out (Schatten, Wilcox and Ness 1969; Altschuler and
//   Newkirk 1969). A charge q at c with its image, -q Rs / c at c Rs^2 / c^2, holds the potential at 0 on that sphere,
//   as an earthed ball does, so the field meets it square: those authors' boundary, with no sum of harmonics.
// - A spot is where the field is strong: umbra where the upright part passes UMBRA_GAUSS, penumbra out to where the
//   whole field falls under PENUMBRA_GAUSS.
// - What goes on in a spot keeps the granules' clock (SPOT_MOTION): its outline stands, as a spot's does for days.
// - Limb darkening by Eddington's grey atmosphere: a ray that meets the surface at cosine mu shows the heat at depth
//   mu, T^4 = 3/4 Teff^4 (mu + 2/3); each colour of it is a black body's (calm, sun_glsl.ts).
// - The white corona is there in white light always, a millionth of the face's light, and shows once a body of the list covers
//   the face (coronaShown).
//
// Simplifications (the operator's standing word, 09.12.2026, taken 26.12.2026):
// - The corona's light against its face's is a picture's, not a measure's (the same word, 28.12.2026): with the face bare it is
//   not drawn, and as the last half per cent of the face goes behind a body it comes up to the light an eclipse's picture shows
//   it in, where an eye by the Earth begins to see it, some fifteen seconds before totality. It leaves out the corona's true
//   millionth of the face. Stops holding while the face is bare and a picture is asked that holds both: a coronagraph's, which
//   covers the face by a disc, as a body of the list does. Nature's law costs nothing in time: the corona would be black beside
//   its face on any screen, or the face burnt white beside its corona.
// - The star turns as one body. The Sun's equator turns in 25 days and its poles in some 34 (Snodgrass and Ulrich
//   1990), so a region keeps its place only over a turn or two; nature's law would lay the field and its maps anew
//   every frame, some 20 ms of the card.
// - A spot's motion is noise carried at the speeds and for the lives observers measured (SPOT_MOTION), no flow solved (the same
//   word, 30.12.2026). It leaves out the spot's own growth and decay, so the field it sheds is not
//   taken from it (one of 10^22 maxwells would last a week or more), fibres that split or join, and any tie between a grain
//   and the cloud that passes it. Stops holding past a day or so of the granules' clock, some 180 lives, when a spot has
//   changed its outline, and over a Spot Flow of 4. Nature's law, the gas's convection in the field with its light, takes a
//   supercomputer hours for minutes of one spot.
// - The lines drawn over the face are the field's own; the waves on them and their swing are sums of plane waves in closed form, not
//   solved (the same word, 30.12.2026). Leaves out how the gas's heat and its waves' speed change by degrees (two
//   speeds, parted at one height), a second turning at the surface, the waves' steepening into shocks, and the true places of
//   a spot's sources, which chance sets here. Holds for the periods, the speeds and where waves meet
//   and stand; not for one named spot's pattern, nor past a wave's own strength near 1. Nature's law is a plasma's equations over the
//   spot, which no frame can run.
// - What moves in the far ultraviolet is put together from measured speeds, periods and lives (SKIN_MOTION, LOOP_MOTION), no gas solved
//   (the same word, 30.12.2026): the skin's threads are noise borne along the field, a loop's filling and draining is a set course of
//   its light, its waves are plane ones. Leaves out what heats a loop, so when it lights up is chance's; rain that falls down it in
//   clots; flashes bound to the network's own poles. Holds for how fast and how often each goes, at any Time Speed; past a day or
//   so, some 180 lives, a region would have changed its field, which stands here. Nature's law is a plasma's equations with their heat
//   and light over the whole corona, days of a supercomputer for hours of one region.
// - A prominence's spine is the nearest line where the upright field is nought at its height (laySpines), and which of those lines
//   hold gas is chance's (the same word, 30.12.2026). Leaves out the twist that holds the gas, and its eruption. Stops holding where one
//   line is watched for days. Nature's law follows the field's shear over weeks before.
// - The field has no currents: loops are not twisted, nothing erupts. Holds for a quiet region at every setting, never
//   for a flare or an eruption; nature's law steps a plasma's equations over the whole corona, which no frame can run.

import { createRandom, nextRandom, streamSeed, type Random } from './random'
import { hasFace } from './star_system'
import { GRANULE_LIFE_S, SUN_KM } from './units'
import type { SimulationSettings } from './simulation_presets'

const DEGREE = Math.PI / 180

/** A granule across, 1300 km middle to middle, in Sun radii */
export const SUN_GRANULE = 1300 / SUN_KM

/** The upright field at an umbra's edge, gauss (Jurcak and others 2018) */
export const UMBRA_GAUSS = 1867
/** The whole field at a penumbra's outer edge, gauss */
export const PENUMBRA_GAUSS = 900
// Gauss at a grown spot's middle; with its flux it sets the charge's depth
const SPOT_GAUSS = 3000

/** A speed in km/s as granules' widths in one of their lives */
const inGranules = (speed: number) => speed * GRANULE_LIFE_S / 1300
const inLives = (minutes: number) => minutes * 60 / GRANULE_LIFE_S

/**
 * What moves in a spot, lengths in granules' widths and times in their lives, so it keeps to a granule of any size:
 * - its bright grains: in toward the umbra over the inner three fifths of the fringe, out over the rest, for half an hour
 *   or so (Sobotka and Sutterlin 2001; Sobotka and Puschmann 2022). `parting`: the field between which the way turns, gauss;
 *   `grainLives`: from a grain's first light to its last, twice as long as it is seen by half
 * - the clouds of the flow out along the fibres (Evershed's): their speed (Shine and others 1994), how often one follows
 *   another, 8 to 25 minutes, and how far their light swells
 * - the umbra's dots, ten minutes or so
 * - the moat, the flow out from the fringe's edge that bears the granules, 0.88 km/s beside the spot and 0.2 some 12 000 km off
 *   (Strecker and Bello Gonzalez 2018). `moatField`: the spots' own field at its two ends, over the fringe's edge
 * - the magnetic elements the spot sheds: its field torn off at the fringe's edge a knot at a time and borne out through the lanes,
 *   1.8 km/s at first, for an hour or so, 4 to 24 of them an hour (Hagenaar and Shine 2005): so a
 *   spot loses its field. Each knot is seen as bright points in the lanes
 */
export const SPOT_MOTION = {
  grainsIn: inGranules(0.5), grainsOut: inGranules(0.75), parting: [1700, 1150], grainLives: inLives(60),
  clouds: inGranules(4), cloudEvery: inLives(15), cloudLight: 0.3,
  dotLives: inLives(20),
  moat: [inGranules(0.2), inGranules(0.88)], moatField: [0.35, 0.95], moatLives: inLives(60),
  sheds: [inGranules(0.6), inGranules(1.8)], shedLives: inLives(60), shedLight: 0.9
} as const

/**
 * The waves of a spot, slow magnetoacoustic ones that the field guides up its lines. Only those quicker than the gas's own
 * cutoff get up, and along a line that leans the pull is less, so the cutoff's period is longer by the cosine of its lean (Bel and
 * Leroy 1977): 3 minutes over the umbra, 5 and more over the fringe.
 * - `sources`: how far apart the places are that send them, by chance, one to a cell so wide; they stand `deep` under the surface,
 *   and from there a wave runs `under` it in every way at 20 km/s (Kang and others 2019), so a foot takes the sum of its
 *   neighbours' waves, each as late as it is far: they meet in crossed crests and in places that stand still
 * - `packet`: a source's train of waves, seen some 5 minutes (the same), rises and dies in twice that
 * - `speed`: a wave's own up a line, 13 km/s (Khomenko and Collados 2015), till at the height `turns`, 2 000 km, the gas grows hot at
 *   once (Felipe and others 2020): `above` it is sound's in half a million kelvins, 107 km/s
 */
export const SPOT_WAVES = {
  period: inLives(3), speed: inGranules(13), turns: 2000 / 1300, above: inGranules(107),
  under: inGranules(20), deep: 1600 / 1300, sources: 5, packet: inLives(10)
} as const

/**
 * The share of a wave's swing that turns back where the gas grows hot at once: at one pressure the gas's resistance to sound goes as
 * one over sound's speed, so of two gases with speeds a and b it is (b - a) / (b + a)
 */
export const TURNED_BACK = (SPOT_WAVES.above - SPOT_WAVES.speed) / (SPOT_WAVES.above + SPOT_WAVES.speed)

/**
 * How the lines swing, as loops of the corona are seen to all the time (Anfinogentov, Nakariakov and Nistico 2015): 170 km to a
 * side at the middle of a loop, its ends held, once in 1.08 s for each 1 000 km of its length (lives to a granule's width here). The
 * shortest they measured is 40 000 km long; a shorter one swings less by the square of its length, no measure's. `packet`: one swing's time
 * from rest to rest; `open`: the period on a line that comes down nowhere, along which the swing runs out
 */
export const LINE_SWING = { wide: 170 / 1300, least: 40000 / 1300, slow: 1.08 * 1.3 / GRANULE_LIFE_S, packet: inLives(40), open: inLives(5) } as const

const inRadii = (km: number) => km / SUN_KM
const FLASHES_APART = 0.014
const FLASHES_A_SECOND = 100
const FLASH_LONGEST_S = 200

/**
 * What moves on the star's skin in the far ultraviolet, lengths in the star's radii and times in granules' lives:
 * - its threads: gas runs along them, neighbours either way, at some 15 km/s, and each pattern of them is seen for some five
 *   minutes, as the fibrils of the quiet Sun are, in twice that from its first light to its last
 * - they swing across by waves of 20 km/s, once in five minutes (McIntosh and others 2011)
 * - its flashes, the "campfires": 400 to 4 000 km long, for 10 to 200 s, a hundred new ones each second on the whole Sun (Berghmans
 *   and others 2021). `apart`: the cube one of them stands in, `every`: how often one is lit there; `deep`: how far
 *   from the surface its place may lie for it to be seen, by which so many are; `flashLong`: half their length
 */
export const SKIN_MOTION = {
  lives: inLives(10), flow: inRadii(15 * GRANULE_LIFE_S), sway: inRadii(20 * 300 / (2 * Math.PI)), swayEvery: inLives(5),
  apart: FLASHES_APART, every: FLASH_LONGEST_S / GRANULE_LIFE_S, deep: FLASHES_A_SECOND * FLASH_LONGEST_S * FLASHES_APART ** 3 / (8 * Math.PI),
  flashLives: [10 / GRANULE_LIFE_S, FLASH_LONGEST_S / GRANULE_LIFE_S], flashLong: [inRadii(200), inRadii(2000)]
} as const

/**
 * What goes on in the loops over a region:
 * - each bundle is heated, fills from its feet, shines as it cools through the wavelength shown, then drains, its top dark first, and
 *   is heated again: once in half an hour to an hour and a half (`cycle`)
 * - waves run up them from both feet at 100 km/s, sound's speed there as it is seen, every three to five minutes, their light some 8 % of the loop's
 *   (De Moortel 2009), and die within some 20 000 km (`fades`)
 */
export const LOOP_MOTION = {
  cycle: [inLives(30), inLives(90)], speed: inRadii(100 * GRANULE_LIFE_S), waveEvery: [inLives(3), inLives(5)], waveLight: 0.08, fades: inRadii(20000)
} as const

/** Prominences: how many, and how high over the surface the field they lie by is read, radii: the height such gas is held at, 28 000 km */
export const SUN_PROMINENCES = 9
export const PROMINENCE_HEIGHT = 0.04
/** The places a prominence's spine is kept by, and how far they reach to a side, in halves of its body's length */
export const SPINE_PLACES = 17
export const SPINE_REACH = 1.5

/** The source surface, in the star's radii (Altschuler and Newkirk 1969) */
export const SOURCE_SURFACE = 2.5

/** The most active regions, the charges of each, and the wide weak ones that stand for the remains of older regions */
export const SUN_REGIONS = 9
export const REGION_CHARGES = 10
/** The last of them, which hold pores: too little flux to lay a penumbra round */
export const REGION_PORES = 3
/** The first of them, which make spots */
export const REGION_SPOTS = 3
export const WIDE_CHARGES = 14
export const SUN_CHARGES = SUN_REGIONS * REGION_CHARGES + WIDE_CHARGES

/** The star's magnetic field: `count` charges, each its place in the star's radii and its strength in gauss of a radius squared; the dipole's field at the poles, gauss; and how far out the source surface lies */
export interface SunField {
  charges: Float32Array
  /** How far each region stands, 0 to 1: the share of its grown flux, and of its lines (sunLineFragment) */
  stands: Float32Array
  /** The spines of its prominences (laySpines), SPINE_PLACES to each: the place on the star, and 1, or 0 past an end */
  spines: Float32Array
  count: number
  dipole: number
  source: number
}

export const createSunField = (): SunField => ({
  charges: new Float32Array(4 * SUN_CHARGES), stands: new Float32Array(SUN_REGIONS), spines: new Float32Array(4 * SUN_PROMINENCES * SPINE_PLACES), count: 0, dipole: 0, source: 2.5
})

const smooth = (from: number, to: number, x: number) => {
  const t = Math.min(Math.max((x - from) / (to - from), 0), 1)
  return t * t * (3 - 2 * t)
}

const bell = (random: Random) => nextRandom(random) + nextRandom(random) + nextRandom(random) - 1.5

// The star's axes: y north, z toward longitude 0, x a quarter turn on. `latitude` and `longitude` radians, `r` radii
// out
function place ({ charges }: SunField, at: number, latitude: number, longitude: number, r: number, charge: number) {
  const c = Math.cos(latitude)
  charges[4 * at] = r * c * Math.sin(longitude)
  charges[4 * at + 1] = r * Math.sin(latitude)
  charges[4 * at + 2] = r * c * Math.cos(longitude)
  charges[4 * at + 3] = charge
}

/**
 * Lays the field of the star `seed`. `activity`, 0 to 1: how many regions stand and how strong the dipole is; `spots`:
 * a spot's width against the Sun's; `source`: the source surface. Regions stand 13 to 29 degrees either side of the
 * equator (Spoerer), the leading pole nearer to it, its sign opposite north and south (Joy, Hale). Allocates nothing.
 */
export function laySunField (field: SunField, random: Random, seed: number, activity: number, spots: number, source: number) {
  random.state = streamSeed(seed, 'sun')
  field.source = source
  // Gauss at the poles, strongest when the regions are fewest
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
    field.stands[k] = stands
    // A spot grows at one field: flux as size^2, charge as deep as it is wide. The depth has a floor, the flux none: a
    // spot of no size has no field
    const broad = size * spots * Math.sqrt(stands)
    const deep = Math.max(broad, 1e-3)
    const flux = SPOT_GAUSS * broad * broad * north
    const cosLatitude = Math.cos(latitude)
    const put = (along: number, across: number, depth: number, share: number) => {
      const east = along * Math.cos(lean) - across * Math.sin(lean)
      const up = along * Math.sin(lean) + across * Math.cos(lean)
      place(field, at++, latitude + up, longitude + east / cosLatitude, 1 - depth, share * flux)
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
    // Pores about the two leading spots, on either side of the smaller one, their field just short of an umbra's
    for (let pore = 0; pore < REGION_PORES; pore++) {
      const way = side + (pore % 2 === 0 ? 1 : -1) * (0.55 + 0.55 * nextRandom(random))
      const off = (1.9 + 0.55 * pore + 0.6 * nextRandom(random)) * size
      put(apart / 2 + off * Math.cos(way), off * Math.sin(way), 0.25 * deep * (0.8 + 0.5 * nextRandom(random)), pores / REGION_PORES)
    }
  }
  // The wide charges, summing to 0, part the quiet Sun into open and closed
  let sum = 0
  for (let k = 0; k < WIDE_CHARGES; k++) {
    const latitude = Math.asin(1.7 * nextRandom(random) - 0.85)
    const longitude = 2 * Math.PI * ((k * 0.618034 + 0.12 * nextRandom(random)) % 1)
    const gauss = (5 + 9 * nextRandom(random)) * (0.12 + 0.88 * activity)
    const depth = 0.12 + 0.20 * nextRandom(random)
    const charge = k === WIDE_CHARGES - 1 ? -sum : (k % 2 === 0 ? 1 : -1) * gauss * depth * depth
    sum += charge
    place(field, at++, latitude, longitude, 1 - depth, charge)
  }
  field.count = at
}

/** Gauss, into `out`; past the source surface it runs straight out and falls as 1 / r^2 */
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
  // The dipole and its image: potential m y (1 / r^3 - 1 / Rs^3), m making the pole's field `dipole`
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

/**
 * The upright part of sunField at the height prominences are held at, over the place `x, y, z` of the surface: into `out` how it
 * climbs along the surface, gauss a radius, and last itself, gauss
 */
export function heldField ({ charges, count, dipole, source }: SunField, x: number, y: number, z: number, out: Float64Array) {
  const high = 1 + PROMINENCE_HEIGHT
  const poles = dipole * (2 / high ** 3 + 1 / source ** 3) / (2 + 1 / source ** 3)
  let whole = poles * y
  let gx = -poles / high * y * x
  let gy = poles / high * (1 - y * y)
  let gz = -poles / high * y * z
  for (let i = 0; i < count; i++) {
    const cx = charges[4 * i]
    const cy = charges[4 * i + 1]
    const cz = charges[4 * i + 2]
    const image = source * source / (cx * cx + cy * cy + cz * cz)
    // The charge, then its image
    for (let k = 1, q = charges[4 * i + 3]; ; k = image, q *= -Math.sqrt(image)) {
      const dx = high * x - k * cx
      const dy = high * y - k * cy
      const dz = high * z - k * cz
      const square = dx * dx + dy * dy + dz * dz
      const up = dx * x + dy * y + dz * z
      const pull = q / (square * Math.sqrt(square))
      whole += pull * up
      const climbs = pull * (1 / high - 3 * up / square)
      gx += climbs * (dx - up * x)
      gy += climbs * (dy - up * y)
      gz += climbs * (dz - up * z)
      if (k !== 1) break
    }
  }
  out[0] = gx
  out[1] = gy
  out[2] = gz
  out[3] = whole
  return out
}

// A place on the star and the field held over it, and the way the spine went last
const spot = new Float64Array(3)
const held = new Float64Array(4)
const went = new Float64Array(3)
// The longest step to the line at once, how near it counts as on it, and how far from where chance put it a prominence may go, radii
const LONGEST = 0.08
const ON_LINE = 1e-4
const LED = 0.45
// How far apart two of them stand at least, and the sharpest the line may turn from one place to the next, its cosine
const APART = 0.3
const SHARPEST = 0.75
const PROMINENCE_TRIES = 12

function onto () {
  const long = Math.sqrt(spot[0] * spot[0] + spot[1] * spot[1] + spot[2] * spot[2])
  spot[0] /= long
  spot[1] /= long
  spot[2] /= long
}

/** Moves `spot` over the surface to where the upright field held over it is nought; whether it came there */
function toNeutral (field: SunField, steps: number) {
  for (let i = 0; i < steps; i++) {
    heldField(field, spot[0], spot[1], spot[2], held)
    const climbs = Math.sqrt(held[0] * held[0] + held[1] * held[1] + held[2] * held[2]) + 1e-9
    const away = held[3] / climbs
    if (Math.abs(away) < ON_LINE) return true
    const step = Math.min(Math.max(away, -LONGEST), LONGEST) / climbs
    for (let k = 0; k < 3; k++) spot[k] -= step * held[k]
    onto()
  }
  return false
}

/**
 * Lays the spines of the star's prominences along the lines where its field turns from out to in, as the Sun's all lie (Babcock and
 * Babcock 1955): chance gives a place in the latitudes they stand in and a length, and the spine is the nearest such line, followed both ways.
 * One that finds none is left out. Allocates nothing.
 */
export function laySpines (field: SunField, random: Random, seed: number) {
  random.state = streamSeed(seed, 'sun prominences')
  const { spines } = field
  spines.fill(0)
  const middle = SPINE_PLACES >> 1
  for (let group = 0; group < SUN_PROMINENCES; group++) {
    const first = 4 * SPINE_PLACES * group
    const step = 2 * SPINE_REACH * spanOf(random) / (SPINE_PLACES - 1)
    let found = false
    for (let tries = 0; tries < PROMINENCE_TRIES && !found; tries++) {
      const latitude = (group % 2 === 0 ? 1 : -1) * (0.25 + 0.75 * nextRandom(random))
      const longitude = 2 * Math.PI * (group + nextRandom(random)) / SUN_PROMINENCES
      const x = spot[0] = Math.cos(latitude) * Math.sin(longitude)
      const y = spot[1] = Math.sin(latitude)
      const z = spot[2] = Math.cos(latitude) * Math.cos(longitude)
      found = toNeutral(field, 24) && (spot[0] - x) ** 2 + (spot[1] - y) ** 2 + (spot[2] - z) ** 2 < LED * LED
      for (let other = 0; other < group && found; other++) {
        const at = 4 * (SPINE_PLACES * other + middle)
        found = spines[at + 3] === 0 || (spot[0] - spines[at]) ** 2 + (spot[1] - spines[at + 1]) ** 2 + (spot[2] - spines[at + 2]) ** 2 > APART * APART
      }
    }
    if (!found) continue
    const begin = first + 4 * middle
    for (let k = 0; k < 3; k++) spines[begin + k] = spot[k]
    spines[begin + 3] = 1
    for (let side = -1; side <= 1; side += 2) {
      for (let k = 0; k < 3; k++) spot[k] = spines[begin + k]
      let goes = true
      for (let i = 1; i <= middle; i++) {
        const at = begin + 4 * side * i
        if (goes) {
          heldField(field, spot[0], spot[1], spot[2], held)
          // Along the line, the way it went
          const wx = side * (spot[1] * held[2] - spot[2] * held[1])
          const wy = side * (spot[2] * held[0] - spot[0] * held[2])
          const wz = side * (spot[0] * held[1] - spot[1] * held[0])
          const long = Math.sqrt(wx * wx + wy * wy + wz * wz) + 1e-9
          goes = i === 1 || (wx * went[0] + wy * went[1] + wz * went[2]) / long > SHARPEST
          went[0] = wx / long
          went[1] = wy / long
          went[2] = wz / long
        }
        if (goes) {
          for (let k = 0; k < 3; k++) spot[k] += step * went[k]
          onto()
          goes = toNeutral(field, 6)
        }
        const from = at - 4 * side
        for (let k = 0; k < 3; k++) spines[at + k] = goes ? spot[k] : spines[from + k]
        spines[at + 3] = goes ? 1 : 0
      }
    }
  }
}
// Half the length of a prominence's body, radii: 50 000 to 170 000 km
const spanOf = (random: Random) => 0.07 + 0.17 * nextRandom(random)

/** The settings the passes take as they are, by the store's keys */
export const SUN_LOOK = [
  'sunSeen', 'sunSeed', 'sunLimb', 'sunGranules', 'sunCells', 'sunPenumbra', 'sunFaculae', 'sunTint', 'sunUneven', 'sunAir',
  'sunSoft', 'sunBands', 'sunFlow', 'sunWaves', 'sunShed', 'sunFieldLines', 'sunFieldCount', 'sunFieldWaves', 'sunFieldReflection', 'sunFieldSway', 'sunFieldUnder', 'sunPolarity', 'sunLoops', 'sunStrands', 'sunNetwork', 'sunHoles', 'sunFilaments', 'sunCorona', 'sunCoronaHeight', 'sunRange', 'sunRays', 'sunStir', 'sunSparks', 'sunLoopWaves'
] as const
export type SunLook = Record<typeof SUN_LOOK[number], number>

/** How far out, in the star's radii, anything round it is drawn: the white corona, whose lines end there (sunLineFragment) */
export const SUN_REACH_MOST = 6.5
/** The heat of a near star whose row gives none (Temperature 0), kelvin: the Sun's */
export const SUN_KELVIN = 5772

// What a frame hands the passes of every star with the face
export interface SunFrame {
  /** Whether the list has a body with the face */
  on: boolean
  look: SunLook
  field: SunField
  /** The settings the field was laid from: what is traced through it is laid anew with it */
  from: Float64Array
  random: Random
  /** The time in a granule's lives */
  lives: number
  pacedDays: number
  /** Longitude, Days and Seed as the star was last aimed, which pacedDays counts from */
  aimed: Float64Array
  pacedLives: number
  /** The place of the star the resting camera faces and its north turned from up, radians: the longitude has the days in it */
  longitude: number
  latitude: number
  roll: number
}

export function createSunFrame (): SunFrame {
  const look = {} as SunLook
  for (const key of SUN_LOOK) look[key] = 0
  return {
    on: false, look, field: createSunField(), from: new Float64Array(4).fill(NaN), random: createRandom(0), lives: 0, pacedDays: 0, aimed: new Float64Array(3).fill(NaN),
    pacedLives: 0, longitude: 0, latitude: 0, roll: 0
  }
}

/** Days the Sun's middle latitudes take to turn once against the stars (Carrington) */
export const SUN_TURN_DAYS = 25.38

/**
 * Into `out`: the picture's right, up and toward the camera, each in the star's own axes. `scene`: the turn from the
 * scene's axes to the camera's, a row an axis (right, down, ahead); `longitude` and `latitude`, radians: the place of
 * the star the resting camera faces; `roll`: its north turned from up.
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

const seenTurn = new Float64Array(9)
/**
 * Into `out`: where a near star's own three directions point in the camera's frame (right, down, ahead), three numbers each, as
 * SystemImage.turned has them; `pose`: the camera's axes in the scene, a row each; `aside`: radians it is turned on from the way the
 * look is aimed, so two such stars of one list are no twins
 */
export function laySunAxes (out: Float32Array, frame: SunFrame, pose: ArrayLike<number>, aside: number) {
  laySunTurn(seenTurn, pose, frame.longitude + aside, frame.latitude, frame.roll)
  for (let k = 0; k < 3; k++) {
    out[3 * k] = seenTurn[k]
    out[3 * k + 1] = -seenTurn[3 + k]
    out[3 * k + 2] = -seenTurn[6 + k]
  }
}

/** The share of a disc of the radius `star` that another of the radius `other` covers, their middles `apart` (discsOver of system_shaders.ts) */
export function discsOver (star: number, other: number, apart: number) {
  if (apart >= star + other) return 0
  if (apart <= Math.abs(star - other)) return other >= star ? 1 : (other * other) / (star * star)
  const a = Math.acos(Math.min(Math.max((apart * apart + star * star - other * other) / (2 * apart * star), -1), 1))
  const b = Math.acos(Math.min(Math.max((apart * apart + other * other - star * star) / (2 * apart * other), -1), 1))
  const kite = 0.5 * Math.sqrt(Math.max((star + other - apart) * (apart + star - other) * (apart + other - star) * (apart + star + other), 0))
  return Math.min(Math.max((star * star * a + other * other * b - kite) / (Math.PI * star * star), 0), 1)
}

// The share of the face left bare at which an eye by the Earth begins to see the corona: a crescent 7.5 of the disc's 1920
// seconds of arc wide, which the Moon takes fifteen seconds over
const BARE = 0.005
/** How much of the white corona shows, 0 to 1, by the share of the face no body covers (the simplification above) */
export const coronaShown = (bare: number) => {
  const left = Math.max(1 - bare / BARE, 0)
  return left * left * (3 - 2 * left)
}

/** A stage of advance (scene.ts), before the list's bodies are laid; `dt`: the frame's seconds */
export function laySun (frame: SunFrame, state: SimulationSettings, dt: number) {
  frame.on = hasFace(state.starSystem, 'sun')
  const { aimed } = frame
  if (!frame.on) {
    aimed[0] = NaN
    return
  }
  frame.pacedDays += state.sunPace * dt
  frame.pacedLives += state.sunLife * dt
  // Aimed anew, or coming on, the star shows the place named: its own turn starts again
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
    laySpines(frame.field, frame.random, state.sunSeed)
  }
  frame.lives = state.sunAge + frame.pacedLives
  const turned = (state.sunClock + frame.pacedDays) / SUN_TURN_DAYS * 360
  frame.longitude = ((state.sunLongitude - turned) % 360) * DEGREE
  frame.latitude = state.sunTilt * DEGREE
  frame.roll = state.sunRoll * DEGREE
}
