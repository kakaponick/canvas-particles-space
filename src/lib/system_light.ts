// What a frame hands the passes that draw a star system's bodies (system_pass.ts, system_shaders.ts): for each of a hole's
// two images of each body where it stood when that image's light left it, how it moved there, how its light is shifted,
// the stars that light it as they stood when their light left them, and which body may stand before which star.
//
// - Where a body stood. The light the camera sees now left it T(x) before, T the light's time along that image's own ray,
//   counted from the light that left the pivot, as the field's matter's is (step_retarded.ts).
//   The card solves that time by the field's own text (lightDelay, in the body's vertex shader); here a near guess of it
//   (lightGuess) says how long ago to take the place, and the card carries the body on by its speed over what is left.
//   A place `t` of the system's time away is its orbit's, carried by Kepler's law (conic): the bodies are paired by who
//   is held by whom (pairUp), each pair turning about its own middle, and each goes round the centre and all that is
//   nearer the centre than itself (Jacobi's coordinates, layRounds), whose mass carries the centre the other way.
//   A simplification, taken as recommended (the operator's standing word of 09.12.2026, 26.12.2026). What it leaves out:
//   what relativity adds to Kepler's orbit over the delay, the hole's spin, a pair's two holes taken as one mass at
//   their middle, the pull of one that goes round the centre on another beyond that of a mass at the middle of all
//   inside, and Pull Falloff, Relativity and Far Clock off nature's. Where it stops holding, by the law "A body is
//   drawn where its light left it" (a tenth of r_s is some 3 px at the defaults, 1080p): on a round orbit from 5
//   shadow radii out it leaves 0.01 r_s, on one of the eccentricity 0.6 from 2.5 out 0.03, 2.5 out round a hole of Spin
//   0.9 0.06, for a moon half an r_s from its world 0.09, for a world outside two heavy stars 0.17; at the second image,
//   whose light is older, 0.3 at most. What nature's law would cost: the whole system stepped back by its own law, some 15 us a
//   step for five bodies and some ten steps a frame, a hundred for a close moon.
// - The light a world is given (shine). A star of the light `light`, the radius R and the heat T throws light R^2 light
//   Y(T) over the square of the distance, Y the brightness of a black body to the eye. A photograph holds a star's face or
//   what it lights, not both: a sunlit Earth is some 1e-5 of the Sun's face. So what the worlds are given is counted by
//   an exposure of its own, 1 for the list's brightest star at the least Closest of the dark bodies that go round it, or
//   round the centre where none does.
//   A simplification, taken as recommended (the operator's standing word of 09.12.2026, 26.12.2026). What it leaves out:
//   nature's ratio of a world's light to its star's face. Where it stops holding: everywhere the two are compared; one
//   world beside another, and one place of an orbit beside another, are nature's. What nature's law would cost: nothing
//   in time, and every world black beside its star on any screen.
// - How a body's own mass bends the light of its face. A ray that leaves the ground of a ball of the radius R and the
//   Schwarzschild radius r_s at the sine s from the zenith passes the middle afar at s R / sqrt(1 - r_s / R): so large the
//   ball is seen (facedRadius), and some of its far side shows round its limb (faceTurn of system_shaders.ts). Inside its
//   photon sphere, 1.5 r_s, no ray past that sphere's own impact gets away, and that is its size. The sky beside it is bent
//   by the same mass (system_lens.ts), and meets it there.
// - A body in a hole's stead (Stands) is that hole's mass with a surface in its horizon's place: it stands where the hole is
//   seen (HoleCarried of camera_pose.ts), moves as it does and is seen from the camera its lens is (seenU), so its rim lies
//   where the hole's own rays graze it. Its surface is Radius of the main hole's shadow radii, as that hole stands now, and no
//   deeper than the photon sphere (steadDepth of hole_stead.ts, with that simplification's three facts).
// - A planet's own sun (Sun Across, Sun Up of the Planet category) lights every world of a list that has a planet and no star, from
//   as far off as gives it the Earth's Sun's size: it stands in each world's own place of the table of stars (OWN_SUN_AWAY).
// - A body that a hole or another body took is drawn until the light it gave off before has come (Kept).
//
// Lengths are in the main hole's Schwarzschild radii before it grew, times in r_s / c, speeds in light's, G M a half of
// the mass in the hole's, as system_motion.ts's. The camera's frame is its right, its down and ahead of it. Nothing is
// allocated in a frame.
import { STAR_WHITE, lightLuma, starLight } from './black_body'
import { motionBluer } from './camera_motion'
import { NO_SHADOW, pastBall } from './centre'
import { tiltPlane } from './companion'
import { measureEarth, sunOfEarth, type EarthFrame } from './earth'
import { steadDepth, steadRim } from './hole_stead'
import { kerrLapse } from './kerr_orbit'
import { createSceneColor, readSceneColor, type SceneColor } from './scene_color'
import { NO_PULSAR } from './scene_measure'
import { SCREEN_GAMMA, grownPerPixel, heldStill, kerrSeen } from './shift_light'
import { SYSTEM_MOST, isWorld, readStarSystem, type SystemBody } from './star_system'
import { createNeutronLaid, createStarLean, equatorSpeed, layNeutronFace, meanHeat, periodSpeed, type NeutronLaid, type StarLean } from './star_surface'
import { SUN_KELVIN, SUN_REACH_MOST, createSunFrame, discsOver, laySunAxes, type SunFrame } from './sun'
import { createSystemLens } from './system_lens'
import { FEEDS_CENTRE, FEEDS_NONE, createDonorsLaid, lobeShare, type DonorsLaid } from './donor'
import { STANDS_FIRST, STEAD_MAIN, TAKEN_BODY, TAKEN_NONE, bodyRadius, fedBy, type StarSystem, type SystemHoles } from './system_motion'
import { updateStarLean, type Magnetosphere } from './magnetosphere'
import { createBeamLaid, layPulsarBeams, measurePulsar, type BeamLaid } from './pulsar_beam'
import { PLANETS_AT_REST, createPlanetLook, layPlanetLook, sunOfPlanets, turnPlanet, type PlanetLook, type PlanetSky } from './planet_turn'
import { CRITICAL_IMPACT, DEGREE, PHOTON_SPHERE, REFERENCE_FPS, SHADOW_RADII, holeWell, leastCapture } from './units'
import type { SimulationSettings } from './simulation_presets'
import type { StepSettings } from './particle_simulation'

/** The two images of a body: the one its light makes the short way round a hole, and the long way round. */
export const SYSTEM_IMAGES = 2
/** The spots of a star, four numbers each: the way to its middle on the star and its radius, radians. */
export const SYSTEM_SPOTS = 8
// How fast a body turns about its own axis, a share of the rate it would fly apart at: the Earth's 0.06, between the
// Sun's 0.004 and Jupiter's 0.3
const TURN_SHARE = 0.06
// The least mass a turn is worked out by, so a body of none turns too
const TURN_MASS = 1e-4
// How far a body's axis leans from its orbit's, degrees, at most: the Earth's 23
const LEAN_MOST = 25
// A pair of bodies holds together where the two pull each other this many times as hard as the centre pulls them apart
// (Hill's 1), and the bodies that carry the centre with them weigh at least this share of the whole: a lighter one's
// share of the way it goes while its light is on its way is some hundredth of r_s
const HELD = 1
const CARRIES = 3e-3
// How far off a planet's own sun stands, r_s, and the sine of half the angle it is seen under, the Sun's from the Earth
const OWN_SUN_AWAY = 1e5
const OWN_SUN_SINE = 0.00465
// The nearest the camera sees a body, a share of the pivot's distance: past it the picture's plane is nothing's
export const SYSTEM_NEAR = 0.02

// Where a thing stands among those on one ray of the camera, as the depth buffer orders them (clip space, -1 the
// nearest), which the bodies, the field's strokes and the lines are all drawn by while a system is. A ray meets what it
// shows the short way round a hole first, in the order of its distance, and past that what it shows the long way round,
// the nearer the less it still has to turn: the angle round the hole from the camera's way, which falls from a half turn
// to none
export const ORDER_GLSL = `  float rayOrder (float away, float near) {
    return away > near ? -near / away : -1.0;
  }
  float roundOrder (vec3 from, vec3 hole) {
    return 1.0 - acos(clamp(-dot(from, hole) / max(length(from) * length(hole), 0.000001), -1.0, 1.0)) / 3.14159265;
  }
`

// Of a body at one image, four floats each: its place in the camera's frame and the radius it is seen at (facedRadius); its
// speed and how long ago of the light's time it is taken; its own motion as who stands still beside it counts it and the
// doublings of its light's shift that are the same all over it; and that observer's own speed round a spinning hole
export interface SystemImage {
  // Those drawn, farthest first, and how many
  count: number
  order: Uint8Array
  place: Float32Array[]
  speed: Float32Array[]
  motion: Float32Array[]
  observer: Float32Array[]
  // Its own well, three floats: its Schwarzschild radius over its radius, the sine from the zenith its limb's light leaves at,
  // and its radius
  well: Float32Array[]
  // How it is turned: where its own three directions point in the camera's frame, three numbers each; a planet's, its map's (turnPlanet)
  turned: Float32Array[]
  // The others as it sees them, their places from its middle and the radii they are seen at (0: not there), and what each star
  // throws on it at a distance of 1, over a black body's light, and the heat it is seen there at, two floats a body; which
  // of the others may stand before a star; a planet's own sun stands in the world's own place
  others: Float32Array[]
  shine: Float32Array[]
  shades: Int32Array
  // Its face as a neutron star's, where it is one
  neutron: NeutronLaid[]
  // How large it is on the picture, or the ring it is drawn out into, CSS pixels: how finely it is cut; 1 where what the
  // composite draws at the centre stands before it
  size: Float32Array
  behind: Uint8Array
  // 1 where it goes over another body on the picture; 1 where it is drawn by straight rays, standing before the holes and too near the
  // camera for its lattice to be carried by theirs; the share of its face no nearer body covers, and how many of its radii of room
  // there is round it before the camera's plane, which a near star reads (sun_pass.ts); and 1 where its gas goes over a body behind the centre
  // while it stands before it
  over: Uint8Array
  straight: Uint8Array
  bare: Float32Array
  room: Float32Array
  veils: Uint8Array
}

// What each body was while it was there (keep): its place, its motion, its mass, its radius and its look; the clock it was
// taken at (NaN while it is there), what took it, and where it then stood and moved from the body that did; and the mass,
// the radius and the look it had before it took another in, till when
interface Kept {
  laid: number
  written: string
  state: Float64Array
  mass: Float64Array
  radius: Float64Array
  look: Int8Array
  gone: Float64Array
  by: Int8Array
  from: Float64Array
  massWas: Float64Array
  radiusWas: Float64Array
  lookWas: Int8Array
  changed: Float64Array
  // The clock the state was kept at; each body's axis in the scene's frame and a direction square to it, and 1 for one that
  // goes round another world
  clock: number
  axes: Float64Array
  moon: Uint8Array
}

/** The faces a body is drawn by, as a frame holds them (SystemFrame.faces): its Temperature's, or a program of its own. */
export const FACE_PLAIN = 0
export const FACE_NEUTRON = 1
/** A neighbour star with someone to feed: the pair's own pass draws it (donor_pass.ts), and the bodies' its ground alone, which hides what stands behind */
export const FACE_DONOR = 2
export const FACE_PLANET = 3
export const FACE_SUN = 4
/** The real Earth, which a painter of its own paints (chooseGlobe): the bodies' programs draw nothing of it. One beside it wears a planet's map */
export const FACE_GLOBE = 5

export interface SystemFrame {
  // How many bodies the system has while it is drawn; 0 costs nothing
  shown: number
  // The length the places are counted in, CSS pixels at the pivot's distance; the light's time from the pivot (pivotAway of
  // StepSettings); and the nearest the camera sees
  unit: number
  shared: number
  near: number
  // The settings the faces are drawn by
  brightness: number
  fill: number
  detail: number
  images: SystemImage[]
  // Each body's face: its ground's colour in light and its heat (0: a world); its own light, its seed, whether it goes
  // round another world and how wet it looks, by how much bluer than red its colour is; and a star's spots
  ground: Float32Array[]
  face: Float32Array[]
  spots: Float32Array[]
  // Which program draws it (FACE_PLAIN and those beside it), and the heat its light goes by, a star's or a neutron star's mean (0: a world)
  faces: Uint8Array
  // Which hole's stead it stands in (STEAD_MAIN, STEAD_SECOND of system_motion.ts; 0: none)
  steads: Int8Array
  heats: Float64Array
  // How far a neutron star's field leans, each its own (StarLean)
  leans: StarLean[]
  // What its planets wear
  planet: PlanetLook
  // The radio beams of each neutron star (pulsar_beam.ts), drawn for the first image alone, how many have any, and their colour as
  // light; the plane through the centre that parts what lies before it from what lies behind, above 0 before (a way and a
  // number, from the camera); and how far off the farthest hole is
  beams: BeamLaid[]
  beaming: number
  beamColor: Float32Array
  // The camera's own motion (layCameraMotion), which shifts the beams' light by the ray
  motion: Float32Array
  parts: Float32Array
  round: number
  // Whom each neighbour star feeds (fedBy of system_motion.ts) and which body stands in the main hole's stead (-1: none); where each body
  // and past them the centre is seen, six numbers from the camera, its place and its speed by the system's clock, and whether its
  // light still comes: of one behind the camera too, whose gas may stand before it; and the pairs laid from them (layDonors)
  fedBy: Int8Array
  atCentre: number
  seen: Float64Array
  there: Uint8Array
  donors: DonorsLaid
  // What the sky's light is bent by on its way past them (createSystemLens of system_lens.ts)
  lens: Float32Array
  // The look of its near stars (sun.ts), laid before the bodies are
  sun: SunFrame
  kept: Kept
}

const floats = (many: number) => Array.from({ length: SYSTEM_MOST }, () => new Float32Array(many))
const createImage = (leans: StarLean[]): SystemImage => ({
  count: 0, order: new Uint8Array(SYSTEM_MOST), place: floats(4), speed: floats(4), motion: floats(4), observer: floats(4), well: floats(3), turned: floats(9),
  others: floats(4 * SYSTEM_MOST), shine: floats(2 * SYSTEM_MOST), shades: new Int32Array(SYSTEM_MOST), size: new Float32Array(SYSTEM_MOST),
  behind: new Uint8Array(SYSTEM_MOST), neutron: leans.map(createNeutronLaid),
  over: new Uint8Array(SYSTEM_MOST), straight: new Uint8Array(SYSTEM_MOST), bare: new Float32Array(SYSTEM_MOST).fill(1), room: new Float32Array(SYSTEM_MOST),
  veils: new Uint8Array(SYSTEM_MOST)
})

export const createSystemFrame = (leans = Array.from({ length: SYSTEM_MOST }, createStarLean)): SystemFrame => ({
  shown: 0, unit: 1, shared: 0, near: 0, brightness: 1, fill: 0, detail: 0, images: Array.from({ length: SYSTEM_IMAGES }, () => createImage(leans)), ground: floats(4), face: floats(4),
  spots: floats(4 * SYSTEM_SPOTS), faces: new Uint8Array(SYSTEM_MOST), steads: new Int8Array(SYSTEM_MOST), heats: new Float64Array(SYSTEM_MOST), leans, planet: createPlanetLook(),
  beams: Array.from({ length: SYSTEM_MOST }, createBeamLaid), beaming: 0, beamColor: new Float32Array(3), motion: new Float32Array(4), parts: new Float32Array(4), round: 0,
  fedBy: new Int8Array(SYSTEM_MOST).fill(FEEDS_NONE), atCentre: -1, seen: new Float64Array(6 * (SYSTEM_MOST + 1)), there: new Uint8Array(SYSTEM_MOST), donors: createDonorsLaid(),
  lens: createSystemLens(),
  sun: createSunFrame(),
  kept: {
    laid: 0, written: '', state: new Float64Array(6 * SYSTEM_MOST), mass: new Float64Array(SYSTEM_MOST), radius: new Float64Array(SYSTEM_MOST),
    look: new Int8Array(SYSTEM_MOST), gone: new Float64Array(SYSTEM_MOST).fill(NaN), by: new Int8Array(SYSTEM_MOST), from: new Float64Array(6 * SYSTEM_MOST),
    massWas: new Float64Array(SYSTEM_MOST), radiusWas: new Float64Array(SYSTEM_MOST), lookWas: new Int8Array(SYSTEM_MOST), changed: new Float64Array(SYSTEM_MOST).fill(NaN),
    clock: 0, axes: new Float64Array(6 * SYSTEM_MOST), moon: new Uint8Array(SYSTEM_MOST)
  }
})

// ---- Where a body stood ----

/**
 * The place and the speed (`from`, six numbers from `at`) of a body about what it goes round, `strength` their G M
 * together, carried `t` along their orbit by Kepler's law, into `out` (six numbers): whatever its shape, in the variable s
 * that runs by dt = r ds (Stumpff's), solved by Laguerre's steps.
 */
export function conic (from: ArrayLike<number>, at: number, strength: number, t: number, out: Float64Array) {
  const x = from[at]
  const y = from[at + 1]
  const z = from[at + 2]
  const vx = from[at + 3]
  const vy = from[at + 4]
  const vz = from[at + 5]
  const r = Math.sqrt(x * x + y * y + z * z)
  if (t === 0 || !(strength > 0) || !(r > 0)) {
    out[0] = x + vx * t
    out[1] = y + vy * t
    out[2] = z + vz * t
    out[3] = vx
    out[4] = vy
    out[5] = vz
    return
  }
  const eta = x * vx + y * vy + z * vz
  // Twice the energy it lacks to leave: below 0 it leaves
  const beta = 2 * strength / r - (vx * vx + vy * vy + vz * vz)
  const zeta = strength - beta * r
  let left = t
  if (beta > 0) {
    // Whole turns come back to where they began
    const round = 2 * Math.PI * strength / (beta * Math.sqrt(beta))
    left -= Math.round(left / round) * round
  }
  let s = left / r
  let g1 = 0
  let g2 = 0
  let g3 = 0
  let away = r
  for (let round = 0; round < CONIC_ROUNDS; round++) {
    let g0: number
    const q = beta * s * s
    if (Math.abs(q) < 0.01) {
      // Their series, where the closed forms are small differences
      g3 = s * s * s / 6 * (1 - q / 20 * (1 - q / 42 * (1 - q / 72)))
      g2 = s * s / 2 * (1 - q / 12 * (1 - q / 30 * (1 - q / 56)))
      g1 = s - beta * g3
      g0 = 1 - beta * g2
    } else {
      const root = Math.sqrt(Math.abs(beta))
      if (beta > 0) {
        g0 = Math.cos(root * s)
        g1 = Math.sin(root * s) / root
      } else {
        g0 = Math.cosh(root * s)
        g1 = Math.sinh(root * s) / root
      }
      g2 = (1 - g0) / beta
      g3 = (s - g1) / beta
    }
    away = r + eta * g1 + zeta * g2
    const miss = r * s + eta * g2 + zeta * g3 - left
    const bend = eta * g0 + zeta * g1
    const step = 5 * miss / (away + Math.sqrt(Math.abs(16 * away * away - 20 * miss * bend)))
    if (!(Math.abs(step) > 1e-12 * Math.abs(s))) break
    s -= step
  }
  const f = 1 - strength * g2 / r
  const g = left - strength * g3
  const fPace = -strength * g1 / (r * away)
  const gPace = 1 - strength * g2 / away
  out[0] = f * x + g * vx
  out[1] = f * y + g * vy
  out[2] = f * z + g * vz
  out[3] = fPace * x + gPace * vx
  out[4] = fPace * y + gPace * vy
  out[5] = fPace * z + gPace * vz
}
const CONIC_ROUNDS = 24

// The bodies and their pairs (pairUp): a body's number, then a pair's from SYSTEM_MOST on. Each one's mass, the place and
// the speed of its middle from the centre, the pair it belongs to (-1: none, it goes round the centre itself), and of a
// pair its two and the second's place and speed from the first
const NODES = 2 * SYSTEM_MOST
const nodeMass = new Float64Array(NODES)
const nodeState = new Float64Array(6 * NODES)
const nodeUp = new Int8Array(NODES)
const nodeFirst = new Int8Array(NODES)
const nodeSecond = new Int8Array(NODES)
const nodeApart = new Float64Array(6 * NODES)
// Those that go round the centre themselves, and how many
const tops = new Int8Array(NODES)
let topCount = 0
// Of each of those: the mass it goes round, its place and speed from the middle of that mass, and the share of the mass
// each of the heavy ones is (layRounds); the heavy ones, how many, and where they stand from the centre at the time asked
const roundMass = new Float64Array(NODES)
const roundState = new Float64Array(6 * NODES)
const roundShare = new Float64Array(SYSTEM_MOST * NODES)
const heavies = new Int8Array(SYSTEM_MOST)
let heavyCount = 0
const heavyAlone = new Float64Array(6 * SYSTEM_MOST)
const heavyAt = new Float64Array(6 * SYSTEM_MOST)
// The centre's mass, the whole system's, how its middle drifts, the pull's strength, whether the first body stands at the centre
let centreMass = 0
let wholeMass = 0
let pullOfAll = 0.5
let firstHeld = false
const drift = new Float64Array(3)
const path = new Float64Array(6)

// Pairs the bodies up: the two that pull each other hardest for how far apart they stand are one from then on, as long as
// they pull each other harder than the centre tears them apart (HELD), and so with what is left
function pairUp (system: StarSystem) {
  topCount = 0
  wholeMass = system.heavy
  centreMass = system.heavy
  firstHeld = !system.holes
  let next = SYSTEM_MOST
  for (let i = firstHeld ? 1 : 0; i < system.count; i++) {
    if (system.taken[i] !== TAKEN_NONE) continue
    nodeMass[i] = system.mass[i]
    wholeMass += system.mass[i]
    for (let c = 0; c < 3; c++) {
      nodeState[6 * i + c] = system.place[3 * i + c]
      nodeState[6 * i + 3 + c] = system.moving[3 * i + c]
    }
    nodeUp[i] = -1
    tops[topCount++] = i
  }
  for (;;) {
    let best = 0
    let one = -1
    let other = -1
    for (let a = 0; a < topCount; a++) {
      for (let b = a + 1; b < topCount; b++) {
        const i = tops[a]
        const j = tops[b]
        const both = nodeMass[i] + nodeMass[j]
        if (!(both > 0)) continue
        const p = 6 * i
        const q = 6 * j
        const dx = nodeState[q] - nodeState[p]
        const dy = nodeState[q + 1] - nodeState[p + 1]
        const dz = nodeState[q + 2] - nodeState[p + 2]
        const apart = Math.max(dx * dx + dy * dy + dz * dz, 1e-18)
        const hold = both / (apart * Math.sqrt(apart))
        if (hold <= best) continue
        const share = nodeMass[j] / both
        const mx = nodeState[p] + dx * share
        const my = nodeState[p + 1] + dy * share
        const mz = nodeState[p + 2] + dz * share
        const away = mx * mx + my * my + mz * mz
        if (hold * away * Math.sqrt(away) <= 3 * HELD * centreMass) continue
        best = hold
        one = a
        other = b
      }
    }
    if (one < 0) return
    const i = tops[one]
    const j = tops[other]
    const share = nodeMass[j] / (nodeMass[i] + nodeMass[j])
    nodeMass[next] = nodeMass[i] + nodeMass[j]
    for (let c = 0; c < 6; c++) {
      nodeApart[6 * next + c] = nodeState[6 * j + c] - nodeState[6 * i + c]
      nodeState[6 * next + c] = nodeState[6 * i + c] + nodeApart[6 * next + c] * share
    }
    nodeFirst[next] = i
    nodeSecond[next] = j
    nodeUp[i] = next
    nodeUp[j] = next
    nodeUp[next] = -1
    tops[one] = next
    tops[other] = tops[--topCount]
    next++
  }
}

// What each that goes round the centre goes round: the centre and as much of every heavy other as stands nearer the centre
// than it does, half of one as far out, so nothing jumps as two pass each other
function layRounds () {
  heavyCount = 0
  for (let k = 0; k < topCount && heavyCount < SYSTEM_MOST; k++) if (nodeMass[tops[k]] > CARRIES * wholeMass) heavies[heavyCount++] = tops[k]
  for (let k = 0; k < topCount; k++) {
    const node = tops[k]
    const p = 6 * node
    const own = nodeState[p] ** 2 + nodeState[p + 1] ** 2 + nodeState[p + 2] ** 2
    roundMass[node] = centreMass
    for (let h = 0; h < heavyCount; h++) {
      const q = 6 * heavies[h]
      const apart = (nodeState[q] ** 2 + nodeState[q + 1] ** 2 + nodeState[q + 2] ** 2) / Math.max(own, 1e-18)
      const inside = heavies[h] === node ? 0 : nodeMass[heavies[h]] / (1 + apart * apart * apart)
      roundShare[SYSTEM_MOST * node + h] = inside
      roundMass[node] += inside
    }
    for (let c = 0; c < 6; c++) roundState[p + c] = nodeState[p + c]
    for (let h = 0; h < heavyCount; h++) {
      const share = roundMass[node] > 0 ? roundShare[SYSTEM_MOST * node + h] / roundMass[node] : 0
      roundShare[SYSTEM_MOST * node + h] = share
      for (let c = 0; c < 6; c++) roundState[p + c] -= share * nodeState[6 * heavies[h] + c]
    }
  }
}

// Where one that goes round the centre stands from it `t` from now, and how fast it moves, the heavy ones standing where
// heavyAlone has them
function roundAt (node: number, t: number, out: Float64Array, o: number) {
  conic(roundState, 6 * node, pullOfAll * (roundMass[node] + nodeMass[node]), t, path)
  for (let c = 0; c < 6; c++) out[o + c] = path[c]
  for (let h = 0; h < heavyCount; h++) {
    const share = roundShare[SYSTEM_MOST * node + h]
    if (share > 0) for (let c = 0; c < 6; c++) out[o + c] += share * heavyAlone[6 * h + c]
  }
}

// How far the centre moves, and how fast, `t` from now: its middle of mass goes on straight, and the heavy ones that go
// round it carry it the other way (placeCentre of system_motion.ts); the last asked is kept
const carry = new Float64Array(6)
let carriedTo = NaN
function carriedAt (t: number) {
  if (t === carriedTo) return
  carriedTo = t
  for (let c = 0; c < 3; c++) {
    carry[c] = drift[c] * t
    carry[3 + c] = drift[c]
  }
  for (let h = 0; h < heavyCount; h++) {
    conic(nodeState, 6 * heavies[h], pullOfAll * (centreMass + nodeMass[heavies[h]]), t, path)
    for (let c = 0; c < 6; c++) heavyAlone[6 * h + c] = path[c]
  }
  for (let h = 0; h < heavyCount; h++) {
    const share = nodeMass[heavies[h]] / wholeMass
    roundAt(heavies[h], t, heavyAt, 6 * h)
    for (let c = 0; c < 3; c++) {
      carry[c] -= share * (heavyAt[6 * h + c] - nodeState[6 * heavies[h] + c])
      carry[3 + c] -= share * heavyAt[6 * h + 3 + c]
    }
  }
}

/** Where body `i` of the system pairUp was handed stands `t` of its time from now, from where the centre stands now, and how fast it moves: six numbers. */
function standsAt (kept: Kept, i: number, t: number, clock: number, out: Float64Array) {
  if (inStead[i] < 0) {
    // With the hole whose stead it stands in
    const h = inStead[i] === STEAD_MAIN ? 0 : 3
    for (let c = 0; c < 3; c++) {
      out[c] = steadAt[h + c] + holeSpeeds[h + c] * t
      out[3 + c] = holeSpeeds[h + c]
    }
    return
  }
  if (kept.gone[i] === kept.gone[i]) {
    // One a body took stood beside it, on their orbit about each other; one a hole took, on its orbit round the centre
    const since = clock + t - kept.gone[i]
    const host = kept.by[i] - TAKEN_BODY
    if (host < 0) {
      conic(kept.state, 6 * i, pullOfAll * (centreMass + kept.mass[i]), since, out)
      return
    }
    if (kept.gone[host] === kept.gone[host]) return
    standsAt(kept, host, t, clock, out)
    conic(kept.from, 6 * i, pullOfAll * (kept.mass[host] + kept.mass[i]), since, path)
    for (let c = 0; c < 6; c++) out[c] += path[c]
    return
  }
  carriedAt(t)
  if (firstHeld && i === 0) {
    for (let c = 0; c < 6; c++) out[c] = carry[c]
    return
  }
  let node = i
  while (nodeUp[node] >= 0) node = nodeUp[node]
  roundAt(node, t, out, 0)
  for (let c = 0; c < 6; c++) out[c] += carry[c]
  node = i
  while (nodeUp[node] >= 0) {
    const up = nodeUp[node]
    conic(nodeApart, 6 * up, pullOfAll * nodeMass[up], t, path)
    const share = (nodeFirst[up] === node ? -nodeMass[nodeSecond[up]] : nodeMass[nodeFirst[up]]) / nodeMass[up]
    for (let c = 0; c < 6; c++) out[c] += path[c] * share
    node = up
  }
}

// What each body is while it is there, and what it was as it was taken or took another in (Kept)
function keep (kept: Kept, spots: Float32Array[], system: StarSystem, list: readonly SystemBody[], way: number) {
  if (kept.laid !== system.laid || kept.written !== system.written) {
    layAxes(kept, list)
    for (let i = 0; i < list.length; i++) laySpots(spots[i], i)
  }
  if (kept.laid !== system.laid) {
    kept.laid = system.laid
    kept.gone.fill(NaN)
    kept.changed.fill(NaN)
    kept.radius.set(system.radius)
    kept.look.set(system.look)
  }
  kept.written = system.written
  for (let i = 0; i < system.count; i++) {
    const taken = system.taken[i]
    if (taken < 0) continue
    if (taken !== TAKEN_NONE) {
      if (kept.gone[i] === kept.gone[i]) continue
      kept.gone[i] = kept.clock
      kept.by[i] = taken
      const host = taken - TAKEN_BODY
      if (host >= 0) for (let c = 0; c < 6; c++) kept.from[6 * i + c] = kept.state[6 * i + c] - kept.state[6 * host + c]
      continue
    }
    if (kept.radius[i] !== system.radius[i]) {
      kept.massWas[i] = kept.mass[i]
      kept.radiusWas[i] = kept.radius[i]
      kept.lookWas[i] = kept.look[i]
      kept.changed[i] = system.clock
    }
  }
  for (let i = 0; i < system.count; i++) {
    if (system.taken[i] !== TAKEN_NONE) continue
    for (let c = 0; c < 3; c++) {
      kept.state[6 * i + c] = system.place[3 * i + c]
      kept.state[6 * i + 3 + c] = system.moving[3 * i + c]
    }
    kept.mass[i] = system.mass[i]
    kept.radius[i] = system.radius[i]
    kept.look[i] = system.look[i]
    // Its time run back past what it took, or what took it
    if (way * (system.clock - kept.changed[i]) < 0) kept.changed[i] = NaN
  }
  kept.clock = system.clock
}

// A number from 0 to 1 that is the same for one place in the list and one use of it, whatever the machine: whole numbers
// alone mix it (murmur3's finaliser)
function drawn (place: number, use: number) {
  let word = Math.imul(place + 1, 0x9e3779b1) ^ Math.imul(use + 1, 0x7f4a7c15)
  word = Math.imul(word ^ (word >>> 16), 0x85ebca6b)
  word = Math.imul(word ^ (word >>> 13), 0xc2b2ae35)
  return ((word ^ (word >>> 16)) >>> 0) / 4294967296
}

// Each body's axis, square to its orbit's plane but for a lean of its own (LEAN_MOST), and a direction square to it
const plane = new Float64Array(9)
function layAxes (kept: Kept, list: readonly SystemBody[]) {
  for (let i = 0; i < list.length; i++) {
    tiltPlane(list[i].tilt, list[i].node, plane)
    const lean = LEAN_MOST * Math.PI / 180 * drawn(i, 0)
    const toward = 2 * Math.PI * drawn(i, 1)
    const across = Math.sin(lean)
    const up = Math.cos(lean)
    // The plane's two directions stand in its rows, the way it faces in the third: the way round is from the first to the second
    for (let c = 0; c < 3; c++) {
      const u = plane[c]
      const v = plane[3 + c]
      const n = plane[6 + c]
      kept.axes[6 * i + c] = n * up + (u * Math.cos(toward) + v * Math.sin(toward)) * across
      kept.axes[6 * i + 3 + c] = -u * Math.sin(toward) + v * Math.cos(toward)
    }
    kept.moon[i] = list[i].round !== '' && isWorld(list[i]) && list.some(other => other.name === list[i].round && isWorld(other)) ? 1 : 0
  }
}

// A star's spots, in pairs as the Sun's are, the second behind the first as the star turns and smaller, within a third of a
// quarter turn of the equator; the way round grows against the turn (turnBody)
function laySpots (into: Float32Array, place: number) {
  for (let k = 0; k < SYSTEM_SPOTS; k++) {
    const pair = k >> 1
    const size = (pair === 0 ? 0.11 : 0.035 + 0.05 * drawn(place, 10 + pair)) * (k & 1 ? 0.65 : 1)
    const side = drawn(place, 20 + pair) < 0.5 ? -1 : 1
    const up = side * (6 + 24 * drawn(place, 30 + pair)) * Math.PI / 180
    const round = 2 * Math.PI * (drawn(place, 40) + pair / (SYSTEM_SPOTS / 2) + 0.12 * drawn(place, 50 + pair)) + (k & 1 ? 2.6 * size / 0.65 : 0)
    into[4 * k] = Math.cos(up) * Math.cos(round)
    into[4 * k + 1] = Math.sin(up)
    into[4 * k + 2] = Math.cos(up) * Math.sin(round)
    into[4 * k + 3] = size
  }
}

// ---- The light's time ----

// The holes in the camera's frame, their Schwarzschild radii (0: not there), and how many
const holeSeen = new Float64Array(8)

/**
 * About how long the light of a place (`x`, `y`, `z` of the camera's frame) takes to the camera, at its `second` image
 * the long way round the hole at (`hx`, `hy`, `hz`) of the Schwarzschild radius `size` (0: none): the straight line's
 * time and Shapiro's delay; or for the second image the way along the photon sphere between the two tangents to it.
 * Within some 2 r_s / c of the light's time along its ray, which the card solves from there (system_shaders.ts).
 */
export function lightGuess (x: number, y: number, z: number, hx: number, hy: number, hz: number, size: number, second: boolean) {
  const straight = Math.sqrt(x * x + y * y + z * z)
  if (!(size > 0)) return straight
  const fx = x - hx
  const fy = y - hy
  const fz = z - hz
  const from = Math.sqrt(fx * fx + fy * fy + fz * fz)
  const camera = Math.sqrt(hx * hx + hy * hy + hz * hz)
  if (!second) return straight + size * Math.log((from + camera + straight) / Math.max(from + camera - straight, size))
  const b = CRITICAL_IMPACT * size
  const near = Math.max(from, b)
  const far = Math.max(camera, b)
  const turn = 2 * Math.PI - Math.acos(Math.min(Math.max(-(fx * hx + fy * hy + fz * hz) / Math.max(from * camera, 1e-9), -1), 1))
  return Math.sqrt(near * near - b * b) + Math.sqrt(far * far - b * b) + b * Math.max(turn - Math.acos(b / near) - Math.acos(b / far), 0) +
    size * Math.log(4 * near * far / (b * b))
}

// ---- The light a body sends and is given ----

/** How bright a black body at `kelvin` is to the eye beside one at STAR_WHITE (starLight), its colour, at a brightness of 1, left in `into`. */
export function starShine (kelvin: number, into: SceneColor) {
  const bright = lightLuma(starLight(kelvin, into))
  into.r /= bright
  into.g /= bright
  into.b /= bright
  return bright
}

/**
 * What the light of the worlds is counted by (the simplification above): one over what the list's brightest star throws,
 * as R^2 light Y(T), on the nearest a dark body of its own comes to it, so the light there is 1; 0 where the list has no
 * star. `holes`: whether the centre is a hole, or the list's first body, which is a world of the star's own too where it
 * is dark and the star goes round it. `heats`: the heat of each, where a face of its own gives it (SystemFrame.heats);
 * `radii`: the radius of each, where its lobe holds it in.
 */
export function shineLevel (list: readonly SystemBody[], holes: boolean, heats: ArrayLike<number> | null = null, radii: ArrayLike<number> | null = null) {
  let brightest = -1
  let most = 0
  for (let i = 0; i < list.length; i++) {
    const { light } = list[i]
    const kelvin = heats ? heats[i] : list[i].heat
    if (!(kelvin > 0)) continue
    const power = facedRadius(radii ? radii[i] : bodyRadius(list[i]), list[i].mass) ** 2 * light * starShine(kelvin, lit)
    if (power > most) {
      most = power
      brightest = i
    }
  }
  if (brightest < 0) return 0
  const star = list[brightest].name
  // What goes round the centre goes round a star that stands there
  const central = holes ? list[brightest].stead !== 'orbit' : brightest === 0
  let own = Infinity
  let any = Infinity
  for (let i = 0; i < list.length; i++) {
    const { closest, round } = list[i]
    if ((heats ? heats[i] : list[i].heat) > 0 || (i === 0 && !holes)) continue
    if (round === star || (round === '' && central)) own = Math.min(own, closest)
    if (round === '') any = Math.min(any, closest)
  }
  if (!holes && !((heats ? heats[0] : list[0].heat) > 0) && (list[brightest].round === '' || list[brightest].round === list[0].name)) own = Math.min(own, list[brightest].closest)
  const near = Number.isFinite(own) ? own : Number.isFinite(any) ? any : 1
  return (near * SHADOW_RADII) ** 2 / most
}
const lit = createSceneColor()

const own = new Float64Array(3)
const turning = new Float64Array(3)

/**
 * Lays into `out` how who stands beside a body counts it, for one at `state` (its place and its speed dx / dt from the
 * centre) beside the holes of `holes`, moving at `holeSpeeds`, its time run the way `way`: its motion, gamma beta (three
 * numbers), that observer's own speed round a spinning hole (three more) and the doublings its light gains climbing out of
 * the holes' wells, below 0 (the last). Round one hole by Kerr's metric itself, dx / dt read by the observer who turns with space there
 * (kerrLapse's clock, Schwarzschild's with no spin, the well of a growing space with a lift); round two by each hole's own
 * law in turn, as an orbiting star's off the pair's metric (stepOrbiters: heldStill, kerrSeen).
 */
export function layBodySeen (state: ArrayLike<number>, holes: SystemHoles, holeSpeeds: ArrayLike<number>, holed: boolean, way: number, out: Float64Array) {
  const vx = way * state[3]
  const vy = way * state[4]
  const vz = way * state[5]
  out.fill(0)
  const paired = holed && holes.masses[1] > 0
  if (!holed || paired) {
    // Its own speed: dt / d tau out of the two wells at that speed
    let lapse = 1
    let lengths = 1
    for (let k = 0; k < 2 && paired; k++) {
      const x = state[0] - holes.places[3 * k]
      const y = state[1] - holes.places[3 * k + 1]
      const z = state[2] - holes.places[3 * k + 2]
      const deep = holes.masses[k] / Math.max(Math.sqrt(x * x + y * y + z * z), 1e-9)
      lapse *= Math.max(1 - deep, 1e-3)
      lengths += deep
    }
    const pace = 1 / Math.sqrt(Math.max(lapse - lengths * (vx * vx + vy * vy + vz * vz), 1e-4))
    own[0] = vx * pace
    own[1] = vy * pace
    own[2] = vz * pace
    turning.fill(0)
    for (let k = 0; k < 2 && paired; k++) {
      const size = holes.masses[k]
      const x = state[0] - holes.places[3 * k]
      const y = state[1] - holes.places[3 * k + 1]
      const z = state[2] - holes.places[3 * k + 2]
      const away = Math.max(Math.sqrt(x * x + y * y + z * z), 1e-9)
      const sx = holes.spins[3 * k]
      const sy = holes.spins[3 * k + 1]
      const sz = holes.spins[3 * k + 2]
      const spin = Math.sqrt(sx * sx + sy * sy + sz * sz)
      const hx = way * holeSpeeds[3 * k]
      const hy = way * holeSpeeds[3 * k + 1]
      const hz = way * holeSpeeds[3 * k + 2]
      const well = spin > 0 ? kerrLapse(away / size, (x * sx + y * sy + z * sz) / (away * spin), spin) : Math.max(1 - size / away, 0)
      if (spin > 0) kerrSeen(own, x, y, z, size, way * sx / spin, way * sy / spin, way * sz / spin, spin, hx, hy, hz, turning)
      else heldStill(own, x, y, z, well, hx, hy, hz)
      out[6] += 0.5 * Math.log2(Math.max(well, 1e-9))
    }
    for (let c = 0; c < 3; c++) {
      out[c] = own[c]
      out[3 + c] = turning[c]
    }
    return
  }
  const size = holes.masses[0]
  const x = state[0] - holes.places[0]
  const y = state[1] - holes.places[1]
  const z = state[2] - holes.places[2]
  const away = Math.max(Math.sqrt(x * x + y * y + z * z), 1e-9)
  const ox = x / away
  const oy = y / away
  const oz = z / away
  let ax = way * holes.spins[0]
  let ay = way * holes.spins[1]
  let az = way * holes.spins[2]
  const spin = Math.sqrt(ax * ax + ay * ay + az * az)
  const along = vx * ox + vy * oy + vz * oz
  let rx: number
  let ry: number
  let rz: number
  if (spin > 0) {
    ax /= spin
    ay /= spin
    az /= spin
    const a = 0.5 * spin
    const r = Math.max(away / size, leastCapture(spin))
    const cosTheta = ox * ax + oy * ay + oz * az
    const sinSq = Math.max(1 - cosTheta * cosTheta, 0)
    const r2 = r * r
    const sigma = r2 + a * a * cosTheta * cosTheta
    const delta = Math.max(r2 - r + a * a, 1e-9)
    const big = (r2 + a * a) * (r2 + a * a) - a * a * delta * sinSq
    const clock = Math.sqrt(sigma * delta / big)
    // round: the way the hole turns, its length sin(theta)
    const roundX = ay * oz - az * oy
    const roundY = az * ox - ax * oz
    const roundZ = ax * oy - ay * ox
    const about = sinSq > 1e-9 ? (vx * roundX + vy * roundY + vz * roundZ) / sinSq : 0
    const radial = along * Math.sqrt(sigma / delta) / clock
    const polar = Math.sqrt(sigma) / (r * clock)
    // less the turn of space there, omega r = a / A of light's speed in r_s
    const round = (about - a * r2 / big) * Math.sqrt(big / sigma) / (r * clock)
    rx = ox * radial + roundX * round + (vx - ox * along - roundX * about) * polar
    ry = oy * radial + roundY * round + (vy - oy * along - roundY * about) * polar
    rz = oz * radial + roundZ * round + (vz - oz * along - roundZ * about) * polar
    const turn = a * r / (sigma * Math.sqrt(delta))
    out[3] = roundX * turn
    out[4] = roundY * turn
    out[5] = roundZ * turn
    out[6] = Math.log2(clock)
  } else {
    const well = Math.max(holes.lift > 0 ? holeWell(away / size, holes.lift) : 1 - size / away, 1e-3)
    const root = Math.sqrt(well)
    rx = (vx - ox * along) / root + ox * along / well
    ry = (vy - oy * along) / root + oy * along / well
    rz = (vz - oz * along) / root + oz * along / well
    out[6] = 0.5 * Math.log2(well)
  }
  const gamma = 1 / Math.sqrt(Math.max(1 - (rx * rx + ry * ry + rz * rz), 1e-4))
  out[0] = rx * gamma
  out[1] = ry * gamma
  out[2] = rz * gamma
}

// log2 of the shift light has toward (`nx`, `ny`, `nz`) from a body `seen` holds, times nothing yet: 1 / (gamma - u . n),
// with that observer's own turn (motionShift and framed of step_light.ts)
function shiftToward (state: ArrayLike<number>, nx: number, ny: number, nz: number) {
  const uu = state[0] * state[0] + state[1] * state[1] + state[2] * state[2]
  const along = state[0] * nx + state[1] * ny + state[2] * nz
  return Math.log2(Math.max(1 + state[3] * nx + state[4] * ny + state[5] * nz, 1e-3) / Math.max(Math.sqrt(1 + uu) - along, 1e-6))
}

// ---- The frame ----

// What has moved the holes' centre off the pivot, CSS pixels at the pivot's distance: a merger's kick and the bodies' pull
interface SystemCarried { kickedX: number, kickedY: number, kickedZ: number }

/** What the frame reads of the holes as they are seen, for a body in the stead of one (Sights of scene.ts). */
export interface SteadsSeen {
  mainCarried: { moves: ArrayLike<number> }
  secondCarried: { moves: ArrayLike<number> }
  // 1 / the lens camera's distance from each, in its own Schwarzschild radii
  seenU: number
  companionU: number
}
/** What the neutron stars of the list are laid by beside the settings: how far they have turned, radians, the twisted field's table, and the main hole's axis (right, up, toward the camera) with the two spins. */
export interface NeutronSky {
  turned: number
  magnetosphere: Magnetosphere | null
  axisRight: number
  axisUp: number
  axisToward: number
  spin: number
  companionSpin: number
}
const UNTURNED: NeutronSky = { turned: 0, magnetosphere: null, axisRight: 0, axisUp: 1, axisToward: 0, spin: 0, companionSpin: 0 }

// Which hole's stead each body of the frame stands in (STEAD_MAIN, STEAD_SECOND; 0: none), and where the two holes stand from the centre
const inStead = new Int8Array(SYSTEM_MOST)
const steadAt = new Float64Array(6)
const placed = new Float64Array(6)
const again = new Float64Array(6)
const otherAt = new Float64Array(6)
const worldSeen = new Float64Array(7)
const starSeen = new Float64Array(7)
const holeSpeeds = new Float64Array(6)
const origin = new Float64Array(3)
const facing = new Float64Array(3)
// Each body's own Colour, read once while it stands (readSceneColor)
const grounds = Array.from({ length: SYSTEM_MOST }, createSceneColor)
const order = new Float64Array(SYSTEM_MOST)
const STILL = new Float64Array(4)

const turnX = (pose: ArrayLike<number>, x: number, y: number, z: number) => pose[0] * x + pose[1] * y + pose[2] * z
const turnY = (pose: ArrayLike<number>, x: number, y: number, z: number) => pose[3] * x + pose[4] * y + pose[5] * z
const turnZ = (pose: ArrayLike<number>, x: number, y: number, z: number) => pose[6] * x + pose[7] * y + pose[8] * z

/**
 * Lays the frame of the system `system` round the holes `holes`, as the camera of `settings` and `pose` sees it: `hole` is
 * the spring the scene's hole stands on, `carried` what kicks and the bodies' own pull have moved it by, `disc` the traced
 * disc's two directions and its axis in the camera's frame (null: none is drawn), `seen` the holes as the camera sees them (null: no
 * body stands in the stead of one), `planets` how far its planets have turned, `motion` the camera's own (layCameraMotion).
 */
export function layStarSystem (
  out: SystemFrame, system: StarSystem, holes: SystemHoles, state: SimulationSettings, settings: StepSettings, hole: { x: number, y: number },
  carried: SystemCarried, pose: ArrayLike<number>, disc: ArrayLike<number> | null, seen: SteadsSeen | null = null, sky: NeutronSky = UNTURNED,
  planets: PlanetSky = PLANETS_AT_REST, motion: ArrayLike<number> = STILL
) {
  out.shown = 0
  out.motion.set(motion)
  out.donors.count = 0
  out.lens[0] = 0
  if (system.count === 0 || !(system.unit > 0)) return
  const list = readStarSystem(system.written)
  const { unit } = system
  const speed = state.systemSpeed
  const way = speed < 0 ? -1 : 1
  const { kept } = out
  for (let i = 0; i < system.count; i++) inStead[i] = out.steads[i] = Math.min(system.taken[i], 0)
  steadAt.set(holes.places)
  keep(kept, out.spots, system, list, way)
  out.shown = system.count
  out.unit = unit
  out.shared = settings.pivotAway / unit
  out.near = SYSTEM_NEAR * settings.focal / unit
  out.brightness = state.systemBrightness
  out.fill = state.systemFill
  out.detail = state.systemDetail
  pullOfAll = 0.5 * state.gravityStrength
  carriedTo = NaN
  pairUp(system)
  layRounds()
  // The centre's middle of mass drifts on: its speed now and what the bodies carry it by
  for (let c = 0; c < 3; c++) {
    let sum = 0
    for (let k = 0; k < topCount; k++) sum += nodeMass[tops[k]] * nodeState[6 * tops[k] + 3 + c]
    drift[c] = system.centreMoving[c] + (wholeMass > 0 ? sum / wholeMass : 0)
  }
  // The scene's centre in the camera's frame, and the holes
  const depth = settings.focal / (settings.holeDepth * unit)
  const cx = (hole.x - settings.vanishX + carried.kickedX) / unit
  const cy = (hole.y - settings.vanishY + carried.kickedY) / unit
  const cz = carried.kickedZ / unit
  origin[0] = turnX(pose, cx, cy, cz) + pose[9] * depth
  origin[1] = turnY(pose, cx, cy, cz) + pose[10] * depth
  origin[2] = turnZ(pose, cx, cy, cz) + pose[11] * depth
  const lensed = settings.rayImage > 0
  holeSeen.fill(0)
  for (let k = 0; k < 2; k++) {
    const front = k === 0 ? settings.holeFront : settings.companionFront
    const shadow = k === 0 ? settings.holeSeen : settings.companionSeen
    if (!(front > 0) || !(shadow > NO_SHADOW)) continue
    const x = k === 0 ? settings.holeX : settings.companionX
    const y = k === 0 ? settings.holeY : settings.companionY
    holeSeen[4 * k] = (x - settings.vanishX) * front / (settings.focal * unit)
    holeSeen[4 * k + 1] = (y - settings.vanishY) * front / (settings.focal * unit)
    holeSeen[4 * k + 2] = front / unit
    holeSeen[4 * k + 3] = shadow * front / (settings.focal * unit * SHADOW_RADII)
  }
  // The holes' own motion about their middle (layPulls of system_motion.ts), the second's by its share of the mass
  for (let c = 0; c < 3; c++) {
    holeSpeeds[c] = system.pulls.mainSpeed[c]
    holeSpeeds[3 + c] = holes.masses[1] > 0 ? -holeSpeeds[c] * holes.masses[0] / holes.masses[1] : 0
  }
  const holed = system.holes && holes.masses[0] > 0
  out.lens[1] = state.lensingEnabled ? state.lensingFormed : 0
  out.lens[2] = holed && holeSeen[2] > 0 ? Math.sqrt(holeSeen[0] * holeSeen[0] + holeSeen[1] * holeSeen[1] + holeSeen[2] * holeSeen[2]) : 0
  layHeats(out, system, holes, list, state, sky)
  const { heats } = out
  // (a first row that stands as a hole would is a world like the others)
  const level = shineLevel(list, system.holes && system.steads[0] !== STANDS_FIRST, heats, sizes)
  // The centre as it is seen: a lone hole where its light left it, else the middle of what goes round there
  const alone = holed && !(holes.masses[1] > 0) && holeSeen[2] > 0
  for (let c = 0; c < 3; c++) {
    out.seen[6 * SYSTEM_MOST + c] = alone ? holeSeen[c] : origin[c]
    out.seen[6 * SYSTEM_MOST + 3 + c] = 0
  }
  out.there.fill(0)
  // A list with a planet and no star is lit by the planet's own sun, which goes with what the viewer's tilt swings; the stars of a list stand still
  ownSun = 0
  let mapped = false
  for (let i = 0; i < list.length; i++) if (out.faces[i] === FACE_PLANET) mapped = true
  const { earth } = planets
  const globe = earth && earth.row >= 0 ? chooseGlobe(out, earth, system, list, settings, pose, speed) : -1
  const lone = mapped && !(level > 0) && globe < 0
  if (mapped) layPlanetLook(out.planet, state)
  if (lone) {
    ownSun = 1
    sunOfPlanets(sunWay, pose, state.planetSunX, state.planetSunY, planets.swingX, planets.swingY)
  } else if (earth && globe >= 0 && !(level > 0)) {
    // The sun the Earth's two angles tell lights every world of the list
    ownSun = 1
    sunWay[0] = turnX(pose, earth.sun[0], earth.sun[1], earth.sun[2])
    sunWay[1] = turnY(pose, earth.sun[0], earth.sun[1], earth.sun[2])
    sunWay[2] = turnZ(pose, earth.sun[0], earth.sun[1], earth.sun[2])
  }
  const { near } = out
  const grown = grownPerPixel(settings.expansion, settings.expansionRedshift, settings.light) * unit
  // The side of the traced disc the camera stands on
  const cameraSide = disc ? -(holeSeen[0] * disc[6] + holeSeen[1] * disc[7] + holeSeen[2] * disc[8]) : 0

  for (let i = 0; i < system.count; i++) {
    const body = list[kept.look[i]]
    const { ground, face } = out
    const soil = grounds[i]
    readSceneColor(soil, body.color)
    ground[i][0] = soil.r ** SCREEN_GAMMA
    ground[i][1] = soil.g ** SCREEN_GAMMA
    ground[i][2] = soil.b ** SCREEN_GAMMA
    ground[i][3] = heats[kept.look[i]]
    face[i][0] = body.light * state.systemBrightness
    face[i][1] = drawn(i, 2)
    face[i][2] = kept.moon[kept.look[i]]
    face[i][3] = Math.min(Math.max((soil.b - soil.r - 0.04) / 0.16, 0), 1)
  }

  out.beaming = 0
  if (state.neutronBeam > 0) layParts(out, state, settings, disc, cameraSide)

  for (let m = 0; m < SYSTEM_IMAGES; m++) {
    const image = out.images[m]
    const second = m > 0
    image.count = 0
    if (second && !lensed) continue
    for (let i = 0; i < system.count; i++) {
      if (i === globe) {
        if (second) continue
        // Its picture is the painter's: here what of the list's light falls on it, and what may stand before that
        const t = -globeAgo * speed
        standsAt(kept, i, t, system.clock, placed)
        if (inStead[i] < 0) worldSeen.fill(0)
        else layBodySeen(placed, holes, holeSpeeds, holed, way, worldSeen)
        laySeen(out, i, globeAt[0], globeAt[1], globeAt[2], pose)
        layOthers(image, i, system, kept, list, heats, t, speed, way, holes, holed, settings, pose, level)
        sunOfEarth(earth!, image.others[i], image.shine[i], image.shades[i], system.count)
        continue
      }
      if (inStead[i] < 0) {
        if (seen && laySteadBody(out, image, i, list[i].radius, system, holes, seen, state, settings, disc, cameraSide, grown, near, second, lensed, sky, pose)) {
          if (earth && list[i].face === 'earth') faceEarth(image.turned[i], earth, pose)
          else if (out.faces[i] === FACE_PLANET) facePlanet(image.turned[i], state, pose, planets, 0, lone)
          if (!(heats[i] > 0)) layOthers(image, i, system, kept, list, heats, 0, speed, way, holes, holed, settings, pose, level)
          enter(image, i, image.place[i][2])
        }
        continue
      }
      // Where its light left it: guessed from where it stands, then from where that puts it
      standsAt(kept, i, 0, system.clock, placed)
      let delay = 0
      for (let round = 0; round < DELAY_ROUNDS; round++) {
        const x = origin[0] + turnX(pose, placed[0], placed[1], placed[2])
        const y = origin[1] + turnY(pose, placed[0], placed[1], placed[2])
        const z = origin[2] + turnZ(pose, placed[0], placed[1], placed[2])
        const k = nearerHole(x, y, z)
        delay = lightGuess(x, y, z, holeSeen[k], holeSeen[k + 1], holeSeen[k + 2], holeSeen[k + 3], second) - out.shared
        standsAt(kept, i, -delay * speed, system.clock, placed)
      }
      const at = system.clock - delay * speed
      if (kept.gone[i] === kept.gone[i] && way * (at - kept.gone[i]) >= 0) continue
      const before = way * (at - kept.changed[i]) < 0
      const surface = before ? kept.radiusWas[i] : kept.radius[i]
      const mass = before ? kept.massWas[i] : kept.mass[i]
      let radius = facedRadius(surface, mass)
      const x = origin[0] + turnX(pose, placed[0], placed[1], placed[2])
      const y = origin[1] + turnY(pose, placed[0], placed[1], placed[2])
      const z = origin[2] + turnZ(pose, placed[0], placed[1], placed[2])
      if (!second) laySeen(out, i, x, y, z, pose)
      // The sky's light that passes it now left it as its own did, and is turned by its mass (system_lens.ts)
      if (!second && kept.mass[i] > 0 && out.lens[1] > 0) {
        const row = 4 * ++out.lens[0]
        out.lens[row] = x
        out.lens[row + 1] = y
        out.lens[row + 2] = z
        out.lens[row + 3] = kept.mass[i]
      }
      if (!(radius > 0)) continue
      // One the camera's own plane cuts, or behind it, whose second image alone comes round the hole; with no hole, one the camera
      // stands in or that is behind it. One before the holes that the plane cuts is drawn as with no hole, whose bend it is out of
      const away2 = x * x + y * y + z * z
      const holeless = !(holeSeen[3] > 0 || holeSeen[7] > 0)
      // (a near star with all the gas round it)
      const cut = z - 1.1 * radius * (out.faces[kept.look[i]] === FACE_SUN && !second ? SUN_REACH_MOST : 1) < near
      const straight = holeless || (!second && cut && !(holeSeen[3] > 0 && z > holeSeen[2]) && !(holeSeen[7] > 0 && z > holeSeen[6]))
      if (straight ? second || !(z > near) || !(away2 > radius * radius) : z - 1.1 * radius < near && !(second && z + 1.1 * radius < -near)) continue
      image.straight[i] = straight ? 1 : 0
      image.room[i] = straight ? Infinity : Math.max((Math.abs(z) - near) / (1.1 * radius), 1)
      const deep = mass / surface
      const limb = radius * Math.sqrt(1 - deep) / surface
      const look = before ? kept.lookWas[i] : kept.look[i]
      if (list[look].face === 'neutron') {
        // It turns about the axis every body of the list has, once in Pulsar Period, whose speed shifts its light; Star Turn is the
        // turn shown, as it was when its light left it, each from a way of its own, so no two pulse as one
        const ago = delay * unit / Math.max(settings.light * REFERENCE_FPS, 1e-9)
        const turned = sky.turned + state.neutronPhase * DEGREE + 2 * Math.PI * (drawn(i, 3) - ago * state.neutronTurn)
        const well = Math.min(Math.max(mass, 1e-9) / surface, 1 / PHOTON_SPHERE)
        const away = Math.sqrt(x * x + y * y + z * z)
        const face = image.neutron[i]
        const { neutronSpin: axis } = face
        axis[0] = turnX(pose, kept.axes[6 * i], kept.axes[6 * i + 1], kept.axes[6 * i + 2])
        axis[1] = turnY(pose, kept.axes[6 * i], kept.axes[6 * i + 1], kept.axes[6 * i + 2])
        axis[2] = turnZ(pose, kept.axes[6 * i], kept.axes[6 * i + 1], kept.axes[6 * i + 2])
        face.neutronLean = out.leans[look]
        layNeutronFace(face, state, well, Math.min(Math.max(mass, 1e-9) / away, 0.9), pose[0], pose[3], pose[6], turned, periodSpeed(state.neutronPeriod, well), 0, 0)
        radius = away * face.neutronRim / Math.sqrt(1 + face.neutronRim * face.neutronRim)
        face.neutronStretch = grown * away
        face.neutronNear = surface / away
        if (!second) layBeams(out, i, state, well, face, facedRadius(surface, mass) / SHADOW_RADII)
      }
      image.place[i][0] = x
      image.place[i][1] = y
      image.place[i][2] = z
      image.place[i][3] = radius
      image.well[i][0] = deep
      image.well[i][1] = limb
      image.well[i][2] = surface
      image.speed[i][0] = speed * turnX(pose, placed[3], placed[4], placed[5])
      image.speed[i][1] = speed * turnY(pose, placed[3], placed[4], placed[5])
      image.speed[i][2] = speed * turnZ(pose, placed[3], placed[4], placed[5])
      image.speed[i][3] = delay
      layBodySeen(placed, holes, holeSpeeds, holed, way, worldSeen)
      image.motion[i][0] = turnX(pose, worldSeen[0], worldSeen[1], worldSeen[2])
      image.motion[i][1] = turnY(pose, worldSeen[0], worldSeen[1], worldSeen[2])
      image.motion[i][2] = turnZ(pose, worldSeen[0], worldSeen[1], worldSeen[2])
      const far = Math.sqrt(x * x + y * y + z * z)
      image.motion[i][3] = settings.gravityRedshift * worldSeen[6] + settings.cameraClimb + grown * far
      // The camera's own motion, the same all over the body (camera_motion.ts)
      if (motion[3] > 0) image.motion[i][3] += motionBluer(motion, x / far, y / far, z / far)
      image.observer[i][0] = turnX(pose, worldSeen[3], worldSeen[4], worldSeen[5])
      image.observer[i][1] = turnY(pose, worldSeen[3], worldSeen[4], worldSeen[5])
      image.observer[i][2] = turnZ(pose, worldSeen[3], worldSeen[4], worldSeen[5])
      image.observer[i][3] = settings.particleDoppler
      if (earth && list[look].face === 'earth') faceEarth(image.turned[i], earth, pose)
      else if (out.faces[look] === FACE_SUN) laySunAxes(image.turned[i], out.sun, pose, aimedAside(list, look))
      else if (out.faces[look] === FACE_PLANET) facePlanet(image.turned[i], state, pose, planets, delay * unit / Math.max(settings.light * REFERENCE_FPS, 1e-9), lone)
      else turnBody(image.turned[i], kept, i, at, pose)
      // Behind what stands at the centre: past the traced disc's plane from the camera, past the hole's middle with none, or with no
      // hole past the ball there
      image.behind[i] = second || (disc ? cameraSide * ((x - holeSeen[0]) * disc[6] + (y - holeSeen[1]) * disc[7] + (z - holeSeen[2]) * disc[8]) < 0 : holeSeen[2] > 0 ? z > holeSeen[2] : pastBall(settings.ball, x, y, z, unit * settings.holeDepth / settings.focal)) ? 1 : 0
      // Or past the real Earth, whose layer lies over that place whatever stands there
      if (globe >= 0) {
        if (pastBall(settings.ball, x, y, z, unit * settings.holeDepth / settings.focal)) {
          image.behind[i] = 1
          earth!.behind = true
        } else if (!second) earth!.before |= 1 << i
      }
      image.size[i] = drawnSize(x, y, z, radius, settings.focal, lensed)
      if (!(heats[look] > 0)) layOthers(image, i, system, kept, list, heats, -delay * speed, speed, way, holes, holed, settings, pose, level)
      enter(image, i, z)
    }
    layCovers(out, image)
  }
}
const DELAY_ROUNDS = 2

// Where the row the painter paints is seen, from the camera, r_s, and how long ago of the light's time
const globeAt = new Float64Array(3)
let globeAgo = 0

/**
 * Which row of the list the painter paints as the real Earth, and where it is seen, into `earth` and the step's ball: the flight's own,
 * or with none the one the camera is nearest of those that stand in no hole's stead and before the hole, whose light comes straight; -1
 * where there is none, and all of them wear a planet's map.
 */
function chooseGlobe (
  out: SystemFrame, earth: EarthFrame, system: StarSystem, list: readonly SystemBody[], settings: StepSettings, pose: ArrayLike<number>, speed: number
) {
  let row = -1
  let nearest = Infinity
  for (let i = 0; i < system.count; i++) {
    if (list[out.kept.look[i]].face !== 'earth' || system.taken[i] > 0 || (inStead[i] < 0 && !earth.central) || (earth.flies && i !== earth.row)) continue
    standsAt(out.kept, i, 0, system.clock, placed)
    let ago = 0
    let away = 0
    for (let round = 0; round <= DELAY_ROUNDS; round++) {
      for (let k = 0; k < 3; k++) seenAt[k] = origin[k] + pose[3 * k] * placed[0] + pose[3 * k + 1] * placed[1] + pose[3 * k + 2] * placed[2]
      away = Math.sqrt(seenAt[0] * seenAt[0] + seenAt[1] * seenAt[1] + seenAt[2] * seenAt[2])
      if (round === DELAY_ROUNDS) break
      const k = nearerHole(seenAt[0], seenAt[1], seenAt[2])
      ago = lightGuess(seenAt[0], seenAt[1], seenAt[2], holeSeen[k], holeSeen[k + 1], holeSeen[k + 2], holeSeen[k + 3], false) - out.shared
      standsAt(out.kept, i, -ago * speed, system.clock, placed)
    }
    if (away >= nearest || (!earth.flies && holeSeen[2] > 0 && seenAt[2] > holeSeen[2])) continue
    row = i
    nearest = away
    globeAgo = ago
    globeAt.set(seenAt)
  }
  earth.star = -1
  earth.behind = false
  earth.before = 0
  if (row < 0) {
    earth.light = 0
    return -1
  }
  const unit = system.unit * settings.holeDepth / settings.focal
  if (row !== earth.row) {
    earth.row = row
    measureEarth(earth, list[row], out.brightness, settings.holeDepth / settings.focal)
  }
  out.faces[row] = FACE_GLOBE
  for (let k = 0; k < 3; k++) settings.ball[k] = earth.middle[k] = globeAt[k] * unit
  settings.ball[3] = earth.size * unit
  return row
}
const seenAt = new Float64Array(3)

// Where the map's three directions point in the camera's frame, for a real Earth that wears a planet's map
function faceEarth (into: Float32Array, { axes }: EarthFrame, pose: ArrayLike<number>) {
  for (let k = 0; k < 9; k += 3) {
    into[k] = turnX(pose, axes[k], axes[k + 1], axes[k + 2])
    into[k + 1] = turnY(pose, axes[k], axes[k + 1], axes[k + 2])
    into[k + 2] = turnZ(pose, axes[k], axes[k + 1], axes[k + 2])
  }
}
// 1 while a planet's own sun lights the list, and the way to it in the camera's frame
let ownSun = 0
const sunWay = new Float32Array(3)

// A planet turned as its light left it, `ago` seconds before; `swung`: with the camera the viewer's tilt swings
const facePlanet = (into: Float32Array, state: SimulationSettings, pose: ArrayLike<number>, planets: PlanetSky, ago: number, swung: boolean) =>
  turnPlanet(into, pose, state.planetLatitude, state.planetLongitude - planets.turned + ago * state.planetSpin, state.planetRoll, swung ? planets.swingX : 0, swung ? planets.swingY : 0)

// Where body `i` is seen, and its speed (SystemFrame.seen), its place by the system's clock in `placed`
function laySeen (out: SystemFrame, i: number, x: number, y: number, z: number, pose: ArrayLike<number>) {
  const at = 6 * i
  out.there[i] = 1
  out.seen[at] = x
  out.seen[at + 1] = y
  out.seen[at + 2] = z
  out.seen[at + 3] = turnX(pose, placed[3], placed[4], placed[5])
  out.seen[at + 4] = turnY(pose, placed[3], placed[4], placed[5])
  out.seen[at + 5] = turnZ(pose, placed[3], placed[4], placed[5])
}

// How far a near star is turned on from the way the look is aimed: the list's first none, each other a way of its own
function aimedAside (list: readonly SystemBody[], i: number) {
  for (let k = 0; k < i; k++) if (list[k].face === 'sun') return 2 * Math.PI * drawn(i, 3)
  return 0
}

// Which bodies of an image go over another, and the share of each near star's face those nearer leave bare: of two that cover it each
// takes its share of what the other leaves
function layCovers (out: SystemFrame, image: SystemImage) {
  for (let k = 0; k < image.count; k++) {
    const i = image.order[k]
    image.over[i] = 0
    image.bare[i] = 1
    image.veils[i] = 0
    for (let j = 0; j < k; j++) if (coveredBy(out, image, image.order[j], i, 1) > 0) image.over[i] = 1
    if (out.faces[i] !== FACE_SUN) continue
    for (let j = 0; j < k; j++) if (image.behind[i] === 0 && image.behind[image.order[j]] > 0 && coveredBy(out, image, image.order[j], i, SUN_REACH_MOST) > 0) image.veils[i] = 1
    for (let j = k + 1; j < image.count; j++) image.bare[i] *= 1 - coveredBy(out, image, i, image.order[j], 1)
  }
}
// The radius body `i` is seen at: a neighbour star's no larger than its lobe holds it (layHeats)
const discOf = (out: SystemFrame, image: SystemImage, i: number) =>
  out.faces[i] === FACE_DONOR ? Math.min(image.place[i][3], facedRadius(sizes[i], out.kept.mass[i])) : image.place[i][3]
// The share of body `i`'s disc, as the camera sees it straight, that the nearer body `j` covers, taken `wider` than it is
function coveredBy (out: SystemFrame, image: SystemImage, i: number, j: number, wider: number) {
  const a = image.place[i]
  const b = image.place[j]
  const far = Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2])
  const near = Math.sqrt(b[0] * b[0] + b[1] * b[1] + b[2] * b[2])
  const dx = a[0] / far - b[0] / near
  const dy = a[1] / far - b[1] / near
  const dz = a[2] / far - b[2] / near
  return discsOver(Math.asin(Math.min(discOf(out, image, i) / far, 1)), Math.asin(Math.min(wider * discOf(out, image, j) / near, 1)), 2 * Math.asin(Math.min(0.5 * Math.sqrt(dx * dx + dy * dy + dz * dz), 1)))
}

// Enters body `i` among those the image draws, farthest first
function enter (image: SystemImage, i: number, z: number) {
  let slot = image.count++
  for (; slot > 0 && order[slot - 1] < z; slot--) {
    order[slot] = order[slot - 1]
    image.order[slot] = image.order[slot - 1]
  }
  order[slot] = z
  image.order[slot] = i
}

// The radio beams of the neutron star `i`, its face laid, `well` how deep its surface lies and `rimAt` where its rim is seen
function layBeams (out: SystemFrame, i: number, state: SimulationSettings, well: number, face: NeutronLaid, rimAt: number) {
  layPulsarBeams(out.beams[i], state, well, face.neutronDepth, rimAt, face.neutronReach)
  if (out.beams[i].beamLight > 0) out.beaming++
}

/** measure()'s beams: those of the neutron star in the main hole's stead, else of the nearest that has any */
export function measureBeams (frame: SystemFrame) {
  const image = frame.images[0]
  let of = -1
  for (let k = 0; k < (frame.beaming > 0 ? image.count : 0); k++) {
    const i = image.order[k]
    if (frame.faces[i] === FACE_NEUTRON && frame.beams[i].beamLight > 0 && (of < 0 || frame.steads[of] !== STEAD_MAIN)) of = i
  }
  return of < 0 ? NO_PULSAR : measurePulsar(frame.beams[of], image.place[of], image.neutron[of].neutronSpin, image.neutron[of].neutronTurn)
}

// The plane the bodies are parted by at the centre, as `behind` has it for each, and the beams' colour
function layParts (out: SystemFrame, state: SimulationSettings, settings: StepSettings, disc: ArrayLike<number> | null, cameraSide: number) {
  const { parts, beamColor } = out
  out.round = Math.max(holeSeen[2], holeSeen[6])
  parts.fill(0)
  if (disc) {
    const to = cameraSide < 0 ? -1 : 1
    for (let c = 0; c < 3; c++) {
      parts[c] = to * disc[6 + c]
      parts[3] -= to * disc[6 + c] * holeSeen[c]
    }
  } else if (holeSeen[2] > 0) {
    parts[2] = -1
    parts[3] = holeSeen[2]
  } else {
    const { ball } = settings
    const to = out.unit * settings.holeDepth / settings.focal
    for (let c = 0; c < 3; c++) parts[c] = -to * ball[c]
    parts[3] = ball[0] * ball[0] + ball[1] * ball[1] + ball[2] * ball[2] - ball[3] * ball[3]
    if (!(parts[3] > 0)) {
      parts.fill(0)
      parts[3] = 1
    }
  }
  readSceneColor(beamInk, state.neutronBeamColor)
  beamColor[0] = beamInk.r ** SCREEN_GAMMA
  beamColor[1] = beamInk.g ** SCREEN_GAMMA
  beamColor[2] = beamInk.b ** SCREEN_GAMMA
}
const beamInk = createSceneColor()
const sizes = new Float64Array(SYSTEM_MOST)

// Which program draws each body and by what heat it shines, and how far the field of each neutron star leans
function layHeats (out: SystemFrame, system: StarSystem, holes: SystemHoles, list: readonly SystemBody[], state: SimulationSettings, sky: NeutronSky) {
  for (let i = 0; i < list.length; i++) {
    const neutron = list[i].face === 'neutron'
    const fed = i < system.count ? fedBy(system, i) : FEEDS_NONE
    out.fedBy[i] = fed
    const planet = list[i].face === 'planet' || list[i].face === 'earth'
    const sun = list[i].face === 'sun'
    out.faces[i] = neutron ? FACE_NEUTRON : planet ? FACE_PLANET : sun ? FACE_SUN : fed === FEEDS_NONE ? FACE_PLAIN : FACE_DONOR
    // (a planet is a world whatever its Temperature)
    out.heats[i] = planet ? 0 : sun && !(list[i].heat > 0) ? SUN_KELVIN : list[i].heat
    // A neighbour star is counted as large as its lobe lets it be where it comes nearest
    const heavy = fed === FEEDS_CENTRE ? holes.masses[0] + holes.masses[1] : fed >= 0 ? system.mass[fed] : 0
    sizes[i] = heavy > 0 ? Math.min(bodyRadius(list[i]), lobeShare(list[i].mass / heavy) * list[i].closest * SHADOW_RADII) : bodyRadius(list[i])
    if (!neutron) continue
    const taken = system.taken[i]
    const depth = taken < 0
      ? steadDepth(list[i].radius, taken === STEAD_MAIN ? 1 : state.companionSize)
      : Math.min(Math.max(list[i].mass, 1e-9) / bodyRadius(list[i]), 1 / PHOTON_SPHERE)
    updateStarLean(out.leans[i], sky.magnetosphere, depth, state.neutronTwist)
    out.heats[i] = state.neutronHeat * meanHeat(out.leans[i].table, state.neutronCaps ** -4)
  }
  out.atCentre = -1
  for (let i = 0; i < list.length; i++) {
    if (system.taken[i] >= 0) continue
    if (system.taken[i] === STEAD_MAIN) out.atCentre = i
    // What it is to the other bodies: the hole's mass, its surface, where the hole stands
    const second = system.taken[i] !== STEAD_MAIN
    const mass = holes.masses[second ? 1 : 0]
    out.kept.mass[i] = mass
    out.kept.radius[i] = system.steads[0] === STANDS_FIRST ? bodyRadius(list[i]) : mass / steadDepth(list[i].radius, second ? state.companionSize : 1)
    out.kept.look[i] = i
    out.kept.gone[i] = out.kept.changed[i] = NaN
  }
}

/**
 * Lays body `i` of the Radius `shown`, which stands in a hole's stead, where that hole is seen, as large as the hole's own rays show its surface; its
 * second image is the one the other hole makes. Whether it is seen.
 */
function laySteadBody (
  out: SystemFrame, image: SystemImage, i: number, shown: number, system: StarSystem, holes: SystemHoles, seen: SteadsSeen, state: SimulationSettings, settings: StepSettings,
  disc: ArrayLike<number> | null, cameraSide: number, grown: number, near: number, second: boolean, lensed: boolean, sky: NeutronSky, pose: ArrayLike<number>
) {
  const main = inStead[i] === STEAD_MAIN
  const h = main ? 0 : 4
  const other = main ? 4 : 0
  if (!(holeSeen[h + 3] > 0) || (second && !(holeSeen[other + 3] > 0))) return false
  const x = holeSeen[h]
  const y = holeSeen[h + 1]
  const z = holeSeen[h + 2]
  const away = Math.sqrt(x * x + y * y + z * z)
  const seenU = main ? seen.seenU : seen.companionU
  const depth = steadDepth(shown, main ? 1 : state.companionSize)
  const size = away * seenU
  const rimSine = Math.min(seenU * Math.sqrt(1 - seenU) / (depth * Math.sqrt(1 - depth)), 0.999)
  let radius = away * rimSine
  if (out.faces[i] === FACE_NEUTRON) {
    const face = image.neutron[i]
    const { neutronSpin: axis } = face
    // Its axis is its hole's, the main one's where the second does not spin; it turns with the scene's clock from Star Phase, the
    // second's from a way of its own
    const spins = !main && sky.companionSpin > 0
    axis[0] = spins ? turnX(pose, holes.spins[3], holes.spins[4], holes.spins[5]) : sky.axisRight
    axis[1] = spins ? turnY(pose, holes.spins[3], holes.spins[4], holes.spins[5]) : -sky.axisUp
    axis[2] = spins ? turnZ(pose, holes.spins[3], holes.spins[4], holes.spins[5]) : -sky.axisToward
    const length = Math.max(Math.sqrt(axis[0] * axis[0] + axis[1] * axis[1] + axis[2] * axis[2]), 1e-9)
    for (let c = 0; c < 3; c++) axis[c] /= length
    face.neutronLean = out.leans[i]
    layNeutronFace(
      face, state, depth, seenU, pose[0], pose[3], pose[6], sky.turned + state.neutronPhase * DEGREE + (main ? 0 : 2 * Math.PI * drawn(i, 3)),
      equatorSpeed(main ? sky.spin : sky.companionSpin, depth), main ? settings.lensGrowth : 0, main ? settings.holeLift : 0
    )
    radius = away * face.neutronRim / Math.sqrt(1 + face.neutronRim * face.neutronRim)
    face.neutronStretch = grown * away
    face.neutronNear = seenU / depth
    if (!second) layBeams(out, i, state, depth, face, steadRim(depth) * (main ? 1 : state.companionSize))
  }
  // (with another hole beside it its image is the lattice's, which the camera's plane may not cut)
  if (holeSeen[other + 3] > 0 ? z - 1.1 * radius < near : !(z > near)) return false
  image.place[i][0] = x
  image.place[i][1] = y
  image.place[i][2] = z
  image.place[i][3] = radius
  image.well[i][0] = depth
  image.well[i][1] = 1
  image.well[i][2] = size / depth
  // It stands where its light left it already, so no speed is left to look for that by (bodyGoes of system_shaders.ts)
  image.speed[i].fill(0)
  // How it moves by who stands still beside it: the other hole's well alone about it, its lengths and its clock
  const { moves } = main ? seen.mainCarried : seen.secondCarried
  let deep = 0
  if (holeSeen[other + 3] > 0) {
    const gap = Math.sqrt((x - holeSeen[other]) ** 2 + (y - holeSeen[other + 1]) ** 2 + (z - holeSeen[other + 2]) ** 2)
    deep = Math.min(holes.masses[main ? 1 : 0] / Math.max(gap, 1e-9), 0.999)
  }
  const pace = Math.sqrt((1 + deep) / Math.max(1 - deep - (1 + deep) * (moves[0] * moves[0] + moves[1] * moves[1] + moves[2] * moves[2]), 1e-4))
  worldSeen.fill(0)
  worldSeen[6] = 0.5 * Math.log2(1 - deep)
  for (let c = 0; c < 3; c++) image.motion[i][c] = moves[c] * pace
  image.motion[i][3] = settings.gravityRedshift * worldSeen[6] + settings.cameraClimb + grown * away
  if (out.motion[3] > 0) image.motion[i][3] += motionBluer(out.motion, x / away, y / away, z / away)
  image.observer[i].fill(0)
  image.observer[i][3] = settings.particleDoppler
  if (out.faces[i] === FACE_SUN) laySunAxes(image.turned[i], out.sun, pose, aimedAside(readStarSystem(system.written), i))
  else turnBody(image.turned[i], out.kept, i, system.clock, pose)
  image.straight[i] = 0
  image.room[i] = Math.max((z - near) / (1.1 * radius), 1)
  // The disc lies round the main hole, so what stands there is under it; the second's stead by its side of the disc, or of the main hole
  image.behind[i] = second || main || (disc
    ? cameraSide * ((x - holeSeen[0]) * disc[6] + (y - holeSeen[1]) * disc[7] + (z - holeSeen[2]) * disc[8]) < 0
    : z > holeSeen[2]) ? 1 : 0
  image.size[i] = drawnSize(x, y, z, radius, settings.focal, false)
  // What a world in a stead sees of its stars is laid from there
  for (let c = 0; c < 3; c++) {
    placed[c] = steadAt[(main ? 0 : 3) + c]
    placed[3 + c] = holeSpeeds[(main ? 0 : 3) + c]
  }
  return lensed || !second
}

/**
 * How far from its middle the rays that graze a body pass it afar, which is how large it is seen: a body of the radius
 * `radius` and the mass `mass`, whose Schwarzschild radius that is in the unit of its radius.
 */
export function facedRadius (radius: number, mass: number) {
  return radius > PHOTON_SPHERE * mass ? radius / Math.sqrt(1 - mass / radius) : CRITICAL_IMPACT * mass
}

// The hole a place of the camera's frame stands nearer in that hole's own radii: where it begins in holeSeen
function nearerHole (x: number, y: number, z: number) {
  if (!(holeSeen[7] > 0)) return 0
  const main = Math.hypot(x - holeSeen[0], y - holeSeen[1], z - holeSeen[2]) / Math.max(holeSeen[3], 1e-9)
  const second = Math.hypot(x - holeSeen[4], y - holeSeen[5], z - holeSeen[6]) / holeSeen[7]
  return second < main ? 4 : 0
}

// How large a body is drawn, CSS pixels: its own radius on the picture, or twice the ring it is drawn out into, whose rim its lattice cuts unevenly, where it
// stands behind the hole and near the line through it
function drawnSize (x: number, y: number, z: number, radius: number, focal: number, lensed: boolean) {
  const size = radius * focal / Math.abs(z)
  if (!lensed || !(holeSeen[3] > 0)) return size
  const far = Math.sqrt(holeSeen[0] ** 2 + holeSeen[1] ** 2 + holeSeen[2] ** 2)
  const along = (x * holeSeen[0] + y * holeSeen[1] + z * holeSeen[2]) / far
  if (along <= far) return size
  const aside = Math.sqrt(Math.max(x * x + y * y + z * z - along * along, 0)) * far / along
  const ring = Math.sqrt(2 * holeSeen[3] * far * (along - far) / along)
  return aside - radius < 2 * ring ? Math.max(size, 2 * ring * focal / far) : size
}

// Where a body's own three directions point in the camera's frame, turned as its clock stands at `at`
function turnBody (into: Float32Array, kept: Kept, i: number, at: number, pose: ArrayLike<number>) {
  const radius = Math.max(kept.radius[i], 1e-6)
  const rate = TURN_SHARE * Math.sqrt(0.5 * Math.max(kept.mass[i], TURN_MASS) / (radius * radius * radius))
  const angle = (rate * at + 2 * Math.PI * drawn(i, 3)) % (2 * Math.PI)
  const o = 6 * i
  const ax = kept.axes[o]
  const ay = kept.axes[o + 1]
  const az = kept.axes[o + 2]
  const ux = kept.axes[o + 3]
  const uy = kept.axes[o + 4]
  const uz = kept.axes[o + 5]
  const wx = ay * uz - az * uy
  const wy = az * ux - ax * uz
  const wz = ax * uy - ay * ux
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  facing[0] = ux * cos + wx * sin
  facing[1] = uy * cos + wy * sin
  facing[2] = uz * cos + wz * sin
  into[0] = turnX(pose, facing[0], facing[1], facing[2])
  into[1] = turnY(pose, facing[0], facing[1], facing[2])
  into[2] = turnZ(pose, facing[0], facing[1], facing[2])
  into[3] = turnX(pose, ax, ay, az)
  into[4] = turnY(pose, ax, ay, az)
  into[5] = turnZ(pose, ax, ay, az)
  into[6] = into[1] * into[5] - into[2] * into[4]
  into[7] = into[2] * into[3] - into[0] * into[5]
  into[8] = into[0] * into[4] - into[1] * into[3]
}

/**
 * The others as world `i` sees them `t` of the system's time from now, at `placed`: each where it stood when its light
 * left it, turned by the world's own motion (aberration), its distance as it stands; the light each star throws on it, its
 * black body seen shifted by the motion of the two and by the wells between them; and which of them may stand before a star.
 */
function layOthers (
  image: SystemImage, i: number, system: StarSystem, kept: Kept, list: readonly SystemBody[], heats: ArrayLike<number>, t: number, speed: number, way: number, holes: SystemHoles,
  holed: boolean, settings: StepSettings, pose: ArrayLike<number>, level: number
) {
  const others = image.others[i]
  const shine = image.shine[i]
  others.fill(0)
  shine.fill(0)
  image.shades[i] = 0
  const vx = speed * placed[3]
  const vy = speed * placed[4]
  const vz = speed * placed[5]
  const vv = Math.min(vx * vx + vy * vy + vz * vz, 0.99)
  const gamma = 1 / Math.sqrt(1 - vv)
  for (let k = 0; k < system.count; k++) {
    if (k === i || kept.gone[k] === kept.gone[k]) continue
    const star = heats[kept.look[k]] > 0
    standsAt(kept, k, t, system.clock, otherAt)
    let x = otherAt[0] - placed[0]
    let y = otherAt[1] - placed[1]
    let z = otherAt[2] - placed[2]
    let away = Math.sqrt(x * x + y * y + z * z)
    if (star) {
      standsAt(kept, k, t - away * speed, system.clock, again)
      x = again[0] - placed[0]
      y = again[1] - placed[1]
      z = again[2] - placed[2]
    } else {
      x -= otherAt[3] * speed * away
      y -= otherAt[4] * speed * away
      z -= otherAt[5] * speed * away
    }
    away = Math.max(Math.sqrt(x * x + y * y + z * z), 1e-9)
    if (star && level > 0) {
      const body = list[kept.look[k]]
      let doublings = 0
      layBodySeen(again, holes, holeSpeeds, holed, way, starSeen)
      const nx = -x / away
      const ny = -y / away
      const nz = -z / away
      doublings = settings.particleDoppler * (shiftToward(starSeen, nx, ny, nz) - shiftToward(worldSeen, nx, ny, nz)) +
        settings.gravityRedshift * (starSeen[6] - worldSeen[6])
      shine[2 * k] = level * body.light * facedRadius(kept.radius[k], kept.mass[k]) ** 2 * 2 ** ((settings.particleBeam - 4) * doublings)
      shine[2 * k + 1] = heats[kept.look[k]] * 2 ** doublings
    }
    // Seen by one who moves with the world, its light comes from nearer the way it goes
    const along = x * vx + y * vy + z * vz
    const fold = vv > 1e-12 ? (gamma - 1) * along / vv + gamma * away : 0
    const bx = x + vx * fold
    const by = y + vy * fold
    const bz = z + vz * fold
    const back = away / Math.max(Math.sqrt(bx * bx + by * by + bz * bz), 1e-9)
    others[4 * k] = turnX(pose, bx, by, bz) * back
    others[4 * k + 1] = turnY(pose, bx, by, bz) * back
    others[4 * k + 2] = turnZ(pose, bx, by, bz) * back
    others[4 * k + 3] = facedRadius(kept.radius[k], kept.mass[k])
  }
  if (ownSun > 0) {
    for (let c = 0; c < 3; c++) others[4 * i + c] = OWN_SUN_AWAY * sunWay[c]
    others[4 * i + 3] = OWN_SUN_AWAY * OWN_SUN_SINE
    shine[2 * i] = OWN_SUN_AWAY * OWN_SUN_AWAY
    shine[2 * i + 1] = STAR_WHITE
  }
  image.shades[i] = shadesOf(others, shine, system.count, facedRadius(kept.radius[i], kept.mass[i]))
}

/**
 * Which of the bodies a world of the radius `radius` sees (`others`, four numbers each: its place from the world's middle,
 * its radius) may cover some of a star (`shine`, two numbers each, the first above 0) somewhere on it, a bit each: those nearer
 * than the star that reach into the hull of the two, the cone that touches both, in which all its light comes.
 */
export function shadesOf (others: ArrayLike<number>, shine: ArrayLike<number>, count: number, radius: number) {
  let shades = 0
  for (let j = 0; j < count; j++) {
    if (!(shine[2 * j] > 0)) continue
    const x = others[4 * j]
    const y = others[4 * j + 1]
    const z = others[4 * j + 2]
    const away = Math.sqrt(x * x + y * y + z * z)
    if (!(away > 0)) continue
    const widens = Math.min(Math.max((others[4 * j + 3] - radius) / away, -1), 1)
    const slant = Math.sqrt(1 - widens * widens)
    for (let k = 0; k < count; k++) {
      const wide = others[4 * k + 3]
      if (k === j || !(wide > 0)) continue
      const kx = others[4 * k]
      const ky = others[4 * k + 1]
      const kz = others[4 * k + 2]
      const along = (kx * x + ky * y + kz * z) / away
      if (along <= -wide || along >= away) continue
      const aside = Math.sqrt(Math.max(kx * kx + ky * ky + kz * kz - along * along, 0))
      if (aside * slant < wide + radius + widens * along) shades |= 1 << k
    }
  }
  return shades
}
