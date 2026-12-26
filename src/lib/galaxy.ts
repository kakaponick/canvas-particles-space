// A spiral galaxy, the Milky Way by its defaults, as a body of the scene: its stars, gas and dust in closed form, seen
// from wherever the scene's camera stands. galaxy_shaders.ts holds its programs, galaxy_pass.ts draws them.
//
// - Its old stars are a disc that dies away by e every 3.3 kpc, a bulge and a bar (Gaussians whose light along a ray is
//   exact), and a thin halo. The disc has no edge.
// - Its arms are a density wave: a pattern that turns as one, which the stars and the gas pass through. The gas meets
//   its crest and is pressed into a lane of dust; the stars made there light the arm past it, blue while they are young.
// - Its gas is turbulent by the nebula's law (nebula.ts): the logarithm of its density a Gaussian field as wide as its
//   Mach number says (gasWidth), each halving of size keeping Roughness of the contrast, Filaments of it in sheets. The
//   disc turns at the same speed at every radius past its core, so it shears each cloud from its birth to its end: that
//   makes the spurs and feathers. Clouds are born and die, so the arms never wind up.
// - Its dust dims what lies behind it by the nebula's extinction (dustDims) and scatters the light of the disc forward. The
//   light of its very middle, and of a flash there, comes to each place through the dust between: visible light goes out
//   along the plane, a hard X-ray crosses it.
//
// Simplifications, taken as recommended by the operator's standing word (09.12.2026), each with what it leaves out, where
// it stops holding and what nature's law would cost, by estimate:
// - Its matter is set down, not moved: a pattern of arms that keeps its shape and its strength, clouds that are born,
//   sheared and gone. Over some 1 000 million years a galaxy's arms fade and are made anew, and one that meets another is
//   torn by its tide. A disc of a million bodies under their own gravity: some 10 ms a step on the card.
// - The light its dust scatters is taken as the disc's own at that place, coming from the middle, scattered once. It is off
//   where a dense cloud stands between the two (a lane's far side is too bright by up to its scattered share, a fifth of
//   the light). Each place lit by the whole disc: a march of its own for each of some thirty directions, 100 ms a frame.
// - The front's gas shines by the square of its density at once and fades with the way, where nature's fades with the time
//   its atoms take to recombine, the denser the sooner. It matters where a film measures a cloud's fading by the clock.
//   A memory of each place's ionized share: a map of its own, a pass a frame.
// - Its gas finer than 15 parsecs lies on the plane itself and, from the side, on upright sheets three kiloparsecs apart,
//   not through the depth of the disc. It is off for a camera within some hundred parsecs of the plane, where a thread before
//   another would slide past it, and from 78 degrees off the pole, where the clouds that break a lane up are its sheet's and
//   not its own: as the camera sinks they slide along it, and from 87 to 89 the sheets take the lanes' place. The gas as a
//   volume, its eight folds of noise worked out at every step: some 30 ms a frame.
// - The knots of hydrogen the rays draw stand still in the wave's frame for their 14 million years, where nature's go round
//   with the gas. It is off where a film watches one: at 4 kiloparsecs the matter moves some 1.2 past a knot in its life.
//   Knots carried round: a rotation a generation at each pixel, no further read.
// - That finer gas is drawn to photographs, not by the turbulence's law: Roughness moves its web alone, Turbulence and
//   Filaments nothing of it. It is off where a film turns those two to change its finest threads. The threads of a shocked
//   gas solved for: a sheet of it a hundred cells deep, minutes on the card before the first frame.
//
// Lengths are kiloparsecs, times millions of years.

import { turnOnto } from './camera_pose'
import { createSceneColor, readSceneColor, type SceneColor } from './scene_color'
import type { SimulationSettings } from './simulation_presets'
import { DEGREE, KPC_MYR_PER_KM_S, KPC_PER_KLY } from './units'

/** The Milky Way's disc across, kiloparsecs, which Galaxy Size gives on the screen (Rix and Bovy 2013: some 30) */
export const GALAXY_ACROSS = 30
/** Its turn: 220 km/s in kiloparsecs a million years, the core within which it falls off, the arms' corotation */
export const GALAXY_SPEED = 220 * KPC_MYR_PER_KM_S
export const GALAXY_CORE = 2.6
export const GALAXY_COROTATION = 8.5
/** How fast its matter turns at `r` kiloparsecs, radians a million years: flat past the core. Mirrored in GLSL: turning in galaxy_shaders.ts */
export const galaxyTurning = (r: number) => GALAXY_SPEED / Math.hypot(r, GALAXY_CORE)
/** How fast its arms turn, as one, with the matter at their corotation */
export const GALAXY_PATTERN = galaxyTurning(GALAXY_COROTATION)

/** The settings the galaxy's programs take as they are, by the store's keys */
export const GALAXY_COPIES = [
  'galaxyArms', 'galaxyPitch', 'galaxyWave', 'galaxyRagged', 'galaxyBar', 'galaxyBarLength', 'galaxyBulge', 'galaxyCore',
  'galaxyYoungLight', 'galaxyHydrogenLight', 'galaxyDust', 'galaxyScatter', 'galaxyRedden', 'galaxyMach', 'galaxyFilaments', 'galaxyRoughness',
  'galaxyThick', 'galaxyStars', 'galaxyStarLight', 'galaxyContrast', 'galaxySeed', 'galaxyFront', 'galaxyFrontDepth',
  'galaxyFrontLight', 'galaxyFrontDelay', 'galaxyFrontDim'
] as const
export type GalaxyCopied = Record<typeof GALAXY_COPIES[number], number>

/** What a frame hands the galaxy's pass */
export interface GalaxyFrame extends GalaxyCopied {
  /** Its brightness on the screen; 0 leaves it undrawn */
  brightness: number
  /** Its clock, millions of years, and how much of it it has turned by itself, carried from frame to frame */
  clock: number
  paced: number
  /** The camera's place in the galaxy's frame, then its right, down and ahead there, each three numbers */
  view: Float64Array
  /** The focal length and where straight ahead stands on the picture, CSS pixels */
  focal: number
  middleX: number
  middleY: number
  old: SceneColor
  young: SceneColor
  hydrogen: SceneColor
  flash: SceneColor
}

const axes = new Float64Array(9)
const tipped = new Float64Array(9)

/**
 * The camera in the galaxy's frame, into `view`: its place, then the way its right, its down and its line of sight point.
 * `pose` is the scene's camera (cameraPose) about the depth `pivot`, `x`, `y`, `z` the galaxy's middle in the scene,
 * `unit` the scene's units a kiloparsec, `tilt` and `node` radians its plane is tipped by and round, `turn` radians its
 * arms have turned. At no tilt the resting camera looks down on its north, from which it turns anticlockwise.
 */
export function layGalaxyView (
  view: Float64Array, pose: ArrayLike<number>, pivot: number, x: number, y: number, z: number, unit: number, tilt: number,
  node: number, turn: number
) {
  // Its first two axes along its bar and across it, its third its north; the scene's y runs down and its z away
  const c = Math.cos(turn)
  const s = Math.sin(turn)
  axes[0] = c
  axes[1] = -s
  axes[2] = 0
  axes[3] = -s
  axes[4] = -c
  axes[5] = 0
  axes[6] = 0
  axes[7] = 0
  axes[8] = -1
  // Its north tipped toward the way across the node
  const st = Math.sin(tilt)
  const northX = st * Math.sin(node)
  const northY = st * Math.cos(node)
  const northZ = -Math.cos(tilt)
  for (let k = 0; k < 3; k++) turnOnto(0, 0, -1, northX, northY, northZ, axes[3 * k], axes[3 * k + 1], axes[3 * k + 2], tipped, 3 * k)
  // The camera stands where its pose brings a point to its own origin: A (p - c) + b = 0
  const eyeX = -(pose[0] * pose[9] + pose[3] * pose[10] + pose[6] * pose[11]) - x
  const eyeY = -(pose[1] * pose[9] + pose[4] * pose[10] + pose[7] * pose[11]) - y
  const eyeZ = pivot - (pose[2] * pose[9] + pose[5] * pose[10] + pose[8] * pose[11]) - z
  for (let k = 0; k < 3; k++) {
    const ax = tipped[3 * k]
    const ay = tipped[3 * k + 1]
    const az = tipped[3 * k + 2]
    view[k] = (ax * eyeX + ay * eyeY + az * eyeZ) / unit
    for (let row = 0; row < 3; row++) view[3 + 3 * row + k] = ax * pose[3 * row] + ay * pose[3 * row + 1] + az * pose[3 * row + 2]
  }
}

/** How far the arms have turned at a clock, radians, from `asked` degrees */
export const galaxyTurned = (clock: number, asked: number) => (GALAXY_PATTERN * clock + asked * DEGREE) % (2 * Math.PI)

/** A frame of no galaxy */
export function createGalaxyFrame (): GalaxyFrame {
  const copied = {} as GalaxyCopied
  for (const key of GALAXY_COPIES) copied[key] = 0
  return {
    ...copied, brightness: 0, clock: 0, paced: 0, view: new Float64Array(12), focal: 1, middleX: 0, middleY: 0,
    old: createSceneColor(), young: createSceneColor(), hydrogen: createSceneColor(), flash: createSceneColor()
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
 * Lays a frame's galaxy: at the main hole's place or Galaxy Across, Galaxy Down and Galaxy Away off it, Galaxy Size of
 * the frame's short side across where the resting camera sees the hole, turned by the time that has passed. `pose` and `pivot` are the camera's, `dt` the frame's seconds.
 */
export function layGalaxy (
  frame: GalaxyFrame, state: SimulationSettings, place: HolePlace, pose: ArrayLike<number>, pivot: number, shortSide: number, dt: number
) {
  frame.brightness = state.galaxy
  frame.paced += state.galaxyPace * dt
  if (state.galaxy <= 0) return
  for (let i = 0; i < GALAXY_COPIES.length; i++) {
    const key = GALAXY_COPIES[i]
    frame[key] = state[key]
  }
  frame.clock = state.galaxyClock + frame.paced
  frame.focal = place.focal
  frame.middleX = place.vanishX
  frame.middleY = place.vanishY
  const unit = state.galaxySize / 100 * shortSide / GALAXY_ACROSS * pivot / place.focal
  layGalaxyView(
    frame.view, pose, pivot, place.holeWorldX + state.galaxyAcross * KPC_PER_KLY * unit,
    place.holeWorldY + state.galaxyDown * KPC_PER_KLY * unit, place.holeWorldZ + state.galaxyAway * KPC_PER_KLY * unit, unit,
    state.galaxyTilt * DEGREE, state.galaxyNode * DEGREE, galaxyTurned(frame.clock, state.galaxyTurn)
  )
  readSceneColor(frame.old, state.galaxyOld)
  readSceneColor(frame.young, state.galaxyYoung)
  readSceneColor(frame.hydrogen, state.galaxyHydrogen)
  readSceneColor(frame.flash, state.colorLight)
}
